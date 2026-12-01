import type { SymptomScores, VomsTrialMetric } from "@/lib/api";

export type SymptomIndex = 0 | 1 | 2 | 3;

export const INITIAL_SYMPTOMS: SymptomScores = {
  headache: 0,
  dizziness: 0,
  nausea: 0,
  fogginess: 0,
};

export type VomsPhase =
  | { phase: "INITIALIZING_WASM"; progress: number }
  | { phase: "WASM_ERROR"; errorMessage: string }
  | { phase: "CAMERA_PERMISSION"; resumeOnVisible?: boolean }
  | { phase: "PERMISSION_DENIED" }
  | {
      phase: "ALIGNING_FACE";
      alignedSec: number;
      isFaceInFrame: boolean;
      headPoseWarning: boolean;
    }
  | {
      phase: "TESTING_ACTIVE";
      trialIndex: number;
      dotPositionX: number;
      liveLatency: number | null;
      isFaceInFrame: boolean;
      headPoseWarning: boolean;
      trials: VomsTrialMetric[];
    }
  | {
      phase: "SYMPTOM_SURVEY";
      trials: VomsTrialMetric[];
      symptoms: SymptomScores;
      symptomIndex: SymptomIndex;
    }
  | {
      phase: "SUBMITTING";
      trials: VomsTrialMetric[];
      symptoms: SymptomScores;
      statusText: string;
    }
  | {
      phase: "SUBMIT_FAILED";
      trials: VomsTrialMetric[];
      symptoms: SymptomScores;
      errorMessage: string;
    }
  | {
      phase: "TEST_COMPLETE";
      trials: VomsTrialMetric[];
      symptoms: SymptomScores;
      sessionId: string | null;
    };

export type VomsEvent =
  | { type: "WASM_PROGRESS"; progress: number }
  | { type: "WASM_FAILED"; errorMessage: string }
  | { type: "REQUEST_CAMERA" }
  | { type: "CAMERA_GRANTED" }
  | { type: "CAMERA_DENIED" }
  | { type: "TAB_HIDDEN" }
  | {
      type: "ALIGNMENT_TICK";
      alignedSec: number;
      isFaceInFrame: boolean;
      headPoseWarning: boolean;
    }
  | { type: "ALIGNMENT_LOCKED" }
  | { type: "TRIAL_STARTED"; trialIndex: number; dotPositionX: number }
  | { type: "FRAME_OBSERVED"; isFaceInFrame: boolean; headPoseWarning: boolean }
  | { type: "TRIAL_RECORDED"; trial: VomsTrialMetric }
  | { type: "TRIALS_FINISHED" }
  | { type: "SYMPTOM_SET"; key: keyof SymptomScores; value: number }
  | { type: "SYMPTOM_STEP"; direction: "prev" | "next" }
  | { type: "SUBMIT_START"; statusText: string }
  | { type: "SUBMIT_STATUS"; statusText: string }
  | { type: "SUBMIT_SUCCEEDED"; sessionId: string | null }
  | { type: "SUBMIT_FAILED"; errorMessage: string }
  | { type: "RESTART" };

export const INITIAL_VOMS_PHASE: VomsPhase = {
  phase: "INITIALIZING_WASM",
  progress: 20,
};

export function vomsReducer(state: VomsPhase, event: VomsEvent): VomsPhase {
  switch (state.phase) {
    case "INITIALIZING_WASM":
      switch (event.type) {
        case "WASM_PROGRESS":
          return { phase: "INITIALIZING_WASM", progress: event.progress };
        case "WASM_FAILED":
          return { phase: "WASM_ERROR", errorMessage: event.errorMessage };
        case "REQUEST_CAMERA":
          return { phase: "CAMERA_PERMISSION" };
        default:
          return state;
      }

    case "WASM_ERROR":
      return state;

    case "CAMERA_PERMISSION":
      switch (event.type) {
        case "REQUEST_CAMERA":
          return { phase: "CAMERA_PERMISSION" };
        case "CAMERA_GRANTED":
          return {
            phase: "ALIGNING_FACE",
            alignedSec: 0,
            isFaceInFrame: false,
            headPoseWarning: false,
          };
        case "CAMERA_DENIED":
          return { phase: "PERMISSION_DENIED" };
        default:
          return state;
      }

    case "PERMISSION_DENIED":
      switch (event.type) {
        case "REQUEST_CAMERA":
          return { phase: "CAMERA_PERMISSION" };
        default:
          return state;
      }

    case "ALIGNING_FACE":
      switch (event.type) {
        case "CAMERA_DENIED":
          return { phase: "PERMISSION_DENIED" };
        case "ALIGNMENT_TICK":
          return {
            phase: "ALIGNING_FACE",
            alignedSec: event.alignedSec,
            isFaceInFrame: event.isFaceInFrame,
            headPoseWarning: event.headPoseWarning,
          };
        case "ALIGNMENT_LOCKED":
          return {
            phase: "TESTING_ACTIVE",
            trialIndex: 0,
            dotPositionX: 50,
            liveLatency: null,
            isFaceInFrame: true,
            headPoseWarning: false,
            trials: [],
          };
        default:
          return state;
      }

    case "TESTING_ACTIVE":
      switch (event.type) {
        case "CAMERA_DENIED":
          return { phase: "PERMISSION_DENIED" };
        case "TAB_HIDDEN":
          // Camera was torn down on tab hide; re-acquire cleanly when tab becomes visible again.
          return { phase: "CAMERA_PERMISSION", resumeOnVisible: true };
        case "TRIAL_STARTED":
          return {
            ...state,
            trialIndex: event.trialIndex,
            dotPositionX: event.dotPositionX,
          };
        case "FRAME_OBSERVED":
          return {
            ...state,
            isFaceInFrame: event.isFaceInFrame,
            headPoseWarning: event.headPoseWarning,
          };
        case "TRIAL_RECORDED":
          return {
            ...state,
            liveLatency:
              event.trial.valid && event.trial.latency_ms != null
                ? event.trial.latency_ms
                : state.liveLatency,
            trials: [...state.trials, event.trial],
          };
        case "TRIALS_FINISHED":
          return {
            phase: "SYMPTOM_SURVEY",
            trials: state.trials,
            symptoms: { ...INITIAL_SYMPTOMS },
            symptomIndex: 0,
          };
        default:
          return state;
      }

    case "SYMPTOM_SURVEY":
      switch (event.type) {
        case "SYMPTOM_SET":
          return {
            ...state,
            symptoms: { ...state.symptoms, [event.key]: event.value },
          };
        case "SYMPTOM_STEP": {
          const next =
            event.direction === "next"
              ? Math.min(3, state.symptomIndex + 1)
              : Math.max(0, state.symptomIndex - 1);
          return { ...state, symptomIndex: next as SymptomIndex };
        }
        case "SUBMIT_START":
          return {
            phase: "SUBMITTING",
            trials: state.trials,
            symptoms: state.symptoms,
            statusText: event.statusText,
          };
        case "SUBMIT_FAILED":
          return {
            phase: "SUBMIT_FAILED",
            trials: state.trials,
            symptoms: state.symptoms,
            errorMessage: event.errorMessage,
          };
        default:
          return state;
      }

    case "SUBMITTING":
      switch (event.type) {
        case "SUBMIT_STATUS":
          return { ...state, statusText: event.statusText };
        case "SUBMIT_SUCCEEDED":
          return {
            phase: "TEST_COMPLETE",
            trials: state.trials,
            symptoms: state.symptoms,
            sessionId: event.sessionId,
          };
        case "SUBMIT_FAILED":
          return {
            phase: "SUBMIT_FAILED",
            trials: state.trials,
            symptoms: state.symptoms,
            errorMessage: event.errorMessage,
          };
        default:
          return state;
      }

    case "SUBMIT_FAILED":
      switch (event.type) {
        case "SUBMIT_START":
          return {
            phase: "SUBMITTING",
            trials: state.trials,
            symptoms: state.symptoms,
            statusText: event.statusText,
          };
        case "RESTART":
          return { phase: "CAMERA_PERMISSION" };
        default:
          return state;
      }

    case "TEST_COMPLETE":
      switch (event.type) {
        case "RESTART":
          return { phase: "CAMERA_PERMISSION" };
        default:
          return state;
      }
  }
}
