import pytest
import pytest_asyncio
import base64
import json
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.database import init_db
from app.workflows import pii_audit_task, analyze_vestibular_task, analyze_cognitive_task, execute_voms_workflow
from app.models import TrajectoryStatus

def make_unsigned_token(payload: dict) -> str:
    h = base64.urlsafe_b64encode(b'{"alg":"none"}').decode().rstrip("=")
    p = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    return f"{h}.{p}."

@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    from app.config import settings
    settings.ALLOW_UNSIGNED_TOKENS = True
    await init_db()

@pytest.mark.asyncio
async def test_health_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "Oculupi" in data["service"]

@pytest.mark.asyncio
async def test_pii_audit_task_clean():
    payload = {
        "trials": [
            {"trial_id": 1, "latency_ms": 210.5, "stimulus_x_pct": 15.0, "stimulus_timestamp_ms": 100.0, "horizontal_deviation": 0.01, "valid": True}
        ],
        "aggregate": {"total_trials": 1, "valid_trials": 1, "avg_latency_ms": 210.5, "accuracy_pct": 98.0}
    }
    result = await pii_audit_task(payload)
    assert result["pii_clean"] is True
    assert result["violation_detected"] is False

@pytest.mark.asyncio
async def test_vestibular_task_normal_vs_elevated():
    # Normal latency (210ms)
    norm_res = await analyze_vestibular_task({"total_trials": 8, "valid_trials": 8, "avg_latency_ms": 210.0, "accuracy_pct": 96.0}, [])
    assert norm_res["status"] == "NORMAL"
    assert norm_res["vestibular_score"] >= 80.0

    # Elevated latency (260ms)
    elev_res = await analyze_vestibular_task({"total_trials": 8, "valid_trials": 8, "avg_latency_ms": 260.0, "accuracy_pct": 88.0}, [])
    assert elev_res["status"] == "ELEVATED"

    # Severe latency (310ms)
    sev_res = await analyze_vestibular_task({"total_trials": 8, "valid_trials": 8, "avg_latency_ms": 310.0, "accuracy_pct": 75.0}, [])
    assert sev_res["status"] == "SEVERE"

@pytest.mark.asyncio
async def test_inconclusive_quality_gate():
    # Low quality session (3 valid of 8 trials)
    incon_res = await analyze_vestibular_task({"total_trials": 8, "valid_trials": 3, "avg_latency_ms": 210.0, "accuracy_pct": 37.5}, [])
    assert incon_res["status"] == "INCONCLUSIVE"
    assert "data-quality thresholds" in incon_res["clinical_observations"]

@pytest.mark.asyncio
async def test_cognitive_task_trajectory():
    past_sessions = [{"avg_latency_ms": 300.0}, {"avg_latency_ms": 280.0}]
    cog_res = await analyze_cognitive_task(220.0, past_sessions)
    assert cog_res["trend"] == "IMPROVING"
    assert cog_res["baseline_delta_pct"] < 0

@pytest.mark.asyncio
async def test_submit_voms_and_trajectory_flow():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        test_payload = {
            "patient_clerk_id": "test_patient_unit_001",
            "patient_email": "unit.test@oculupi.health",
            "patient_name": "Unit Test Patient",
            "tested_at": "2026-08-29T16:50:00Z",
            "trials": [
                {
                    "trial_id": 1,
                    "stimulus_x_pct": 15.0,
                    "stimulus_timestamp_ms": 1000.0,
                    "gaze_detected_timestamp_ms": 1215.0,
                    "latency_ms": 215.0,
                    "horizontal_deviation": 0.02,
                    "valid": True,
                },
                {
                    "trial_id": 2,
                    "stimulus_x_pct": 85.0,
                    "stimulus_timestamp_ms": 2500.0,
                    "gaze_detected_timestamp_ms": 2720.0,
                    "latency_ms": 220.0,
                    "horizontal_deviation": 0.03,
                    "valid": True,
                },
            ],
            "aggregate": {
                "total_trials": 2,
                "valid_trials": 2,
                "invalid_trials": 0,
                "avg_latency_ms": 217.5,
                "min_latency_ms": 215.0,
                "max_latency_ms": 220.0,
                "accuracy_pct": 96.0,
            },
        }

        tok = make_unsigned_token({"sub": "test_patient_unit_001"})
        headers = {"Authorization": f"Bearer {tok}"}
        response = await client.post("/api/analyze-voms", json=test_payload, headers=headers)
        assert response.status_code == 202
        data = response.json()
        assert data["status"] == "ACCEPTED"

@pytest.mark.asyncio
async def test_invalid_bounds_rejected_422():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        tok = make_unsigned_token({"sub": "test_patient_unit_001"})
        headers = {"Authorization": f"Bearer {tok}"}
        
        # Impossible negative latencies and counts
        bad_payload = {
            "patient_clerk_id": "test_patient_unit_001",
            "trials": [],
            "aggregate": {
                "total_trials": -5,
                "valid_trials": 0,
                "invalid_trials": 0,
                "avg_latency_ms": -99999.0,
                "min_latency_ms": 100.0,
                "max_latency_ms": 200.0,
                "accuracy_pct": 9999.0,
            }
        }
        res = await client.post("/api/analyze-voms", json=bad_payload, headers=headers)
        assert res.status_code == 422

@pytest.mark.asyncio
async def test_forged_clinician_role_is_rejected():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Attacker token claiming CLINICIAN role
        forged_tok = make_unsigned_token({"sub": "attacker_user_999", "role": "CLINICIAN"})
        headers = {"Authorization": f"Bearer {forged_tok}"}
        
        res = await client.get("/api/patients", headers=headers)
        # Must be 403 Forbidden because User.role in DB is PATIENT
        assert res.status_code == 403

@pytest.mark.asyncio
async def test_public_verification_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Generate a real report workflow output
        workflow_out = await execute_voms_workflow(
            session_id="sess_verify_001",
            patient_id="pt_verify_001",
            payload={
                "tested_at": "2026-08-29T18:00:00Z",
                "aggregate": {"total_trials": 8, "valid_trials": 8, "avg_latency_ms": 210.0, "accuracy_pct": 98.0},
                "trials": [{"trial_id": i, "valid": True, "latency_ms": 210.0} for i in range(1, 9)],
                "symptom_scores": {"headache": 0, "dizziness": 0, "nausea": 0, "fogginess": 0}
            },
            historical_sessions=[]
        )

        valid_report = {
            "session_id": "sess_verify_001",
            "patient_id": "pt_verify_001",
            "tested_at": "2026-08-29T18:00:00Z",
            "overall_status": workflow_out["overall_status"].value,
            "vestibular_score": workflow_out["vestibular_score"],
            "cognitive_score": workflow_out["cognitive_score"],
            "saccadic_delay_ms": workflow_out["saccadic_delay_ms"],
            "baseline_delta_pct": workflow_out["baseline_delta_pct"],
            "recommendations": workflow_out["recommendations"],
            "clinical_summary": workflow_out["clinical_summary"],
            "integrity_hash": workflow_out["integrity_hash"],
        }

        # 1. Verification of untouched report must succeed
        res = await client.post("/api/verify", json={"report": valid_report})
        assert res.status_code == 200
        assert res.json()["verified"] is True

        # 2. Tampered report (e.g. changing status to NORMAL when it was something else or changing score)
        tampered_report = dict(valid_report)
        tampered_report["vestibular_score"] = 99.9
        res_tampered = await client.post("/api/verify", json={"report": tampered_report})
        assert res_tampered.status_code == 200
        assert res_tampered.json()["verified"] is False

@pytest.mark.asyncio
async def test_unsigned_token_rejected_when_not_allowed():
    from app.config import settings
    original = settings.ALLOW_UNSIGNED_TOKENS
    settings.ALLOW_UNSIGNED_TOKENS = False
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            tok = make_unsigned_token({"sub": "user_123"})
            res = await client.get("/api/patients", headers={"Authorization": f"Bearer {tok}"})
            assert res.status_code == 401
    finally:
        settings.ALLOW_UNSIGNED_TOKENS = original


def test_voms_job_state_machine_valid_and_invalid_transitions():
    from app.models import VomsJob, JobStatus
    from app.jobs import transition_job, InvalidJobTransitionError

    # Happy path: PENDING -> PROCESSING -> COMPLETE
    job = VomsJob(id="job_1", session_id="s1", patient_id="p1", status=JobStatus.PENDING, payload={})
    transition_job(job, JobStatus.PROCESSING, attempts=1)
    assert job.status == JobStatus.PROCESSING
    assert job.attempts == 1

    transition_job(job, JobStatus.COMPLETE)
    assert job.status == JobStatus.COMPLETE
    assert job.last_error is None

    # COMPLETE is strictly terminal
    for illegal in (JobStatus.PENDING, JobStatus.PROCESSING, JobStatus.FAILED):
        with pytest.raises(InvalidJobTransitionError):
            transition_job(job, illegal)

    # Retry & reap path: PENDING -> PROCESSING -> PENDING -> PROCESSING -> FAILED -> PROCESSING
    retry_job = VomsJob(id="job_2", session_id="s2", patient_id="p1", status=JobStatus.PENDING, payload={})
    with pytest.raises(InvalidJobTransitionError):
        transition_job(retry_job, JobStatus.COMPLETE)  # cannot skip PROCESSING

    transition_job(retry_job, JobStatus.PROCESSING, attempts=1)
    with pytest.raises(InvalidJobTransitionError):
        transition_job(retry_job, JobStatus.PROCESSING, attempts=2)  # cannot double-claim

    transition_job(retry_job, JobStatus.PENDING, error="transient error")
    assert retry_job.status == JobStatus.PENDING
    assert retry_job.last_error == "transient error"

    transition_job(retry_job, JobStatus.PROCESSING, attempts=2)
    transition_job(retry_job, JobStatus.FAILED, error="max retries", attempts=3)
    assert retry_job.status == JobStatus.FAILED

    with pytest.raises(InvalidJobTransitionError):
        transition_job(retry_job, JobStatus.COMPLETE)  # FAILED cannot jump to COMPLETE

    transition_job(retry_job, JobStatus.PROCESSING, attempts=3)
    assert retry_job.status == JobStatus.PROCESSING
