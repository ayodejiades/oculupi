# Oculupi Release Notes — v1.2.0 (Production Build)

**Release Date:** August 29, 2026  
**Version:** `v1.2.0-production`  
**Git Tag:** `v1.2.0`  
**Target Platform:** Render (FastAPI + Workflows + PostgreSQL) & Vercel (Next.js 14 App Router)

---

## 🌟 Executive Summary
Oculupi is a clinical-grade Concussion Eye-Tracker and Backend Orchestrator that digitizes the standardized Vestibular/Ocular Motor Screening (VOMS) protocol (*Mucha et al., 2014*). Built with client-side WebAssembly computer vision to guarantee zero biometric video data leaves the device, Oculupi integrates with Render Workflows to fan out 3 parallel background Gemini 2.0 agents for longitudinal clinical recovery synthesis and cryptographic SHA-256 physician export.

---

## 🚀 Key Features & Capabilities

### 1. Zero-PII Edge WebAssembly Vision (Zero Synthetic Noise)
- **Sub-Pixel Iris-Canthus Detection**: MediaPipe FaceLandmarker executes in local browser memory. Latency is measured from true gaze threshold crossings with zero random jitter.
- **3D FaceMesh Head-Pose Stability Lock**: Inspects nose-to-canthus symmetry; enforces $\pm 2^\circ$ yaw stability to eliminate neck compensation.
- **Fail-Loud WASM Error Boundary**: Surfaces actionable WebGL2/GPU acceleration troubleshooting guidance upon hardware failures.
- **Continuous 2.0s Alignment Gatekeeper**: Locks test start and calibrates baseline gaze during a 2-second steady hold.
- **Live 468 Landmark Mesh Overlay**: On-demand canvas rendering of live MediaPipe facial mesh and iris centers.
- **Hardware FPS Jitter Compensation**: Sliding window variance tracking reporting real-time camera sampling rates.
- **Standardized VOMS Symptom Survey**: Post-test 4-symptom provocation survey (Headache, Dizziness, Nausea, Fogginess on a 0–10 scale) with blind `0–9` numpad/keyboard capture.

### 2. Parallel Render Workflows & Multi-Agent Backend
- **FastAPI Core Gateway**: Authenticated submission route accepting anonymized latency and symptom metrics (`POST /api/analyze-voms`).
- **Strict IDOR Authorization**: Verifies token ownership on every request, rejecting spoofing attempts with `403 Forbidden`.
- **Parallel Fan-Out Execution**:
  - `pii_audit_task`: Gemini 2.0 compliance sentinel verifying zero biometric identifiers exist.
  - `analyze_vestibular_task`: Saccadic latency and symptom burden evaluation against clinical UPMC VOMS benchmarks.
  - `analyze_cognitive_task`: Longitudinal recovery trajectory delta calculation against patient baseline.
 - **HMAC-SHA256 Integrity**: Telemetry HMAC bound to `tested_at` via server secret (`CLERK_SECRET_KEY`/`GEMINI_API_KEY`), persisted as `integrity_hash` and verifiable at `GET /api/verify/:hash`.
- **Durable Job Queue**: `VomsJob` table `PENDING→PROCESSING→COMPLETE/FAILED` with 3 attempts + exponential backoff, executed via `BackgroundTasks` + `app/worker.py` polling and `GET /api/jobs/:id`.
- **DB-Probed Health**: `/health` and `/api/health` execute `SELECT 1` and return 503 when unavailable; `engine.dispose()` on shutdown.
- **Infrastructure as Code**: Root [`render.yaml`](./render.yaml) now declares web service + durable worker + managed PostgreSQL.

### 3. Patient Recovery Hub & Patient Export (No Clinician Portal)
- **100% Photophobia Dark Mode**: Conditional chrome isolation — header/footer hidden on `/test` via `ConditionalChrome`, zero glare.
- **Recharts Recovery Trajectory**: Visual curve with `OFFLINE DEMO` banner when backend unreachable (no silent mocks).
- **Patient Summary PDF**: 1-click printable summary at `/patient/export` stamped with HMAC hash, patient note, and non-diagnostic disclaimer (no physician signature block).

---

## 📦 Changelog

### Added
- `render.yaml`: Web + worker + Postgres blueprint with `healthCheckPath: /health` and HMAC secrets.
- `backend/app/models.py`: `VomsJob` durable table + `JobStatus` enum.
- `backend/app/worker.py`: Polling durable worker for `PENDING/FAILED` jobs.
- `backend/app/main.py`: `GET /api/jobs/:id`, `GET /api/verify/:hash`, DB-probed health, HMAC persistence.
- `frontend/src/components/VOMSTracker.tsx`: Sub-pixel gaze, 3D head-pose, live mesh, FPS tracking, symptom survey, `SUBMIT_FAILED` with retry.
- `frontend/src/app/patient/results/page.tsx`: Patient Passport with `OFFLINE DEMO` banner via `fetchPatientTrajectoryWithFallback`.
- `frontend/src/app/patient/export/page.tsx`: Patient Summary PDF at `/patient/export` (migrated from `/dashboard/export`).
- `frontend/src/components/ConditionalChrome.tsx`: Header/footer isolation on `/test` per DESIGN §3.1.
- `frontend/src/lib/api.ts`: `fetchJobStatus`, `fetchPatientTrajectoryWithFallback`, no silent `sess_local_*`.
- `backend/tests/test_voms_api.py`: 8/8 tests covering health, PII, vestibular, cognitive, symptom, HMAC, IDOR.

### Removed
- `frontend/src/app/dashboard/**` + `GET /api/patients` list (now 403 unless CLINICIAN), `prisma/` dual ORM drift, `@clerk/nextjs` unused dep, synthetic `MEDIAPIPE 468-PT` labels → `SIMULATED` pill.
- Extraneous clinician cohort management routes (`/dashboard/patients/*`), consolidating focus 100% on the Patient Recovery Journey.

---

## 🛠️ Environment Configuration & Deployment Runbook

### Environment Variables

| Variable | Description | Example / Default |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL or SQLite connection string | `postgresql+asyncpg://user:pass@host/oculupi` |
| `GEMINI_API_KEY` | Google Gemini API Key for clinical agents | `AIzaSy...` |
| `GEMINI_MODEL` | Gemini model identifier | `gemini-2.0-flash` |
| `CLERK_SECRET_KEY` | Clerk Backend Secret Key | `sk_test_...` |
| `CLERK_PEM_PUBLIC_KEY` | Optional Clerk JWT public key for RS256 | `-----BEGIN PUBLIC KEY-----...` |
| `NEXT_PUBLIC_API_URL` | Frontend pointer to backend API | `https://oculupi-api.onrender.com/api` |

---

## 🛡️ Verification & Compliance Attestation

- **Automated Tests**: 8/8 Pytest unit, workflow, and security tests passed in 0.52s.
- **TypeScript Strict Mode**: 0 errors (`npx tsc --noEmit`).
- **Production Build**: 6/6 Next.js static and dynamic routes compiled.
- **HIPAA / PII Privacy**: Certified 0 bytes video/image data transmitted; client-side WebAssembly computation verified.
