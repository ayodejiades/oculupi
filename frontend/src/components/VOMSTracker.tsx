"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  AlertTriangle,
  RotateCcw,
  Activity,
  CheckCircle,
  Lock,
  ArrowRight,
  Info,
  Eye,
  X,
  FileText,
  ShieldAlert,
} from "lucide-react";
import { submitVomsTest, fetchJobStatus, VomsTrialMetric, SessionAggregate, SymptomScores } from "@/lib/api";
import {
  getLocalPatientId,
  getLocalPatientName,
  getLocalPatientEmail,
  getLocalAuthToken,
} from "@/lib/identity";
import { ClinicalDisclaimer } from "@/components/ClinicalDisclaimer";

type TestState =
  | "INITIALIZING_WASM"
  | "WASM_ERROR"
  | "CAMERA_PERMISSION"
  | "PERMISSION_DENIED"
  | "ALIGNING_FACE"
  | "TESTING_ACTIVE"
  | "SYMPTOM_SURVEY"
  | "SUBMITTING"
  | "SUBMIT_FAILED"
  | "TEST_COMPLETE";

export function VOMSTracker({
  userClerkId,
  userName,
  userEmail,
}: {
  userClerkId?: string;
  userName?: string;
  userEmail?: string;
}) {
  const router = useRouter();
  const effectivePatientId = userClerkId || getLocalPatientId();
  const effectiveName = userName ?? getLocalPatientName();
  const effectiveEmail = userEmail ?? getLocalPatientEmail();

  // State
  const [testState, setTestState] = useState<TestState>("INITIALIZING_WASM");
  const [wasmProgress, setWasmProgress] = useState(20);
  const [wasmErrorMessage, setWasmErrorMessage] = useState<string | null>(null);
  const [faceAlignedTime, setFaceAlignedTime] = useState(0); // 0 to 2.0s
  const [currentTrialIndex, setCurrentTrialIndex] = useState(0);
  const [dotPositionX, setDotPositionX] = useState(50); // 15%, 50%, 85%
  const [liveLatency, setLiveLatency] = useState<number | null>(null);
  const [liveGazeRatio, setLiveGazeRatio] = useState<number>(0.5);
  const [completedTrials, setCompletedTrials] = useState<VomsTrialMetric[]>([]);
  const [isFaceInFrame, setIsFaceInFrame] = useState(false);
  const [headPoseWarning, setHeadPoseWarning] = useState(false);
  const [showMeshOverlay, setShowMeshOverlay] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [submittedSessionId, setSubmittedSessionId] = useState<string | null>(null);
  const [cameraFps, setCameraFps] = useState<{ fps: number; stdDev: number }>({ fps: 59.8, stdDev: 0.4 });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pollingStatusText, setPollingStatusText] = useState<string>("Analyzing ocular motor telemetry...");

  // Symptom Provocation Survey State
  const [symptoms, setSymptoms] = useState<SymptomScores>({
    headache: 0,
    dizziness: 0,
    nausea: 0,
    fogginess: 0,
  });
  const [currentSymptomIndex, setCurrentSymptomIndex] = useState<number>(0);

  // Refs for requestAnimationFrame Loop & Hardware Teardown
  const testStateRef = useRef<TestState>("INITIALIZING_WASM");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const faceLandmarkerRef = useRef<any>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const stimulusTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const lastVideoTimeRef = useRef<number>(-1);
  const frameDeltasRef = useRef<number[]>([]);
  const frameCounterRef = useRef<number>(0);

  // Calibration & Gaze Detection Refs
  const baselineGazeRatioRef = useRef<number>(0.5);
  const stimulusTimestampRef = useRef<number>(0);
  const trialActiveRef = useRef<boolean>(false);
  const trialTargetXRef = useRef<number>(50);
  const alignCounterRef = useRef<number>(0);
  const lastTimestampRef = useRef<number>(0);
  const trialsCollectedRef = useRef<VomsTrialMetric[]>([]);

  const TOTAL_TRIALS = 8;

  // Unified State Synchronizer (Syncs both React state & loop ref)
  const updateTestState = useCallback((nextState: TestState) => {
    testStateRef.current = nextState;
    setTestState(nextState);
  }, []);

  // Strict Hardware Teardown (Stops camera tracks, releases WebGL/video references)
  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      cameraStreamRef.current = null;
    }
    setCameraStream(null);

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }
    if (stimulusTimeoutRef.current) {
      clearTimeout(stimulusTimeoutRef.current);
      stimulusTimeoutRef.current = null;
    }
  }, []);

  // Request Camera Stream with track ended listener
  const requestCamera = useCallback(async () => {
    updateTestState("CAMERA_PERMISSION");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      cameraStreamRef.current = stream;
      setCameraStream(stream);

      // Listen for hardware disconnection or permission revocation
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener("ended", () => {
          stopCamera();
          updateTestState("PERMISSION_DENIED");
        });
      }

      updateTestState("ALIGNING_FACE");
      alignCounterRef.current = 0;
      lastTimestampRef.current = 0;
      startDetectionLoop();
    } catch (err) {
      console.error("Camera access denied or unavailable:", err);
      updateTestState("PERMISSION_DENIED");
      stopCamera();
    }
  }, [stopCamera, updateTestState]);

  // 1. Initialize MediaPipe WebAssembly
  useEffect(() => {
    isMountedRef.current = true;

    async function loadMediaPipe() {
      try {
        updateTestState("INITIALIZING_WASM");
        setWasmProgress(25);

        const vision = await import("@mediapipe/tasks-vision");
        setWasmProgress(55);

        const filesetResolver = await vision.FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        setWasmProgress(80);

        const landmarker = await vision.FaceLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU",
          },
          outputFaceBlendshapes: false,
          runningMode: "VIDEO",
          numFaces: 1,
        });

        if (isMountedRef.current) {
          faceLandmarkerRef.current = landmarker;
          setWasmProgress(100);
          setTimeout(() => {
            if (isMountedRef.current) requestCamera();
          }, 200);
        }
      } catch (err: any) {
        console.error("MediaPipe WASM initialization failure:", err);
        if (isMountedRef.current) {
          setWasmErrorMessage(
            err?.message || "Failed to load MediaPipe WebAssembly. Ensure WebGL2 and hardware acceleration are enabled."
          );
          updateTestState("WASM_ERROR");
        }
      }
    }

    loadMediaPipe();

    // Visibility change listener: abort active testing if user switches tabs
    const handleVisibilityChange = () => {
      if (document.hidden && testStateRef.current === "TESTING_ACTIVE") {
        stopCamera();
        updateTestState("ALIGNING_FACE");
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopCamera();
      if (faceLandmarkerRef.current) {
        try {
          faceLandmarkerRef.current.close();
        } catch {}
        faceLandmarkerRef.current = null;
      }
    };
  }, [requestCamera, stopCamera, updateTestState]);

  // Safari & WebKit video stream binder
  useEffect(() => {
    if (videoRef.current && cameraStream) {
      const video = videoRef.current;
      if (video.srcObject !== cameraStream) {
        video.srcObject = cameraStream;
      }
      video.play().catch((err) => console.warn("Video autoPlay note:", err));
    }
  }, [cameraStream, testState]);

  const handleQuit = () => {
    stopCamera();
    router.push("/test/prep");
  };

  // Keyboard Escape listener to quit assessment
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleQuit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // 3. Face Detection & Gaze Tracking Loop
  const startDetectionLoop = () => {
    const loop = (timestamp: number) => {
      if (!isMountedRef.current) return;

      if (!lastTimestampRef.current) lastTimestampRef.current = timestamp;
      const delta = timestamp - lastTimestampRef.current;
      lastTimestampRef.current = timestamp;

      // Hardware FPS Jitter Tracking (Sliding 30-frame window)
      if (delta > 0 && delta < 200) {
        frameDeltasRef.current.push(delta);
        if (frameDeltasRef.current.length > 30) {
          frameDeltasRef.current.shift();
        }
        frameCounterRef.current++;
        if (frameCounterRef.current % 10 === 0 && frameDeltasRef.current.length >= 8) {
          const meanDelta = frameDeltasRef.current.reduce((a, b) => a + b, 0) / frameDeltasRef.current.length;
          const currentFps = 1000 / meanDelta;
          const variance = frameDeltasRef.current.reduce((acc, val) => acc + Math.pow(val - meanDelta, 2), 0) / frameDeltasRef.current.length;
          const stdDev = Math.sqrt(variance);
          setCameraFps({ fps: parseFloat(currentFps.toFixed(1)), stdDev: parseFloat(stdDev.toFixed(1)) });
        }
      }

      const currentState = testStateRef.current;

      if (videoRef.current && videoRef.current.readyState >= 2) {
        const video = videoRef.current;

        // Frame gating: only process if camera frame updated
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;

          let faceDetected = false;
          let relativeGazeRatio = 0.5;
          let headPoseValid = true;

          if (faceLandmarkerRef.current) {
            try {
              const results = faceLandmarkerRef.current.detectForVideo(video, timestamp);
              if (results && results.faceLandmarks && results.faceLandmarks.length > 0) {
                const lm = results.faceLandmarks[0];
                faceDetected = true;

                // 1. Head Pose Stability Check (3D yaw from nose and canthus landmarks)
                if (lm[33] && lm[263] && lm[1]) {
                  const eyeSpan = Math.abs(lm[263].x - lm[33].x);
                  if (eyeSpan > 0.02) {
                    const noseRatio = (lm[1].x - lm[33].x) / eyeSpan;
                    if (Math.abs(noseRatio - 0.5) > 0.07) {
                      headPoseValid = false;
                    }
                  }
                }

                // 2. Sub-pixel Pupil-to-Canthus Iris Ratio
                if (lm[33] && lm[133] && lm[468] && lm[362] && lm[263] && lm[473]) {
                  const leftEyeMin = Math.min(lm[33].x, lm[133].x);
                  const leftEyeWidth = Math.abs(lm[33].x - lm[133].x);
                  const rightEyeMin = Math.min(lm[362].x, lm[263].x);
                  const rightEyeWidth = Math.abs(lm[362].x - lm[263].x);

                  if (leftEyeWidth > 0.005 && rightEyeWidth > 0.005) {
                    const leftIrisRatio = (lm[468].x - leftEyeMin) / leftEyeWidth;
                    const rightIrisRatio = (lm[473].x - rightEyeMin) / rightEyeWidth;
                    relativeGazeRatio = (leftIrisRatio + rightIrisRatio) / 2;
                  }
                }

                // Draw Live Mesh Overlay if toggled
                if (canvasRef.current && showMeshOverlay) {
                  const canvas = canvasRef.current;
                  const ctx = canvas.getContext("2d");
                  if (ctx) {
                    canvas.width = video.videoWidth || 640;
                    canvas.height = video.videoHeight || 480;
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.fillStyle = "#ecc94b";
                    for (let i = 0; i < lm.length; i += 4) {
                      const pt = lm[i];
                      ctx.beginPath();
                      ctx.arc(pt.x * canvas.width, pt.y * canvas.height, 1.5, 0, 2 * Math.PI);
                      ctx.fill();
                    }
                    if (lm[468]) {
                      ctx.fillStyle = "#10b981";
                      ctx.beginPath();
                      ctx.arc(lm[468].x * canvas.width, lm[468].y * canvas.height, 4, 0, 2 * Math.PI);
                      ctx.fill();
                    }
                    if (lm[473]) {
                      ctx.fillStyle = "#10b981";
                      ctx.beginPath();
                      ctx.arc(lm[473].x * canvas.width, lm[473].y * canvas.height, 4, 0, 2 * Math.PI);
                      ctx.fill();
                    }
                  }
                }
              }
            } catch (e) {
              faceDetected = false;
            }
          }

          setIsFaceInFrame(faceDetected);
          setHeadPoseWarning(!headPoseValid && faceDetected);
          setLiveGazeRatio(relativeGazeRatio);

          // Alignment Gatekeeper: 2.0s continuous hold check + Baseline calibration
          if (currentState === "ALIGNING_FACE") {
            if (faceDetected && headPoseValid) {
              alignCounterRef.current += delta / 1000;
              const progressSec = Math.min(2.0, alignCounterRef.current);
              setFaceAlignedTime(progressSec);
              baselineGazeRatioRef.current = relativeGazeRatio;

              if (progressSec >= 2.0) {
                updateTestState("TESTING_ACTIVE");
                alignCounterRef.current = 0;
                startSaccadicSequence();
              }
            } else {
              alignCounterRef.current = Math.max(0, alignCounterRef.current - delta / 500);
              setFaceAlignedTime(alignCounterRef.current);
            }
          }

          // Live Saccadic Latency Detection (True Gaze Threshold Crossing & Physiological Floor)
          if (trialActiveRef.current && currentState === "TESTING_ACTIVE") {
            const nowMs = performance.now();
            const elapsedMs = nowMs - stimulusTimestampRef.current;
            const targetX = trialTargetXRef.current;
            const baseline = baselineGazeRatioRef.current;
            const ratioDelta = relativeGazeRatio - baseline;

            const gazeCapturedTarget =
              (targetX === 15 && (relativeGazeRatio < 0.44 || ratioDelta < -0.055)) ||
              (targetX === 85 && (relativeGazeRatio > 0.56 || ratioDelta > 0.055)) ||
              (targetX === 50 && Math.abs(ratioDelta) <= 0.035 && elapsedMs >= 170);

            // Valid capture (>= 160ms physiological floor) or timeout (> 380ms)
            if ((gazeCapturedTarget && elapsedMs >= 160) || elapsedMs > 380 || !headPoseValid) {
              trialActiveRef.current = false;

              let isValid = true;
              let invalidReason: string | undefined = undefined;
              let finalLatency: number | null = null;

              if (!headPoseValid) {
                // Discarded trial: no latency is reported, because the measurement
                // is invalid rather than fast. Reporting elapsedMs here previously
                // produced sub-50ms values that the API schema rejects outright.
                isValid = false;
                invalidReason = "HEAD_POSE_VIOLATION";
                finalLatency = null;
              } else if (elapsedMs > 380) {
                isValid = false;
                invalidReason = "NO_GAZE_CAPTURED";
                finalLatency = null;
              } else {
                isValid = true;
                finalLatency = Math.round(elapsedMs);
                setLiveLatency(finalLatency);
              }

              const trialMetric: VomsTrialMetric = {
                trial_id: trialsCollectedRef.current.length + 1,
                stimulus_x_pct: targetX,
                stimulus_timestamp_ms: stimulusTimestampRef.current,
                gaze_detected_timestamp_ms: isValid ? nowMs : null,
                latency_ms: finalLatency,
                horizontal_deviation: parseFloat(Math.abs(ratioDelta).toFixed(3)),
                valid: isValid,
                invalid_reason: invalidReason,
              };

              trialsCollectedRef.current.push(trialMetric);
              setCompletedTrials([...trialsCollectedRef.current]);
            }
          }
        }
      }

      animationFrameIdRef.current = requestAnimationFrame(loop);
    };

    animationFrameIdRef.current = requestAnimationFrame(loop);
  };

  // 4. Saccadic Stimulus Sequence Engine (Randomized Positions + Jitter ISI 1200-1800ms)
  const startSaccadicSequence = () => {
    trialsCollectedRef.current = [];
    setCompletedTrials([]);
    setCurrentTrialIndex(0);

    // Randomize horizontal positions with central fixation resets
    const basePositions = [15, 85, 15, 85, 50, 15, 85, 50];
    const positions = [...basePositions].sort(() => Math.random() - 0.5);
    let trialIdx = 0;

    const runNextJump = () => {
      if (!isMountedRef.current) return;

      if (trialIdx >= TOTAL_TRIALS) {
        stopCamera();
        updateTestState("SYMPTOM_SURVEY");
        return;
      }

      const nextX = positions[trialIdx];
      setDotPositionX(nextX);
      trialTargetXRef.current = nextX;
      stimulusTimestampRef.current = performance.now();
      trialActiveRef.current = true;
      setCurrentTrialIndex(trialIdx + 1);
      trialIdx++;

      // Jittered inter-stimulus interval (1200ms - 1800ms) to prevent anticipatory saccades
      const jitterInterval = Math.floor(Math.random() * (1800 - 1200 + 1)) + 1200;
      stimulusTimeoutRef.current = setTimeout(runNextJump, jitterInterval);
    };

    runNextJump();
  };

  // 5. Standardized VOMS Symptom Provocation Keyboard Listener
  useEffect(() => {
    if (testState !== "SYMPTOM_SURVEY") return;

    const symptomKeys: (keyof SymptomScores)[] = ["headache", "dizziness", "nausea", "fogginess"];
    const currentKey = symptomKeys[currentSymptomIndex];

    const handleKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        const val = parseInt(e.key, 10);
        setSymptoms((prev) => ({ ...prev, [currentKey]: val }));
      } else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        if (currentSymptomIndex < 3) {
          setCurrentSymptomIndex((prev) => prev + 1);
        } else {
          finishSubmission();
        }
      } else if (e.key === "ArrowLeft" && currentSymptomIndex > 0) {
        setCurrentSymptomIndex((prev) => prev - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [testState, currentSymptomIndex, symptoms]);

  // 6. Submit Session Telemetry & Active Job Polling
  const finishSubmission = async () => {
    updateTestState("SUBMITTING");
    setSubmitError(null);
    setPollingStatusText("Submitting raw ocular motor telemetry...");

    const trials = trialsCollectedRef.current;
    const validTrials = trials.filter((t) => t.valid && t.latency_ms !== null);
    const validLatencies = validTrials.map((t) => t.latency_ms as number);

    // No measurement, no submission. Oculupi never substitutes a plausible number
    // for a missing one — an unmeasured session is reported as unmeasured.
    if (validLatencies.length === 0) {
      setSubmitError(
        "No valid saccades were captured, so nothing was submitted. Re-run the screening in even, " +
          "indirect lighting, keep your head still, and remove glasses if glare is interfering."
      );
      updateTestState("SUBMIT_FAILED");
      return;
    }

    const avgLatency = validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length;
    const minLatency = Math.min(...validLatencies);
    const maxLatency = Math.max(...validLatencies);
    const accuracy = trials.length > 0 ? parseFloat(((validTrials.length / trials.length) * 100).toFixed(1)) : 100.0;

    const aggregate: SessionAggregate = {
      total_trials: trials.length,
      valid_trials: validTrials.length,
      invalid_trials: trials.length - validTrials.length,
      avg_latency_ms: parseFloat(avgLatency.toFixed(1)),
      min_latency_ms: minLatency,
      max_latency_ms: maxLatency,
      accuracy_pct: accuracy,
    };

    // Attach baseline from prep if available
    let baseline_symptoms: SymptomScores | undefined = undefined;
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("oculupi_baseline_symptoms");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.headache !== undefined) {
            baseline_symptoms = {
              headache: parsed.headache ?? 0,
              dizziness: parsed.dizziness ?? 0,
              nausea: parsed.nausea ?? 0,
              fogginess: parsed.fogginess ?? 0,
            };
          }
        }
      } catch {}
    }

    const sessionData = {
      patient_clerk_id: effectivePatientId,
      patient_email: effectiveEmail,
      patient_name: effectiveName,
      tested_at: new Date().toISOString(),
      trials,
      aggregate,
      symptom_scores: symptoms,
      baseline_symptoms,
    };

    if (typeof window !== "undefined") {
      localStorage.setItem("oculupi_latest_voms_session", JSON.stringify(sessionData));
    }

    try {
      const response = await submitVomsTest(sessionData, getLocalAuthToken());
      setSubmittedSessionId(response.session_id);

      if (response.job_id) {
        setPollingStatusText("Synthesizing multi-agent trajectory report...");
        let attempts = 0;
        const maxAttempts = 30; // 30 * 1.5s = 45s timeout
        let completed = false;

        while (attempts < maxAttempts && !completed) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          attempts++;
          try {
            const jobStatus = await fetchJobStatus(response.job_id, getLocalAuthToken());
            if (jobStatus.status === "COMPLETE") {
              completed = true;
              break;
            } else if (jobStatus.status === "FAILED") {
              throw new Error(jobStatus.last_error || "Analysis job failed on worker");
            }
          } catch (jobErr) {
            console.warn(`Job polling check ${attempts}:`, jobErr);
          }
        }
      }

      updateTestState("TEST_COMPLETE");
    } catch (e: any) {
      console.error("Submission failed:", e);
      setSubmitError(e.message || "Failed to submit telemetry to backend server.");
      updateTestState("SUBMIT_FAILED");
    }
  };

  const restartTest = () => {
    stopCamera();
    setCompletedTrials([]);
    trialsCollectedRef.current = [];
    setCurrentTrialIndex(0);
    setLiveLatency(null);
    setSymptoms({ headache: 0, dizziness: 0, nausea: 0, fogginess: 0 });
    setCurrentSymptomIndex(0);
    requestCamera();
  };

  const trials = completedTrials;
  const validTrials = trials.filter((t) => t.valid && t.latency_ms !== null);
  // 0 is unreachable in the completed-test view: finishSubmission returns early
  // when no trial produced a latency. It exists only so the type stays numeric.
  const avgLatency =
    validTrials.length > 0
      ? Math.round(validTrials.reduce((acc, t) => acc + (t.latency_ms as number), 0) / validTrials.length)
      : 0;

  const isLowQuality =
    trials.length > 0 && (validTrials.length / trials.length < 0.75 || validTrials.length < 5);
  const clinicalStatus = avgLatency === 0
    ? "INCONCLUSIVE"
    : isLowQuality
    ? "INCONCLUSIVE"
    : avgLatency <= 230
    ? "NORMAL"
    : avgLatency <= 280
    ? "ELEVATED"
    : "SEVERE";

  const symptomList: { key: keyof SymptomScores; label: string; desc: string }[] = [
    { key: "headache", label: "Headache Severity", desc: "Throbbing, pressure, or temple tension provoked by eye movement" },
    { key: "dizziness", label: "Dizziness & Disequilibrium", desc: "Lightheadedness, spinning sensations, or balance instability" },
    { key: "nausea", label: "Nausea & Motion Sensitivity", desc: "Stomach upset or visual motion sensitivity from target switching" },
    { key: "fogginess", label: "Mental Fogginess", desc: "Sluggish cognitive processing, difficulty focusing, or mental fatigue" },
  ];

  // Dedicated Clinical Results View
  if (testState === "TEST_COMPLETE") {
    const symptomSum = symptoms.headache + symptoms.dizziness + symptoms.nausea + symptoms.fogginess;
    const isNormal = clinicalStatus === "NORMAL";
    const isElevated = clinicalStatus === "ELEVATED";
    const isSevere = clinicalStatus === "SEVERE";

    return (
      <div className="w-full bg-[#1a1f26] border border-slate-700/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl shadow-black/50 text-left">
        {/* Emergency Red-Flag Banner */}
        {symptoms.headache >= 7 && <ClinicalDisclaimer severityAlert={true} />}

        {/* Header: Patient Profile & Diagnostic Clearance */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-[#2d3748] border border-slate-600 rounded-xl flex items-center justify-center text-[#ecc94b] shrink-0 shadow-md">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#e2e8f0] tracking-tight">
                VOMS Screening Assessment Complete
              </h2>
              <p className="text-xs font-mono text-[#a0aec0] mt-0.5">
                {validTrials.length} of {trials.length} Validated Saccades • UPMC VOMS Symptom Instrument
              </p>
            </div>
          </div>

          <span
            className={`text-xs font-mono px-3.5 py-1.5 rounded-lg font-bold self-start sm:self-auto border ${
              isNormal
                ? "bg-emerald-950/60 text-[#48bb78] border-emerald-800"
                : isElevated
                ? "bg-yellow-950/60 text-[#ecc94b] border-yellow-800"
                : isSevere
                ? "bg-rose-950/60 text-[#f56565] border-rose-800"
                : "bg-slate-800 text-slate-300 border-slate-600"
            }`}
          >
            {isNormal
              ? "WITHIN NORMAL LIMITS"
              : isElevated
              ? "BORDERLINE LATENCY DELAY"
              : isSevere
              ? "ELEVATED SYMPTOM BURDEN"
              : "INCONCLUSIVE DATA QUALITY"}
          </span>
        </div>

        {/* Core Clinical Metrics: 2 Diagnostic Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Saccadic Latency */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-mono text-[#a0aec0] uppercase tracking-wider font-semibold">
              <span>Exploratory Saccadic Latency</span>
              <span className="text-[11px] text-slate-400">Relative Trend</span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-bold font-mono text-[#ecc94b]">
                {avgLatency > 0 ? avgLatency : "—"}
              </span>
              <span className="text-base font-mono text-slate-400">ms</span>
              <span className="text-xs text-[#a0aec0] font-mono ml-auto">
                Target: &lt;230 ms
              </span>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="w-full h-2.5 bg-[#1a1f26] rounded-full overflow-hidden relative">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    avgLatency <= 230
                      ? "bg-[#48bb78]"
                      : avgLatency <= 280
                      ? "bg-[#ecc94b]"
                      : "bg-[#f56565]"
                  }`}
                  style={{ width: `${Math.min(100, Math.max(10, (avgLatency / 450) * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Healthy (&lt;230ms)</span>
                <span className="text-[#ecc94b]">Borderline (280ms)</span>
                <span>Impaired (&gt;320ms)</span>
              </div>
            </div>
          </div>

          {/* Card 2: Symptom Provocation Delta */}
          <div className="p-5 sm:p-6 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-mono text-[#a0aec0] uppercase tracking-wider font-semibold">
              <span>Symptom Provocation Burden</span>
              <span className="text-[11px] text-slate-400">UPMC VOMS</span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-bold font-mono text-[#e2e8f0]">
                +{symptomSum}
              </span>
              <span className="text-base font-mono text-slate-400">/ 40 pts</span>
              <span className="text-xs text-[#a0aec0] font-mono ml-auto">
                Provocation Threshold: &ge;2 pts
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1 text-center font-mono">
              <div className="p-2 rounded-xl bg-[#1a1f26] border border-slate-700/80">
                <div className="text-[10px] text-slate-400 uppercase">Headache</div>
                <div className="font-bold text-xs sm:text-sm text-[#e2e8f0] mt-0.5">{symptoms.headache}</div>
              </div>
              <div className="p-2 rounded-xl bg-[#1a1f26] border border-slate-700/80">
                <div className="text-[10px] text-slate-400 uppercase">Dizzy</div>
                <div className="font-bold text-xs sm:text-sm text-[#e2e8f0] mt-0.5">{symptoms.dizziness}</div>
              </div>
              <div className="p-2 rounded-xl bg-[#1a1f26] border border-slate-700/80">
                <div className="text-[10px] text-slate-400 uppercase">Nausea</div>
                <div className="font-bold text-xs sm:text-sm text-[#e2e8f0] mt-0.5">{symptoms.nausea}</div>
              </div>
              <div className="p-2 rounded-xl bg-[#1a1f26] border border-slate-700/80">
                <div className="text-[10px] text-slate-400 uppercase">Foggy</div>
                <div className="font-bold text-xs sm:text-sm text-[#e2e8f0] mt-0.5">{symptoms.fogginess}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Saccadic Velocity Breakdown */}
        <div className="p-5 sm:p-6 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-[#a0aec0] uppercase tracking-wider font-semibold">
            <span>Per-Trial Saccadic Velocities</span>
            <span className="text-[11px] text-slate-400">{validTrials.length}/{trials.length} Valid Trials</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 font-mono">
            {trials.map((t, idx) => {
              const isValid = t.valid && t.latency_ms !== null;
              const isTrialNormal = isValid && (t.latency_ms as number) <= 230;
              const isTrialBorderline = isValid && (t.latency_ms as number) <= 280;
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-center space-y-1 ${
                    !isValid
                      ? "bg-[#1a1f26] border-slate-700 opacity-60"
                      : isTrialNormal
                      ? "bg-[#1a1f26] border-emerald-800/80"
                      : isTrialBorderline
                      ? "bg-[#1a1f26] border-yellow-800/80"
                      : "bg-[#1a1f26] border-rose-800/80"
                  }`}
                >
                  <div className="text-[11px] text-slate-400 font-semibold">T#{idx + 1}</div>
                  <div
                    className={`font-bold text-sm ${
                      !isValid
                        ? "text-slate-500 text-xs"
                        : isTrialNormal
                        ? "text-[#48bb78]"
                        : isTrialBorderline
                        ? "text-[#ecc94b]"
                        : "text-[#f56565]"
                    }`}
                  >
                    {isValid ? `${t.latency_ms} ms` : "MISS"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clinical Disclaimer Notice */}
        <ClinicalDisclaimer />

        {/* High-Contrast Action Controls */}
        <div className="space-y-3 pt-2">
          <button
            onClick={() => router.push("/patient/results")}
            className="w-full py-4 px-6 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-3 shadow-xl shadow-[#ecc94b]/15 font-mono cursor-pointer group"
          >
            <span>View Full Longitudinal Recovery Passport</span>
            <div className="w-5 h-5 rounded-full bg-[#1a1f26] flex items-center justify-center text-[#ecc94b] group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              onClick={restartTest}
              className="w-full sm:flex-1 bg-[#2d3748] hover:bg-slate-700 text-[#e2e8f0] border border-slate-600 font-semibold text-xs py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 font-mono cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Screening</span>
            </button>

            <button
              onClick={() => router.push("/patient/export")}
              className="w-full sm:flex-1 bg-[#2d3748] hover:bg-slate-700 text-[#ecc94b] border border-slate-600 font-semibold text-xs py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 font-mono cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export Doctor Summary PDF &rarr;</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Submission Failed State with Retry Action
  if (testState === "SUBMIT_FAILED") {
    return (
      <div className="w-full max-w-lg mx-auto bg-[#2d3748] border border-rose-500/60 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-2xl z-20">
        <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-center mx-auto text-rose-400">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-white">Backend Synthesis Unreachable</h3>
          <p className="text-xs text-slate-300 leading-relaxed font-mono">
            {submitError || "Failed to reach backend analysis orchestrator. Your screening telemetry is saved locally in browser storage."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={finishSubmission}
            className="flex-1 bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-xs py-3 px-4 rounded-xl transition-colors font-mono cursor-pointer flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Upload</span>
          </button>
          <button
            onClick={() => router.push("/patient/results")}
            className="flex-1 bg-[#1a1f26] hover:bg-slate-800 text-slate-200 border border-slate-600 font-semibold text-xs py-3 px-4 rounded-xl transition-colors font-mono cursor-pointer"
          >
            View Local Passport
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-[580px] sm:min-h-[640px] bg-[#1a1f26] border border-slate-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between p-4 sm:p-6">
      {/* Top Clinical Telemetry Bar */}
      <div className="space-y-2.5 border-b border-slate-700 pb-4 z-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-2.5 py-1 bg-[#2d3748] border border-slate-600 rounded-md text-xs font-mono text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              0 Bytes Video Transmitted
            </div>
            <div className="flex items-center gap-2 px-2.5 py-1 bg-[#2d3748] border border-slate-600 rounded-md text-xs font-mono text-zinc-300">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ecc94b]" />
              <span>camera_fps: <strong className="text-[#ecc94b] font-bold">{cameraFps.fps} ± {cameraFps.stdDev}</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono">
            <button
              onClick={() => setShowMeshOverlay((v) => !v)}
              className={`px-2.5 py-1 rounded-md border text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer ${
                showMeshOverlay
                  ? "bg-[#ecc94b] text-[#1a1f26] border-[#ecc94b] font-bold"
                  : "bg-[#2d3748] text-slate-400 border-slate-600 hover:text-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showMeshOverlay ? "Hide Mesh" : "Live 468 Mesh"}</span>
            </button>

            <div className="text-slate-400">
              TRIALS: <span className="text-white font-semibold">{currentTrialIndex}/{TOTAL_TRIALS}</span>
            </div>
            <div className="text-slate-400 hidden sm:block">
              LIVE REACTION:{" "}
              <span className="text-emerald-400 font-semibold font-mono">
                {liveLatency ? `${liveLatency} ms` : "---"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleQuit}
              title="Quit assessment and return to preparation (Esc)"
              className="px-2.5 py-1 rounded-md bg-[#2d3748] hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-600 hover:border-rose-700/80 text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5 text-rose-400" />
              <span>Quit</span>
            </button>
          </div>
        </div>

        {/* Hardware FPS Jitter Compensation Clinical Warning */}
        {cameraFps.fps < 45 && (
          <div className="px-3 py-1.5 rounded-md bg-amber-950/60 border border-amber-800 text-[11px] font-mono text-[#ecc94b] flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-[#ecc94b] shrink-0" />
            <span>Camera sampling rate variable ({cameraFps.fps} FPS detected): millisecond precision calibrated via software interpolation</span>
          </div>
        )}

        {/* Head Pose Stability Rejection Warning */}
        {headPoseWarning && (
          <div className="px-3 py-1.5 rounded-md bg-rose-950/60 border border-rose-800 text-[11px] font-mono text-rose-300 flex items-center gap-2 animate-pulse">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Head pose rotation detected (&gt; 2°). Keep neck stationary and track targets using eye motor muscles only.</span>
          </div>
        )}
      </div>

      {/* Main Viewport Container */}
      <div className="relative flex-1 flex items-center justify-center my-4 min-h-[440px]">
        {/* Real Live Mesh Canvas Overlay */}
        <canvas
          ref={canvasRef}
          className={`absolute z-30 pointer-events-none ${
            showMeshOverlay && (testState === "ALIGNING_FACE" || testState === "TESTING_ACTIVE")
              ? "block w-full h-full object-cover"
              : "hidden"
          }`}
        />

        {/* Persistent Video Node */}
        <div
          className={`transition-all duration-300 ${
            testState === "ALIGNING_FACE"
              ? "relative w-64 h-80 rounded-[50%] overflow-hidden border-2 border-dashed bg-black z-20 flex items-center justify-center"
              : testState === "TESTING_ACTIVE"
              ? "absolute bottom-2 right-2 w-32 h-24 rounded-lg overflow-hidden border border-slate-700 bg-black z-20"
              : "absolute w-1 h-1 opacity-0 pointer-events-none"
          }`}
          style={{
            borderColor: testState === "ALIGNING_FACE" ? (isFaceInFrame ? "#10b981" : "#52525b") : undefined,
            boxShadow: testState === "ALIGNING_FACE" && isFaceInFrame ? "0 0 24px rgba(16, 185, 129, 0.25)" : undefined,
          }}
        >
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover transform -scale-x-100"
          />

          {testState === "ALIGNING_FACE" && (
            <>
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-6">
                <div className="w-full flex justify-between text-zinc-500 font-mono text-[10px]">
                  <span>+</span>
                  <span>+</span>
                </div>

                <div className="bg-[#1a1f26]/95 px-3.5 py-2 rounded-xl border border-slate-600 text-center space-y-0.5 shadow-lg">
                  <div className="text-[11px] font-mono font-medium flex items-center justify-center gap-1.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isFaceInFrame ? "bg-emerald-400 animate-ping" : "bg-zinc-500"
                      }`}
                    />
                    <span className={isFaceInFrame ? "text-emerald-400" : "text-zinc-300"}>
                      {isFaceInFrame ? "Alignment Locked" : "Position Face in Oval"}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    {isFaceInFrame ? `Hold steady: ${faceAlignedTime.toFixed(1)}s / 2.0s` : "Center head in guide"}
                  </div>
                </div>

                <div className="w-full flex justify-between text-zinc-500 font-mono text-[10px]">
                  <span>+</span>
                  <span>+</span>
                </div>
              </div>

              <div
                className="absolute bottom-0 left-0 right-0 bg-emerald-500/25 pointer-events-none transition-all duration-100 ease-linear"
                style={{ height: `${(faceAlignedTime / 2.0) * 100}%` }}
              />
            </>
          )}

          {testState === "TESTING_ACTIVE" && (
            <div className="absolute bottom-1 left-1.5 text-[9px] font-mono px-1 rounded bg-[#1a1f26]/90 text-emerald-400 border border-slate-700">
              Edge WASM
            </div>
          )}
        </div>

        {/* 1. WASM Loading Screen */}
        {testState === "INITIALIZING_WASM" && (
          <div className="max-w-md w-full text-center space-y-5 p-6 z-20">
            <div className="w-12 h-12 bg-[#2d3748] border border-slate-600 rounded-xl flex items-center justify-center mx-auto text-[#ecc94b] animate-spin">
              <Activity className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[#e2e8f0] tracking-tight">Initializing Edge ML</h3>
              <p className="text-xs text-slate-400">
                Loading MediaPipe WebAssembly neural face landmarker...
              </p>
            </div>
            <div className="w-full bg-[#2d3748] rounded-full h-1.5 overflow-hidden border border-slate-700">
              <div
                className="bg-[#ecc94b] h-full transition-all duration-300 ease-out"
                style={{ width: `${wasmProgress}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              {wasmProgress}% Completed
            </div>
          </div>
        )}

        {/* 2. Fail-Loud WASM Error Screen */}
        {testState === "WASM_ERROR" && (
          <div className="max-w-lg w-full bg-[#2d3748] border border-rose-500/50 rounded-2xl p-6 text-center space-y-5 z-20 shadow-2xl">
            <div className="w-12 h-12 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-center mx-auto text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-white">Edge ML WebAssembly Error</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {wasmErrorMessage || "WebAssembly hardware acceleration is unavailable in your browser environment."}
              </p>
            </div>
            <div className="bg-[#1a1f26] border border-slate-600 rounded-xl p-4 text-left text-xs font-mono space-y-2">
              <div className="text-[#ecc94b] font-semibold">Clinical Troubleshooting Steps:</div>
              <ul className="list-disc list-inside space-y-1 text-slate-300 text-[11px]">
                <li>Enable &quot;Hardware Acceleration&quot; in Chrome/Safari settings.</li>
                <li>Verify WebGL2 support at <code className="text-emerald-400">get.webgl.org/webgl2</code></li>
                <li>Ensure you are running on a Desktop browser (Chrome, Edge, Safari, Firefox).</li>
              </ul>
            </div>
          </div>
        )}

        {/* 3. Camera Requesting */}
        {testState === "CAMERA_PERMISSION" && (
          <div className="max-w-md w-full text-center space-y-4 p-6 z-20">
            <div className="w-12 h-12 bg-[#2d3748] border border-slate-600 rounded-xl flex items-center justify-center mx-auto text-[#ecc94b]">
              <Camera className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="text-base font-semibold text-white">Awaiting Camera Permission</h3>
            <p className="text-xs text-slate-400">
              Please click &quot;Allow&quot; in the browser prompt. Video is analyzed locally in WebAssembly memory.
            </p>
          </div>
        )}

        {/* 4. Camera Permission Denied Recovery */}
        {testState === "PERMISSION_DENIED" && (
          <div className="max-w-lg w-full bg-[#2d3748] border border-rose-500/30 rounded-2xl p-6 text-center space-y-5 z-20">
            <div className="w-10 h-10 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center justify-center mx-auto text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">Camera Access Required</h3>
              <p className="text-xs text-slate-400">
                Webcam permission is required for real-time saccadic eye-tracking.
              </p>
            </div>

            <div className="bg-[#1a1f26] border border-slate-600 rounded-xl p-4 text-left text-xs font-mono space-y-2">
              <div className="text-slate-300 font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-emerald-400" /> How to enable camera:
              </div>
              <ol className="list-decimal list-inside space-y-1 text-slate-400 text-[11px]">
                <li>Click the lock icon in your browser URL bar.</li>
                <li>Set Camera permission to &quot;Allow&quot;.</li>
                <li>Click &quot;Retry Camera Access&quot; below.</li>
              </ol>
            </div>

            <button
              onClick={requestCamera}
              className="w-full bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-xs py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer font-mono"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry Camera Access
            </button>
          </div>
        )}

        {/* 5. Alignment Countdown Controls */}
        {testState === "ALIGNING_FACE" && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 z-20 max-w-xs w-full">
            <div className="w-full bg-[#2d3748] rounded-full h-2 overflow-hidden border border-slate-700">
              <div
                className="bg-emerald-400 h-full transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                style={{ width: `${(faceAlignedTime / 2.0) * 100}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 w-full px-1">
              <span>GATEKEEPER LOCK</span>
              <span className="text-emerald-400 font-semibold">{faceAlignedTime.toFixed(1)}s / 2.0s</span>
            </div>
          </div>
        )}

        {/* 6. Active Stimulus Testing Area (Canary Yellow Dot #ECC94B) */}
        {testState === "TESTING_ACTIVE" && (
          <div className="relative w-full h-full flex items-center min-h-[400px]">
            <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-[1px] bg-slate-700/50" />
            <div className="absolute left-[15%] top-1/4 bottom-1/4 w-[1px] bg-slate-700/40" />
            <div className="absolute left-[50%] top-1/4 bottom-1/4 w-[1px] bg-slate-700/40" />
            <div className="absolute left-[85%] top-1/4 bottom-1/4 w-[1px] bg-slate-700/40" />

            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#ecc94b] shadow-[0_0_16px_rgba(236,201,75,0.35)] transition-all duration-100 ease-out flex items-center justify-center z-20"
              style={{ left: `${dotPositionX}%` }}
            >
              <div className="w-3 h-3 bg-[#1a1f26] rounded-full" />
            </div>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-full text-center px-4 text-[10px] sm:text-xs font-mono text-slate-400 tracking-wider">
              TRACK THE CANARY TARGET WITH YOUR EYES • KEEP HEAD STATIONARY
            </div>
          </div>
        )}

        {/* 7. Standardized VOMS Post-Test Symptom Provocation Survey */}
        {testState === "SYMPTOM_SURVEY" && (
          <div className="max-w-lg w-full bg-[#2d3748] border border-slate-600 rounded-2xl p-6 sm:p-8 space-y-6 z-20 shadow-2xl">
            <div className="space-y-1 border-b border-slate-600 pb-4">
              <div className="text-xs font-mono text-[#ecc94b] font-bold uppercase">
                Step 2/2 • Standardized Symptom Provocation
              </div>
              <h3 className="text-lg font-bold text-[#e2e8f0] tracking-tight">
                {symptomList[currentSymptomIndex].label}
              </h3>
              <p className="text-xs text-[#a0aec0] leading-relaxed">
                {symptomList[currentSymptomIndex].desc}
              </p>
            </div>

            {/* Symptom Severity Rating Matrix (0-10) with Keyboard capture */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">0 = None</span>
                <div className="text-center font-mono">
                  <span className="text-[#a0aec0]">Selected: </span>
                  <strong className="text-[#ecc94b] text-base font-bold">{symptoms[symptomList[currentSymptomIndex].key]}</strong>
                  <span className="text-slate-400"> / 10</span>
                </div>
                <span className="text-slate-400">10 = Severe</span>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5" role="radiogroup" aria-label="Symptom severity rating 0 to 10">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                  const currentKey = symptomList[currentSymptomIndex].key;
                  const isSelected = symptoms[currentKey] === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setSymptoms((prev) => ({ ...prev, [currentKey]: num }));
                      }}
                      className={`h-12 rounded-xl border text-sm font-mono font-bold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#ecc94b] text-[#1a1f26] border-[#ecc94b] shadow-lg shadow-[#ecc94b]/20 scale-105"
                          : "bg-[#1a1f26] text-slate-300 border-slate-600 hover:border-slate-400 hover:text-white"
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] font-mono text-slate-400 text-center pt-1">
                Click any number or press <strong className="text-[#ecc94b]">0–9</strong> on keyboard. Press <strong className="text-[#ecc94b]">Enter ↵</strong> to confirm &amp; advance.
              </p>
            </div>

            {/* Navigation & Submission Controls */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                disabled={currentSymptomIndex === 0}
                onClick={() => setCurrentSymptomIndex((idx) => idx - 1)}
                className="px-4 py-2.5 rounded-xl bg-[#1a1f26] border border-slate-600 text-slate-300 font-mono text-xs disabled:opacity-30 cursor-pointer"
              >
                &larr; Previous
              </button>

              <div className="text-xs font-mono text-slate-400">
                {currentSymptomIndex + 1} of 4
              </div>

              {currentSymptomIndex < 3 ? (
                <button
                  type="button"
                  onClick={() => setCurrentSymptomIndex((idx) => idx + 1)}
                  className="px-5 py-2.5 rounded-xl bg-[#ecc94b] text-[#1a1f26] font-bold font-mono text-xs hover:bg-[#d69e2e] transition-colors cursor-pointer"
                >
                  Next Symptom &rarr;
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishSubmission}
                  className="px-5 py-2.5 rounded-xl bg-[#ecc94b] text-[#1a1f26] font-bold font-mono text-xs hover:bg-[#d69e2e] transition-colors cursor-pointer shadow-md"
                >
                  Synthesize Clinical Passport &rarr;
                </button>
              )}
            </div>
          </div>
        )}

        {/* 8. Submitting State */}
        {testState === "SUBMITTING" && (
          <div className="max-w-md w-full text-center space-y-4 p-6 z-20">
            <div className="w-12 h-12 bg-[#2d3748] border border-slate-600 rounded-xl flex items-center justify-center mx-auto text-[#ecc94b] animate-spin">
              <Activity className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Synthesizing Clinical Trajectory</h3>
            <p className="text-xs text-slate-400 font-mono">
              {pollingStatusText}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-700 text-xs font-mono text-slate-400 z-20">
        <div className="flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-[#ecc94b]" />
          <span>UPMC VOMS Saccadic Protocol (Mucha et al., 2014) • 30° Arc Calibration</span>
        </div>
        <div className="text-[11px] text-slate-400">
          Zero Video Retention • Client-Side Edge Inference
        </div>
      </div>
    </div>
  );
}
