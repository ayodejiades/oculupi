# Oculupi Clinical Design System & VOMS Neurological Isolation Standard

## 1. The Core Law: Permanent Neurological Dark Mode is Mandatory

Even though standard enterprise medical software often defaults to high-contrast light mode, **a digitized, self-administered VOMS concussion application MUST run entirely in Photophobia-Safe Dark Mode**.

### Medical & Neurological Rationale
1. **Photophobia & Visual Fatigue Prevention**: Concussed and brain-injured patients experience acute light sensitivity. A bright screen triggers headaches, ocular strain, and nausea *before the test even begins*, corrupting diagnostic baseline data.
2. **Diagnostic Accuracy**: Isolating the visual field ensures that symptom provocation is strictly caused by vestibular-ocular stress from physical eye movement, NOT screen glare or backlighting.
3. **Radiology & Neuro-Ophthalmic Precedent**: Like MRI, CT, and fluoroscopy diagnostic viewers, VOMS requires high-contrast visual isolation to eliminate peripheral distractions.

---

## 2. Color Profile Specifications (Photophobia-Safe)

| Element | Hex Code | Tailwind Equivalent | Neurological & Visual Purpose |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#1A1F26` | `bg-[#1a1f26]` | Deep Slate. Avoids pure `#000000` to prevent astigmatic halation and text bleeding. |
| **Container Boxes** | `#2D3748` | `bg-[#2d3748]` / `border-slate-600` | Slate Gray solid surfaces replacing noisy drop shadows. |
| **Fixation Target** | `#ECC94B` | `bg-[#ecc94b]` / `text-[#ecc94b]` | Canary Yellow. Peak foveal visibility for 60 FPS eye-tracking without harsh glare. |
| **Primary UI Text** | `#E2E8F0` | `text-[#e2e8f0]` | Muted Off-White. High legibility without optical fatigue for patients with blurred vision. |
| **Secondary / Labels** | `#A0AEC0` | `text-[#a0aec0]` | Muted Slate. Peripheral de-emphasis. |
| **Normal / Cleared** | `#48BB78` | `text-[#48bb78]` / `bg-emerald-900/30` | Soft Sage Emerald for healthy threshold status (<230ms). |
| **Delayed / Severe** | `#F56565` | `text-[#f56565]` / `bg-rose-900/30` | Soft Coral for vestibular latency delays. |

---

## 3. Structural Rules for Patient Self-Testing

1. **Complete Layout Isolation During Testing**:
   - When a test is active (`/test`), **100% of the UI chrome vanishes**.
   - No sidebars, navigation bars, headers, floating timers, or extraneous indicators.
   - Only the Canary Yellow (`#ECC94B`) fixation target exists on the `#1A1F26` canvas.

2. **Blind Interaction & Keyboard Hotkeys**:
   - Patients with acute vestibular impairment cannot constantly glance down between screen and mouse.
   - **Spacebar**: Giant Start / Pause / Resume toggle.
   - **0 through 9 Numpad**: Blind tap inputs for self-reported symptom scores (Headache, Dizziness, Nausea, Fogginess).

3. **Audio Guidance & Screen Reader Prompts**:
   - High-contrast audio synthesized prompts ("Follow the moving dot", "Keep your head still").

4. **Zero Kinetic Disorientation**:
   - Zero aggressive parallax, spinning decorative rings, or continuous shifting background text.
   - Moving background elements induce dizziness and nausea in concussed patients.

5. **Physical Subtense Scaling**:
   - 30° horizontal angular arc calibrated against inner-to-outer canthus eye span.
