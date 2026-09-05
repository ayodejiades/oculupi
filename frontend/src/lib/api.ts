export interface VomsTrialMetric {
  trial_id: number;
  stimulus_x_pct: number;
  stimulus_timestamp_ms: number;
  gaze_detected_timestamp_ms?: number | null;
  latency_ms?: number | null;
  horizontal_deviation: number;
  valid: boolean;
  invalid_reason?: "NO_GAZE_CAPTURED" | "FACE_LOST" | "HEAD_POSE_VIOLATION" | "BELOW_PHYSIOLOGICAL_FLOOR" | string;
}

export interface SessionAggregate {
  total_trials: number;
  valid_trials: number;
  invalid_trials: number;
  avg_latency_ms: number;
  min_latency_ms: number;
  max_latency_ms: number;
  accuracy_pct: number;
}

export interface SymptomScores {
  headache: number;
  dizziness: number;
  nausea: number;
  fogginess: number;
}

export interface VomsSubmissionPayload {
  patient_clerk_id: string;
  patient_email?: string;
  patient_name?: string;
  tested_at: string;
  trials: VomsTrialMetric[];
  aggregate: SessionAggregate;
  symptom_scores?: SymptomScores;
  baseline_symptoms?: SymptomScores;
}

export interface TrajectoryReport {
  id: string;
  session_id: string;
  patient_id: string;
  created_at: string;
  pii_audit_passed: boolean;
  overall_status: "NORMAL" | "ELEVATED" | "SEVERE" | "INCONCLUSIVE";
  vestibular_score: number;
  cognitive_score: number;
  saccadic_delay_ms: number;
  baseline_delta_pct: number;
  clinical_summary: string;
  recommendations: string[];
  integrity_hash?: string;
  agent_outputs_raw?: any;
}

export interface VomsSessionItem {
  id: string;
  patient_id: string;
  tested_at: string;
  total_trials: number;
  valid_trials?: number;
  avg_latency_ms: number;
  min_latency_ms: number;
  max_latency_ms: number;
  accuracy_pct: number;
  report?: TrajectoryReport;
}

export interface PatientTrajectoryData {
  patient_id: string;
  patient_name: string;
  patient_email: string;
  sessions: VomsSessionItem[];
  latest_report?: TrajectoryReport;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export async function submitVomsTest(
  payload: VomsSubmissionPayload,
  token?: string
): Promise<{ status: string; session_id: string; patient_id: string; job_id?: string; _offline?: boolean }> {
  const res = await fetch(`${API_BASE_URL}/analyze-voms`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Server responded with status ${res.status}`);
  }

  return await res.json();
}

export async function fetchJobStatus(
  jobId: string,
  token?: string
): Promise<{ job_id: string; status: string; attempts: number; last_error?: string }> {
  const res = await fetch(`${API_BASE_URL}/jobs/${jobId}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`Job fetch failed: ${res.status}`);
  return await res.json();
}

export async function fetchSessionReport(
  sessionId: string,
  token?: string
): Promise<{ status: "PENDING" | "COMPLETE"; report?: TrajectoryReport }> {
  const res = await fetch(`${API_BASE_URL}/sessions/${sessionId}/report`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`Session report fetch failed: ${res.status}`);
  return await res.json();
}

export async function verifyReportIntegrity(
  report: Record<string, any>
): Promise<{ verified: boolean; session_id?: string; sha256_checksum?: string; detail: string }> {
  const res = await fetch(`${API_BASE_URL}/verify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ report }),
  });
  if (!res.ok) throw new Error(`Verification service returned status ${res.status}`);
  return await res.json();
}

export async function fetchPatientTrajectory(
  patientId: string,
  token?: string
): Promise<PatientTrajectoryData> {
  const res = await fetch(`${API_BASE_URL}/patients/${patientId}/trajectory`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch trajectory (Status: ${res.status})`);
  }

  return await res.json();
}

export async function fetchPatientTrajectoryWithFallback(
  patientId: string,
  token?: string
): Promise<{ data: PatientTrajectoryData; isMock: boolean }> {
  try {
    const data = await fetchPatientTrajectory(patientId, token);
    return { data, isMock: false };
  } catch (error) {
    if (process.env.NEXT_PUBLIC_ALLOW_MOCK === "true") {
      console.warn("Backend unreachable, using local demo sample trajectory:", error);
      return { data: getMockTrajectory(patientId), isMock: true };
    }
    throw error;
  }
}

export function getMockTrajectory(patientId: string): PatientTrajectoryData {
  const now = new Date();
  const d1 = new Date(now.getTime() - 14 * 24 * 3600 * 1000).toISOString();
  const d2 = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString();
  const d3 = new Date(now.getTime() - 2 * 24 * 3600 * 1000).toISOString();
  const d4 = now.toISOString();

  return {
    patient_id: patientId,
    patient_name: "Patient #4081",
    patient_email: "patient.4081@anonymous.oculupi.health",
    sessions: [
      {
        id: "sess_001",
        patient_id: patientId,
        tested_at: d1,
        total_trials: 8,
        valid_trials: 8,
        avg_latency_ms: 312.4,
        min_latency_ms: 275.0,
        max_latency_ms: 380.1,
        accuracy_pct: 100.0,
      },
      {
        id: "sess_002",
        patient_id: patientId,
        tested_at: d2,
        total_trials: 8,
        valid_trials: 8,
        avg_latency_ms: 268.2,
        min_latency_ms: 240.0,
        max_latency_ms: 310.0,
        accuracy_pct: 100.0,
      },
      {
        id: "sess_003",
        patient_id: patientId,
        tested_at: d3,
        total_trials: 8,
        valid_trials: 8,
        avg_latency_ms: 235.1,
        min_latency_ms: 210.0,
        max_latency_ms: 265.0,
        accuracy_pct: 100.0,
      },
      {
        id: "sess_004",
        patient_id: patientId,
        tested_at: d4,
        total_trials: 8,
        valid_trials: 8,
        avg_latency_ms: 204.1,
        min_latency_ms: 185.0,
        max_latency_ms: 230.0,
        accuracy_pct: 100.0,
        report: {
          id: "rep_004",
          session_id: "sess_004",
          patient_id: patientId,
          created_at: d4,
          pii_audit_passed: true,
          overall_status: "NORMAL",
          vestibular_score: 92.0,
          cognitive_score: 95.0,
          saccadic_delay_ms: 204.1,
          baseline_delta_pct: -34.6,
          clinical_summary:
            "Ocular motor reaction time has stabilized to baseline. VOMS symptom provocation delta remains 0/10.",
          recommendations: [
            "Ocular motor reaction times within healthy baseline parameters.",
            "Continue guided recovery protocol supervised by care team.",
            "Maintain restful sleep and hydration.",
          ],
        },
      },
    ],
    latest_report: {
      id: "rep_004",
      session_id: "sess_004",
      patient_id: patientId,
      created_at: d4,
      pii_audit_passed: true,
      overall_status: "NORMAL",
      vestibular_score: 92.0,
      cognitive_score: 95.0,
      saccadic_delay_ms: 204.1,
      baseline_delta_pct: -34.6,
      integrity_hash: "a4f9b2c8e1d5f307aa94ef2893cb648d071e29c8e8749a94f09d84bf893c52a1",
      clinical_summary:
        "Ocular motor reaction time has stabilized to baseline. VOMS symptom provocation delta remains 0/10.",
      recommendations: [
        "Ocular motor reaction times within healthy baseline parameters.",
        "Continue guided recovery protocol supervised by care team.",
        "Maintain restful sleep and hydration.",
      ],
    },
  };
}
