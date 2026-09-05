# Clinical Evidence, Protocol Attribution & Measurement Boundaries

## 1. Clinical Protocol Attribution: UPMC VOMS

Oculupi digitizes the **symptom-provocation instrument** from the standardized Vestibular/Ocular Motor Screening (VOMS) assessment for concussion (*Mucha et al., 2014*):

> **Primary Citation**:  
> Mucha A, Collins MW, Elbin RJ, Furman JM, Troutman-Enseki C, DeRunz KE, Kontos AP.  
> *A Brief Vestibular/Ocular Motor Screening (VOMS) Assessment to Evaluate Concussions: Preliminary Findings.*  
> **The American Journal of Sports Medicine**, 2014; 42(10): 2479–2486.  
> DOI: [10.1177/0363546514543775](https://doi.org/10.1177/0363546514543775)

### Scope of the VOMS Symptom Instrument
- Standard VOMS protocol captures patient-reported symptom burden across 4 clinical axes: **Headache**, **Dizziness**, **Nausea**, and **Fogginess** (graded on a standard 0–10 Likert scale).
- Measurements are captured **pre-test (baseline)** and **post-test (provocation)** following horizontal and vertical saccadic eye movement stimuli.
- A provocation delta ($\Delta \ge 2$) on any individual symptom item indicates clinically significant vestibular-ocular sensitivity requiring clinical follow-up.

---

## 2. Exploratory Webcam Saccadic Latency Telemetry

### Relative Longitudinal Signal vs. Absolute Thresholds
- **Within-Subject Longitudinal Tracking**: Oculupi measures visually-guided horizontal saccadic latency to track recovery velocity ($\Delta \text{ ms/day}$) relative to the patient's own post-incident baseline over time.
- **Exploratory Status**: Consumer webcam saccadic latency measurements carry device-specific latency offsets and are **uncalibrated**. They are not directly comparable to laboratory infra-red scleral search coils or dedicated dual-Purkinje-image eye-tracking hardware.
- **Trend Invariance**: Because systematic device latency offsets remain constant across sessions on the same user hardware, the **trajectory curve and relative change** provide a valid, actionable recovery signal for clinicians.

---

## 3. Known Technical & Hardware Limitations

1. **Temporal Discretization**:
   - Consumer webcams deliver video frames at 30–60 FPS (approx. 16.6ms to 33.3ms per frame). Sub-millisecond timing is discretized to camera frame boundaries.
2. **Display & OS Buffering**:
   - Browser rendering loops (`requestAnimationFrame`) and OS display compositors introduce a +30ms to +80ms hardware display offset between stimulus render and photon emission.
3. **Absence of Head Immobilization**:
   - In-home screenings do not utilize bite-bars or chin-rests. Oculupi implements real-time 3-DoF head-pose Euler angle rejection ($>2^\circ$ yaw/pitch deviation) in MediaPipe WebAssembly to filter head-movement artifacts.
4. **Data Quality Gating**:
   - Sessions with $<75\%$ valid trials or $<5$ total valid saccades are marked **`INCONCLUSIVE`** and refused clinical classification.

---

## 4. Safety & Clinical Boundaries

- **Not a Diagnostic Medical Device**: Oculupi is an assistive recovery passport and self-monitoring platform. It does not provide definitive medical diagnoses or rule out intracranial pathology.
- **Emergency Red-Flag Routing**: In alignment with Concussion Alliance guidelines, any acute symptom score $\ge 7$ or progressive neurological deterioration triggers immediate emergency care referral.
