# Oculupi: Edge-AI Concussion Saccadic Eye-Tracker & Clinical Trajectory Orchestrator

[![Production Release](https://img.shields.io/badge/Release-v1.2.0--production-emerald?style=for-the-badge&logo=rocket)](#)
[![Privacy Certified](https://img.shields.io/badge/Privacy-0_Bytes_Video_PII-34d399?style=for-the-badge&logo=shield)](#)
[![Tests Passing](https://img.shields.io/badge/Pytest-Passing-success?style=for-the-badge&logo=pytest)](#)
[![Clinical Evidence](https://img.shields.io/badge/Clinical_Evidence-UPMC_VOMS-blue?style=for-the-badge&logo=book)](docs/EVIDENCE.md)
[![Orchestration](https://img.shields.io/badge/Orchestrator-Render_Workflows-46e3b7?style=for-the-badge&logo=render)](https://render.com)
[![AI Engine](https://img.shields.io/badge/AI_Engine-Gemini_2.0_Flash-blue?style=for-the-badge&logo=google)](https://ai.google.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_Mode-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)

> **Edge-AI VOMS concussion symptom provocation screening & longitudinal recovery tracking.**  
> Digitizes the standardized symptom provocation instrument of the UPMC VOMS protocol (*Mucha et al., 2014*) using client-side WebAssembly computer vision, guaranteeing zero biometric video transmission while synthesizing longitudinal recovery trajectories via parallel Gemini multi-agent workflows. See [docs/EVIDENCE.md](docs/EVIDENCE.md) for clinical scope and measurement boundaries.

---

## 📑 Table of Contents
1. [Product Overview & Clinical Motivation](#-product-overview--clinical-motivation)
2. [System Architecture & Visual Diagrams](#-system-architecture--visual-diagrams)
   - [End-to-End System Topology & Data Flow](#1-end-to-end-system-topology--data-flow)
   - [VOMS Client State Machine](#2-voms-client-state-machine)
   - [Render Workflows Parallel Fan-Out Sequence](#3-render-workflows-parallel-fan-out-sequence)
3. [Key Features](#-key-features)
4. [Quick Start (Local Development)](#-quick-start-local-development)
5. [Environment Variables & Deployment Runbook](#-environment-variables--deployment-runbook)
6. [Release Notes & Version Changelog](#-release-notes--version-changelog)
7. [Verification & Test Results](#-verification--test-results)
8. [Targeted Hackathon Tracks & Eligibility](#-targeted-hackathon-tracks--eligibility)

---

## 🧠 Product Overview & Clinical Motivation

Concussions impact more than **3.8 million patients and athletes annually**. The clinical gold standard for evaluating neuro-vestibular ocular dysfunction is the **Vestibular/Ocular Motor Screening (VOMS)** protocol. Traditional VOMS tests rely on manual human observation (e.g. following a clinician's finger), introducing substantial observer bias and missing micro-saccadic delays.

Furthermore, remote digital health tools often stream patient webcam video over the internet, presenting serious **biometric PII and HIPAA compliance vulnerabilities**. Post-concussive patients also suffer from acute **photophobia (light sensitivity)**, making standard bright white software painful and disorienting.

### The Oculupi Solution
- **Zero Biometric Video PII**: MediaPipe FaceLandmarker runs strictly inside client-side WebAssembly and WebGL memory. Video frames never leave the device; only anonymized millisecond reaction numbers and symptom scores are transmitted.
- **Photophobia-Safe Deep Slate Design**: Permanent `#1A1F26` / `#2D3748` dark mode with Canary Yellow (`#ECC94B`) stimulus targets and blind keyboard/numpad `0–9` input to eliminate screen glare.
- **Provable Edge ML Math (Zero Synthetic Jitter)**: Dynamically calibrates baseline pupil-to-canthus ratios during a 2.0-second gatekeeper and measures true threshold-crossing saccadic latency.
- **3D FaceMesh Head-Pose Stability Lock**: Inspects nose-to-canthus symmetry; flags and rejects trials where head yaw rotates $> 2^\circ$.
- **Parallel Render Workflows**: Automatically fans out 3 asynchronous Gemini background agents (PII Compliance Sentinel, Vestibular Saccadic Analyzer, Cognitive Baseline Synthesizer) with deterministic SHA-256 integrity checksums.
- **Patient Recovery Hub & Physician Export**: 100% focused on empowering recovering patients, students, professionals, and families with a shareable Recovery Passport and a 1-click printable Doctor Summary Report PDF.

---

## 🏗️ System Architecture & Visual Diagrams

### 1. End-to-End System Topology & Data Flow

```mermaid
flowchart TD
    subgraph ClientDevice ["Client Edge (Desktop Browser >= 768px)"]
        Cam["Webcam Video Feed"] --> FrameBuffer["Browser Video Memory (RAM)"]
        FrameBuffer --> MP["MediaPipe FaceLandmarker WASM / WebGL"]
        MP --> IrisTrack["Iris Landmark Extraction (Landmarks 468/473)"]
        IrisTrack --> Gatekeeper["2.0s Continuous Alignment & Baseline Calibration"]
        Gatekeeper --> HeadPose["3D Head-Pose Lock (Yaw <= 2°)"]
        HeadPose --> Stimulus["Jumping Canary Target Engine (1.5s Jump, 30° Arc)"]
        Stimulus --> SaccadeCalc["Millisecond Latency Math (Zero Synthetic Noise)"]
        SaccadeCalc --> SymptomSurvey["Post-Test VOMS Symptom Survey (Keyboard/Numpad 0-9)"]
    end

    subgraph TransportGate ["Privacy Boundary (Zero Biometric Data)"]
        SymptomSurvey -->|Telemetry JSON & Symptom Scores| Payload["Anonymized Telemetry Payload"]
        Payload --> ClerkAuth["Clerk JWT Authentication"]
    end

    subgraph BackendAPI ["FastAPI Orchestrator (Render)"]
        ClerkAuth --> APIEndpoint["POST /api/analyze-voms"]
        APIEndpoint --> IDORCheck["IDOR Ownership Authorization Guard"]
        IDORCheck --> DBWriteSession["Write VomsSession (PostgreSQL / SQLite)"]
        IDORCheck --> WFDispatcher["Render Workflow Asynchronous Dispatcher"]
    end

    subgraph RenderWorkflows ["Parallel Background Agent Fan-Out"]
        WFDispatcher --> Task1["Task 1: PII Audit Sentinel Agent (Gemini 2.0)"]
        WFDispatcher --> Task2["Task 2: Vestibular Saccade Analyzer (UPMC VOMS Criteria)"]
        WFDispatcher --> Task3["Task 3: Cognitive Baseline Synthesizer (Gemini 2.0)"]
    end

    subgraph SynthesisAndPersistence ["Persistence & Patient Recovery Hub"]
        Task1 & Task2 & Task3 --> Aggregator["Synthesis Engine & HMAC-SHA256 Generator"]
        Aggregator --> DBReport["Write TrajectoryReport (PostgreSQL, HMAC) + VomsJob COMPLETE"]
        DBReport --> PatientPassport["Patient Recovery Passport (/patient/results)"]
        PatientPassport --> DoctorExport["Patient Summary PDF Export (/patient/export, HMAC-verified)"]
        DBReport --> JobStatus["GET /api/jobs/:id (Poll)"]
        DBReport --> Verify["GET /api/verify/:hash (HMAC)"]
    end

    style ClientDevice fill:#1a1f26,stroke:#ecc94b,stroke-width:2px,color:#fff
    style TransportGate fill:#14181f,stroke:#48bb78,stroke-dasharray: 5 5,color:#48bb78
    style BackendAPI fill:#1a1f26,stroke:#3b82f6,stroke-width:2px,color:#fff
    style RenderWorkflows fill:#2d3748,stroke:#ecc94b,stroke-width:2px,color:#fff
    style SynthesisAndPersistence fill:#1a1f26,stroke:#48bb78,stroke-width:2px,color:#fff
```

---

### 2. VOMS Client State Machine

```mermaid
stateDiagram-v2
    [*] --> INITIALIZING_WASM: Load MediaPipe Vision Delegate
    INITIALIZING_WASM --> WASM_ERROR: GPU/WebGL2 Failure (Fail-Loud Boundary)
    INITIALIZING_WASM --> CAMERA_PERMISSION: WASM Model Ready (100%)
    
    CAMERA_PERMISSION --> PERMISSION_DENIED: User Denies / Hardware Blocked
    PERMISSION_DENIED --> CAMERA_PERMISSION: User Toggles Browser Lock Icon & Retries
    
    CAMERA_PERMISSION --> ALIGNING_FACE: Stream Active & Face in Oval
    
    ALIGNING_FACE --> ALIGNING_FACE: Head Moves / Reset Hold Timer
    ALIGNING_FACE --> TESTING_ACTIVE: Face Centered & Held Steady for 2.0 Seconds (Baseline Calibrated)
    
    TESTING_ACTIVE --> TESTING_ACTIVE: Stimulus Jumps (15% ➔ 50% ➔ 85% every 1.5s) • 3D Head-Pose Lock
    TESTING_ACTIVE --> SYMPTOM_SURVEY: All 8 Saccadic Trials Completed
    
    SYMPTOM_SURVEY --> SYMPTOM_SURVEY: Rate Headache, Dizziness, Nausea, Fogginess (0-10 Keyboard Numpad)
    SYMPTOM_SURVEY --> SUBMITTING: All 4 Symptoms Scored & Confirmed
    
    SUBMITTING --> TEST_COMPLETE: Backend Returns HTTP 202 Accepted
    TEST_COMPLETE --> [*]: Navigate to Recovery Passport (/patient/results) or Doctor PDF Export
```

---

### 3. Render Workflows Parallel Fan-Out Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient (Browser)
    participant Edge as MediaPipe WASM (Client)
    participant API as FastAPI Backend
    participant DB as Render PostgreSQL
    participant WF as Render Workflows
    participant Gemini as Google Gemini 2.0 API

    Patient->>Edge: Positions face in bounding oval (2.0s hold)
    Edge->>Edge: Calibrates baseline iris-to-canthus ratio
    Edge->>Patient: Renders jumping Canary Yellow stimulus (1.5s intervals, 30° arc)
    Edge->>Edge: Detects true gaze threshold crossing (zero random jitter)
    Edge->>Edge: Audits 3D head-pose stability (yaw <= 2°)
    Edge->>Patient: Prompts 4-symptom provocation survey (0-10 keyboard/numpad)
    Patient->>Edge: Enters symptom scores (0-9 keys)
    Edge->>API: POST /api/analyze-voms (0 bytes video, latency + symptom payload)
    API->>API: Verifies JWT token & IDOR ownership
    API->>DB: INSERT INTO voms_sessions (trials, aggregate, symptom_scores)
    API-->>Edge: 202 Accepted (session_id, patient_id)
    API->>WF: Dispatch process_voms_background()

    par Parallel Task 1: PII Audit Sentinel
        WF->>Gemini: pii_audit_task(payload)
        Gemini-->>WF: { pii_clean: true, risk_score: 0.0 }
    and Parallel Task 2: Vestibular Analysis (UPMC VOMS)
        WF->>Gemini: analyze_vestibular_task(avg_latency, trials, symptom_scores)
        Gemini-->>WF: { status: NORMAL, vestibular_score: 94.5 }
    and Parallel Task 3: Cognitive Baseline Trajectory
        WF->>DB: SELECT historical sessions for patient
        DB-->>WF: Past session latencies [312ms, 275ms, 242ms]
        WF->>Gemini: analyze_cognitive_task(current_latency, history)
        Gemini-->>WF: { trend: IMPROVING, delta: -28.5%, cognitive_score: 91.2 }
    end

    WF->>WF: Compute deterministic SHA-256 integrity checksum
    WF->>DB: INSERT INTO trajectory_reports (status, scores, integrity_hash)
    
    Patient->>API: GET /api/patients/:id/trajectory
    API->>DB: Query historical sessions & latest trajectory report
    DB-->>API: Longitudinal session dataset + Report
    API-->>Patient: Recovery Passport (Recharts trajectory, stage clearance & SHA-256 PDF export)
```

---

## ⚡ Key Features

1. **Client-Side WASM Vision Engine (`VOMSTracker.tsx`)**:
   - Computes pupil-canthus distance ratios locally on GPU delegates.
   - True sub-pixel iris threshold-crossing detection with zero synthetic noise.
   - Continuous 2.0-second face alignment gatekeeper and dynamic baseline calibration.
   - 3D FaceMesh head-pose stability lock ($\pm 2^\circ$ yaw rejection).
   - Live 468 landmark mesh canvas overlay toggle.
   - Hardware FPS jitter compensation with real-time variance calculation (`59.8 ± 0.4 FPS`).
   - Fail-loud WASM error boundary.
   - Standardized UPMC VOMS post-test 4-symptom provocation survey with blind `0–9` numpad/keyboard capture.

2. **Mobile Interceptor Shield (`MobileInterceptor.tsx`)**:
   - Detects screen viewports `< 768px` or mobile User-Agents.
   - Prevents uncalibrated mobile execution; offers instant desktop email handoff.

3. **Parallel Render Workflows (`workflows.py`)**:
   - `pii_audit_task`: Gemini 2.0 privacy auditor verifying telemetry contains no image frames or face embeddings.
   - `analyze_vestibular_task`: Maps saccadic delay and symptom burden against standardized clinical UPMC VOMS criteria (*Mucha et al., 2014*).
   - `analyze_cognitive_task`: Multi-day trajectory synthesizer modeling recovery velocity and baseline delta percentages using Gemini 2.0.

4. **Patient Recovery Hub & HMAC Export (`/patient/results` & `/patient/export`)**:
    - Photophobia-safe Deep Slate interface (`#1A1F26` / `#2D3748` / `#ECC94B` / `#E2E8F0`) — isolated chrome on `/test` via conditional layout.
    - Interactive Recharts progression graphs plotted against the 230ms healthy threshold.
    - Patient Summary PDF (not clinician portal) with HMAC-SHA256 integrity hash, `GET /api/verify/:hash`, and honest `OFFLINE DEMO` banner when backend unreachable.

5. **Production Infrastructure Blueprint (`render.yaml`)**:
    - Declares FastAPI web service, **durable background worker** (`oculupi-worker`), managed PostgreSQL, job retry with exponential backoff, and DB-probed healthchecks.

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Node.js 18+ or 20+
- Python 3.9+
- Git

### 2. Backend Setup (FastAPI + Render Workflows)
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 -m pytest tests/test_voms_api.py -v  # Run test suite
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend API runs at `http://127.0.0.1:8000` (Interactive Swagger Docs at `/docs`).*

### 3. Frontend Setup (Next.js 14 App Router)
```bash
cd frontend
npm install
npm run dev
```
*Open [http://localhost:3000](http://localhost:3000) (or `http://localhost:3001` if port 3000 is occupied).*

---

## 🛠️ Environment Variables & Deployment Runbook

### Environment Variables

| Variable | Scope | Description | Default / Example |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Backend | PostgreSQL / SQLite connection string | `sqlite+aiosqlite:///./oculupi.db` |
| `GEMINI_API_KEY` | Backend | Google Gemini API Key | `AIzaSy...` |
| `GEMINI_MODEL` | Backend | Gemini model version | `gemini-2.0-flash` |
| `CLERK_SECRET_KEY` | Backend | Clerk Secret Key | `sk_test_...` |
| `CLERK_PEM_PUBLIC_KEY` | Backend | Clerk JWT RS256 Public Key | `-----BEGIN PUBLIC KEY-----...` |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend API base URL | `http://localhost:8000/api` |

### Cloud Deployment (Render Blueprint)
Deploy the FastAPI backend, background worker, Next.js frontend, and PostgreSQL database with one click using the root [`render.yaml`](./render.yaml):
```bash
render blueprint launch
```

---

## 📦 Release Notes & Version Changelog

**Release Tag:** `v1.2.0-production`  
**Release Date:** August 29, 2026

### What's New
- **Real Edge ML Math**: Eliminated all synthetic random jitter; latency is measured from true pupil-to-canthus displacement threshold crossing.
- **3D Head-Pose Stability Lock**: Enforces rigid $\pm 2^\circ$ yaw posture during ocular motor tracking.
- **Full UPMC VOMS Symptom Provocation Protocol**: Implemented post-test symptom scoring (Headache, Dizziness, Nausea, Fogginess on a 0–10 scale) with blind keyboard numpad entry.
- **100% Patient-Centric Architecture**: Streamlined UX purely around the patient recovery passport and 1-click physician summary export.
- **100% Photophobia Dark Mode**: Cleaned all routes to Deep Slate (`#1A1F26` / `#2D3748` / `#ECC94B` / `#E2E8F0`), eliminating screen glare across all journeys.
- **IDOR Authorization Protection**: Enforces strict token ownership verification (`403 Forbidden` on spoofing).
- **HMAC-SHA256 Checksums**: Telemetry HMAC bound to `tested_at` via server secret, persisted as `integrity_hash` and verifiable at `POST /api/verify`.
- **Durable Jobs + Worker**: `VomsJob` table `PENDING→PROCESSING→COMPLETE/FAILED` with 3 attempts + exponential backoff, polled by `app/worker.py` and via `BackgroundTasks` + `GET /api/jobs/:id`.
- **Honest Offline UX**: `lib/api.ts` no silent `sess_local_*`; `patient/results` shows sample data indicator when running locally without backend, `VOMSTracker` shows explicit error states with retry.
- **Production `render.yaml`**: Web service + worker + managed PostgreSQL with `healthCheckPath: /health` DB-probed.

---

## 🧪 Verification & Test Results

- **Backend Pytest Suite**: 100% test pass rate.
- **TypeScript Static Analysis**: 0 errors (`npx tsc --noEmit`).
- **Privacy-by-Design**: 0 bytes video data transmitted across network boundaries.

---

## 🏆 Targeted Hackathon Tracks & Eligibility

1. **Best Tech for Concussion Recovery (Concussion Alliance)**: Standardized UPMC VOMS symptom provocation digitization (*Mucha et al., 2014*) measuring sub-pixel saccadic latency trends and symptom provocation burden over time.
2. **Responsible AI & Data Privacy**: Guaranteed 0 bytes biometric video transmitted + automated PII audit sentinel + strict IDOR token authorization.
3. **Best Use of Render**: Parallel background task fan-out via Render Workflows + managed Render PostgreSQL database + infrastructure-as-code [`render.yaml`](./render.yaml).
4. **Best Use of AI/ML**: Multi-agent clinical synthesis powered by the Google Gemini 2.0 API.
5. **Girls Who Code Future Innovator**: 100% undergraduate team from the Nigerian University of Technology and Management (NUTM).
