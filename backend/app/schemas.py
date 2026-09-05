from pydantic import BaseModel, Field, ConfigDict, model_validator
from typing import List, Optional, Any, Dict
from datetime import datetime, timedelta
from app.models import UserRole, TrajectoryStatus

class VomsTrialMetric(BaseModel):
    trial_id: int = Field(ge=1, le=100)
    stimulus_x_pct: float = Field(ge=0.0, le=100.0)
    stimulus_timestamp_ms: float = Field(ge=0.0)
    gaze_detected_timestamp_ms: Optional[float] = Field(default=None, ge=0.0)
    latency_ms: Optional[float] = Field(default=None, ge=0.0, le=5000.0)
    horizontal_deviation: float = Field(default=0.0, ge=0.0, le=1.0)
    valid: bool = True
    invalid_reason: Optional[str] = None

class SessionAggregate(BaseModel):
    total_trials: int = Field(ge=1, le=100)
    valid_trials: int = Field(default=0, ge=0, le=100)
    invalid_trials: int = Field(default=0, ge=0, le=100)
    avg_latency_ms: float = Field(ge=50.0, le=2000.0)
    min_latency_ms: float = Field(ge=50.0, le=2000.0)
    max_latency_ms: float = Field(ge=50.0, le=2000.0)
    accuracy_pct: float = Field(ge=0.0, le=100.0)

class SymptomScores(BaseModel):
    headache: int = Field(default=0, ge=0, le=10)
    dizziness: int = Field(default=0, ge=0, le=10)
    nausea: int = Field(default=0, ge=0, le=10)
    fogginess: int = Field(default=0, ge=0, le=10)

class VomsSubmissionRequest(BaseModel):
    patient_clerk_id: str
    patient_email: Optional[str] = "patient@oculupi.health"
    patient_name: Optional[str] = "Anonymous Patient"
    tested_at: datetime = Field(default_factory=datetime.utcnow)
    trials: List[VomsTrialMetric] = Field(max_length=100)
    aggregate: SessionAggregate
    baseline_symptoms: Optional[SymptomScores] = None
    symptom_scores: Optional[SymptomScores] = None

    @model_validator(mode="after")
    def check_aggregate_consistency(self):
        # Invalid trials carry no latency. Enforce the physiological window only
        # on trials the client marked valid, so a discarded trial can never
        # reject an otherwise-good session.
        for t in self.trials:
            if not t.valid:
                t.latency_ms = None
            elif t.latency_ms is not None and not (50.0 <= t.latency_ms <= 2000.0):
                raise ValueError(
                    f"trial {t.trial_id}: a valid trial must report latency between 50 and 2000 ms "
                    f"(got {t.latency_ms})"
                )

        valid_latencies = [t.latency_ms for t in self.trials if t.valid and t.latency_ms is not None]
        if valid_latencies:
            computed_avg = sum(valid_latencies) / len(valid_latencies)
            if abs(computed_avg - self.aggregate.avg_latency_ms) > 2.0:
                raise ValueError(
                    f"aggregate.avg_latency_ms ({self.aggregate.avg_latency_ms}) does not match submitted valid trials ({round(computed_avg, 2)})"
                )
            if self.aggregate.min_latency_ms > self.aggregate.max_latency_ms:
                raise ValueError("aggregate.min_latency_ms cannot exceed aggregate.max_latency_ms")
        if self.aggregate.valid_trials > self.aggregate.total_trials:
            raise ValueError("aggregate.valid_trials cannot exceed total_trials")
        return self

class VerifyReportRequest(BaseModel):
    report: Dict[str, Any]

class VerifyReportResponse(BaseModel):
    verified: bool
    session_id: Optional[str] = None
    sha256_checksum: Optional[str] = None
    detail: str

class TrajectoryReportResponse(BaseModel):
    id: str
    session_id: str
    patient_id: str
    created_at: datetime
    pii_audit_passed: bool
    overall_status: TrajectoryStatus
    vestibular_score: float
    cognitive_score: float
    saccadic_delay_ms: float
    baseline_delta_pct: float
    clinical_summary: str
    recommendations: List[str]
    integrity_hash: Optional[str] = None
    agent_outputs_raw: Optional[Dict[str, Any]] = None

    model_config = ConfigDict(from_attributes=True)

class VomsSessionResponse(BaseModel):
    id: str
    patient_id: str
    tested_at: datetime
    total_trials: int
    avg_latency_ms: float
    min_latency_ms: float
    max_latency_ms: float
    accuracy_pct: float
    symptom_scores: Optional[Dict[str, int]] = None
    report: Optional[TrajectoryReportResponse] = None

    model_config = ConfigDict(from_attributes=True)

class PatientTrajectoryHistoryResponse(BaseModel):
    patient_id: str
    patient_name: str
    patient_email: str
    sessions: List[VomsSessionResponse]
    latest_report: Optional[TrajectoryReportResponse] = None

    model_config = ConfigDict(from_attributes=True)
