"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BiometricTelemetryFeed } from "@/components/BiometricTelemetryFeed";

export default function HomePage() {
  const [selectedDayIndex, setSelectedDayIndex] = useState(2); // Day 6 selected by default
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);

  const recoveryMilestones = [
    {
      day: "Day 1",
      title: "Acute Phase (Post-Injury)",
      stage: "Stage 1: Symptom-Limited Activity",
      latency: 318,
      symptomScore: 8,
      status: "ELEVATED IMPAIRMENT",
      statusTone: "rose",
      activity: "Complete cognitive and physical rest. Screen time strictly limited.",
      summary: "Significant delay in horizontal saccadic onset. Marked vestibulo-ocular strain provoking headache and light sensitivity.",
    },
    {
      day: "Day 3",
      title: "Early Stabilization",
      stage: "Stage 2: Light Cognitive Activity",
      latency: 284,
      symptomScore: 5,
      status: "ELEVATED IMPAIRMENT",
      statusTone: "rose",
      activity: "Short 15-minute walks permitted. Return to light passive reading in photophobia-safe environments.",
      summary: "34ms improvement from Day 1. Saccadic delay remains elevated above normal physiological baseline.",
    },
    {
      day: "Day 6",
      title: "Sub-Acute Recovery",
      stage: "Stage 3: Moderate Activity",
      latency: 242,
      symptomScore: 3,
      status: "BORDERLINE ELEVATION",
      statusTone: "amber",
      activity: "Return to partial-day school or desk work with frequent breaks. Light stationary cycling allowed.",
      summary: "Ocular motor reflex velocity approaching healthy normative threshold (230ms). Minor ocular fatigue provoked after 6 trials.",
    },
    {
      day: "Day 10",
      title: "Rehabilitation Progression",
      stage: "Stage 4: Non-Contact Training",
      latency: 218,
      symptomScore: 1,
      status: "WITHIN NORMAL LIMITS",
      statusTone: "emerald",
      activity: "Full-day academic or work attendance. Sport-specific non-contact drills and cardiovascular conditioning permitted.",
      summary: "Reaction latency fully within the healthy adult normative range (<230ms). Zero symptom provocation observed.",
    },
    {
      day: "Day 14",
      title: "Full Clearance & Baseline",
      stage: "Stage 5: Full Contact / Unrestricted",
      latency: 204,
      symptomScore: 0,
      status: "WITHIN NORMAL LIMITS",
      statusTone: "emerald",
      activity: "Medical clearance for unrestricted athletic competition, driving, and high-intensity cognitive workloads.",
      summary: "Ocular motor reaction time matches pre-injury baseline. Complete neuro-vestibular recovery verified.",
    },
  ];

  const currentMilestone = recoveryMilestones[selectedDayIndex];

  return (
    <div className="flex-1 flex flex-col font-sans bg-[#1a1f26] text-[#e2e8f0]">
      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: Photophobia-Safe Hero & High-Craft Telemetry Feed
      ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-8 pb-10 md:pt-12 md:pb-14 border-b border-[#2d3748] bg-[#1a1f26] overflow-hidden">
        {/* Subtle dark clinical background grid */}
        <div className="absolute inset-0 bg-clinical-grid opacity-40 pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Headline, Proof, CTAs */}
            <div className="lg:col-span-7 space-y-5 text-left">
              {/* Tight, Confident Editorial Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[48px] font-extrabold tracking-[-0.03em] text-[#e2e8f0] leading-[1.1] sm:leading-[1.08]">
                Concussion recovery, <br />
                <span className="text-[#ecc94b]">measured through the eyes.</span>
              </h1>

              {/* Empathetic, Human Narrative */}
              <p className="text-sm sm:text-base text-[#a0aec0] font-normal leading-relaxed max-w-xl text-pretty">
                <strong className="text-[#e2e8f0] font-semibold">Healing from a head injury shouldn&apos;t feel like guesswork.</strong> We give recovering patients, students, professionals, and families a calm, gentle way to measure neurological progress from home in 60 seconds, with zero bright screen glare and 100% privacy.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/sign-up"
                  className="group inline-flex items-center justify-center gap-3.5 pl-6 pr-2 py-2.5 rounded-full bg-[#ecc94b] hover:bg-[#e2bd3b] text-[#1a1f26] font-bold text-sm tracking-tight transition-all active:scale-[0.98] shadow-sm font-sans cursor-pointer"
                >
                  <span className="font-sans font-bold text-[15px] text-[#1a1f26]">Start test</span>
                  <span className="w-7 h-7 rounded-full bg-[#1c232d] text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-3.5 h-3.5"
                    >
                      <line x1="7" y1="17" x2="17" y2="7" />
                      <polyline points="7 7 17 7 17 17" />
                    </svg>
                  </span>
                </Link>

                <Link
                  href="/patient/results"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#2d3748] hover:bg-slate-700 text-[#e2e8f0] border border-slate-600 hover:border-slate-500 font-mono text-xs font-semibold transition-colors"
                >
                  <span>View Recovery Passport &rarr;</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Clinical Phoropter Optical Instrumentation Visual Card */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-2xl bg-[#2d3748] p-2 border border-slate-600 shadow-2xl shadow-black/50 overflow-hidden group max-w-lg mx-auto">
                <div className="relative aspect-[4/3] sm:aspect-square w-full rounded-xl overflow-hidden bg-[#14181f]">
                  <Image
                    src="/images/phoropter.jpg"
                    alt="Clinical Phoropter Ocular Examination Equipment"
                    fill
                    priority
                    className="rounded-xl object-cover w-full h-full border border-slate-800 shadow-2xl shadow-emerald-500/10 grayscale-[30%] contrast-125"
                  />
                  {/* Subtle Photophobia Dark Vignette */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14181f]/60 via-transparent to-black/20 pointer-events-none" />

                  {/* Responsive Hardware Badge Overlay */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between p-2 rounded-lg bg-[#14181f]/90 backdrop-blur-md border border-slate-700/80 text-[10px] sm:text-[11px] font-mono">
                    <span className="text-[#ecc94b] font-bold">UPMC VOMS STANDARD</span>
                    <span className="text-[#48bb78] font-bold">60 FPS EDGE WASM</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: Refined Monochromatic Trust Ribbon
      ───────────────────────────────────────────────────────────── */}
      <section className="py-4 sm:py-5 bg-[#14181f] border-b border-[#2d3748]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <div className="text-[11px] sm:text-xs font-mono uppercase tracking-wider text-slate-500 font-bold">
            Compute Infrastructure &amp; Clinical Validation
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-8 gap-y-2 text-xs sm:text-sm font-mono font-semibold text-[#a0aec0]">
            <a
              href="https://render.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#ecc94b] transition-colors"
            >
              Render Workflows
            </a>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <a
              href="https://ai.google.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#ecc94b] transition-colors"
            >
              Google Gemini 2.0
            </a>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <span className="hover:text-white transition-colors cursor-default">
              Concussion Alliance
            </span>
            <span className="text-slate-700 hidden sm:inline">•</span>
            <span className="hover:text-white transition-colors cursor-default">
              UPMC VOMS Protocol
            </span>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: Standardized 3-Step Protocol Flow
      ───────────────────────────────────────────────────────────── */}
      <section id="protocol" className="py-10 md:py-14 bg-[#1a1f26] border-b border-[#2d3748]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column */}
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-mono text-[#ecc94b] uppercase tracking-wider font-bold">
                Standardized Clinical Flow
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#e2e8f0] leading-tight">
                A calm, standardized flow.
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#a0aec0] max-w-md">
                No headset. No calibration rig. Just a laptop in dark mode, steady head, and eyes tracking the Canary Yellow target.
              </p>
            </div>

            {/* Right Column: Prominent Vertical Stepper Cards */}
            <div className="lg:col-span-7">
              <div className="relative ml-3 sm:ml-4 pl-6 sm:pl-10 border-l-2 border-[#2d3748] space-y-4 sm:space-y-5">
                {[
                  {
                    n: "01",
                    t: "Rate Baseline Symptoms",
                    d: "30 seconds. Tap keyboard 0–9 to rate headache, dizziness, nausea, and fogginess without mouse glare.",
                    tag: "30s",
                  },
                  {
                    n: "02",
                    t: "Follow Canary Target",
                    d: "Keep head still. Follow the jumping canary yellow dot across 8 calibrated horizontal eye movements at 30° arc.",
                    tag: "60s",
                  },
                  {
                    n: "03",
                    t: "Review Reflex Telemetry",
                    d: "Immediate latency breakdown. Export an official verified clinical recovery summary for your physician.",
                    tag: "Instant",
                  },
                ].map((s) => (
                  <div key={s.n} className="relative">
                    {/* Step Number Pin positioned centered on the left border */}
                    <span className="absolute -left-[37px] sm:-left-[49px] top-4 w-7 h-7 sm:w-8.5 sm:h-8.5 rounded-lg bg-[#ecc94b] text-[#1a1f26] flex items-center justify-center text-xs font-mono font-bold shadow-md">
                      {s.n}
                    </span>

                    {/* Step Card */}
                    <div className="rounded-2xl bg-[#2d3748] border border-slate-600 p-4 sm:p-5 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <div className="text-sm sm:text-base font-bold tracking-tight text-[#e2e8f0]">
                          {s.t}
                        </div>
                        <div className="text-xs text-[#a0aec0] leading-relaxed">
                          {s.d}
                        </div>
                      </div>
                      <span className="self-start sm:self-center shrink-0 text-xs font-mono font-bold px-2.5 sm:px-3 py-0.5 rounded-full bg-[#1a1f26] border border-slate-600 text-[#ecc94b]">
                        {s.tag}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 4: 14-Day Longitudinal Recovery Scrubber
      ───────────────────────────────────────────────────────────── */}
      <section className="py-10 md:py-14 bg-[#14181f] border-b border-[#2d3748]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-mono text-[#ecc94b] uppercase tracking-wider font-bold">
                Recovery Trajectory
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#e2e8f0] leading-tight">
                14-day progression, made legible.
              </h2>
              <p className="text-sm leading-relaxed text-[#a0aec0] max-w-md">
                Tap a checkpoint to examine how ocular latency, symptom scores, and clinical recovery stages progress over time.
              </p>
            </div>

            {/* Stepper Scrubber Cards with Continuous Rail */}
            <div className="lg:col-span-7">
              <div className="relative pt-3">
                {/* Continuous Horizontal Rail through pin centers */}
                <div className="absolute top-3 left-4 right-4 h-[2px] bg-[#2d3748] hidden sm:block z-0" />

                <div className="grid grid-cols-5 gap-1.5 sm:gap-3 relative z-10">
                  {recoveryMilestones.map((m, idx) => {
                    const active = selectedDayIndex === idx;
                    return (
                      <button
                        key={m.day}
                        onClick={() => setSelectedDayIndex(idx)}
                        className={`relative rounded-xl border px-1.5 py-2.5 sm:px-3 sm:py-3.5 text-center transition-all cursor-pointer select-none active:scale-[0.98] ${
                          active
                            ? "bg-[#ecc94b] text-[#1a1f26] border-[#ecc94b] shadow-xl shadow-yellow-500/10"
                            : "bg-[#2d3748] text-[#a0aec0] border-slate-600 hover:border-slate-500 hover:text-white"
                        }`}
                      >
                        {/* Top Anchor Pin Node centered on the rail */}
                        <span
                          className={`hidden sm:flex absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-xs items-center justify-center z-20 ${
                            active
                              ? "bg-[#ecc94b] border border-[#1a1f26]"
                              : "bg-[#2d3748] border border-slate-500"
                          }`}
                        >
                          <span
                            className={`rounded-xs ${
                              active ? "w-1.5 h-1.5 bg-[#1a1f26]" : "w-1 h-1 bg-slate-400"
                            }`}
                          />
                        </span>

                        {/* Card Content with responsive Day format */}
                        <div
                          className={`text-[10px] sm:text-[11px] font-mono tracking-wider font-semibold uppercase ${
                            active ? "text-[#1a1f26]/80 font-bold" : "text-slate-400"
                          }`}
                        >
                          <span className="sm:hidden">{m.day.replace("Day ", "D")}</span>
                          <span className="hidden sm:inline">{m.day}</span>
                        </div>
                        <div
                          className={`text-sm sm:text-lg font-bold tracking-tight tabular-nums mt-0.5 ${
                            active ? "text-[#1a1f26]" : "text-[#e2e8f0]"
                          }`}
                        >
                          {m.latency}
                        </div>
                        <div
                          className={`text-[9px] sm:text-[11px] font-mono mt-0.5 ${
                            active ? "text-[#1a1f26]/80" : "text-slate-400"
                          }`}
                        >
                          ms
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Milestone Details Card */}
          <div className="rounded-2xl border border-slate-600 bg-[#2d3748] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-600 pb-3.5">
              <div>
                <div className="text-xs font-mono text-[#ecc94b] font-bold uppercase">
                  {currentMilestone.day} • {currentMilestone.stage}
                </div>
                <h3 className="text-base sm:text-xl font-bold text-[#e2e8f0] pt-0.5">
                  {currentMilestone.title}
                </h3>
              </div>

              <span
                className={`text-xs font-mono px-2.5 py-0.5 rounded-sm font-bold self-start sm:self-auto ${
                  currentMilestone.statusTone === "emerald"
                    ? "bg-emerald-950/60 text-[#48bb78] border border-emerald-800"
                    : currentMilestone.statusTone === "amber"
                    ? "bg-yellow-950/60 text-[#ecc94b] border border-yellow-800"
                    : "bg-rose-950/60 text-[#f56565] border border-rose-800"
                }`}
              >
                {currentMilestone.status}
              </span>
            </div>

            {/* 3 Telemetry Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
              <div className="p-3.5 rounded-xl bg-[#1a1f26] border border-[#2d3748] space-y-1">
                <div className="text-[11px] sm:text-xs font-mono text-slate-400 font-bold">EYE REACTION LATENCY</div>
                <div className="text-xl sm:text-2xl font-bold text-[#ecc94b] font-mono">
                  {currentMilestone.latency} <span className="text-sm font-normal text-slate-400">ms</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-400">Target healthy norm: &lt;230 ms</div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#1a1f26] border border-[#2d3748] space-y-1">
                <div className="text-[11px] sm:text-xs font-mono text-slate-400 font-bold">SYMPTOM SEVERITY</div>
                <div className="text-xl sm:text-2xl font-bold text-[#e2e8f0] font-mono">
                  {currentMilestone.symptomScore} <span className="text-sm font-normal text-slate-400">/ 10</span>
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-400">Self-reported standardized scale</div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#1a1f26] border border-[#2d3748] space-y-1">
                <div className="text-[11px] sm:text-xs font-mono text-slate-400 font-bold">CLEARANCE GUIDANCE</div>
                <div className="text-xs font-semibold text-[#e2e8f0] line-clamp-2 pt-0.5">
                  {currentMilestone.activity}
                </div>
              </div>
            </div>

            {/* Clinical Summary Note */}
            <div className="p-3.5 rounded-xl bg-[#1a1f26] border-l-2 border-[#ecc94b] border-y border-r border-slate-600 text-xs text-[#a0aec0] leading-relaxed space-y-1">
              <strong className="text-[#e2e8f0] block font-mono uppercase text-[11px] tracking-wider">
                Clinical Diagnostic Note
              </strong>
              <div>{currentMilestone.summary}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 5: Clinical Validity & Anti-Tamper Guardrails
      ───────────────────────────────────────────────────────────── */}
      <section className="py-10 md:py-14 bg-[#1a1f26] border-b border-[#2d3748]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <div className="text-xs font-mono text-[#ecc94b] uppercase tracking-wider font-bold">
              Biometric Fraud Prevention
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#e2e8f0] leading-tight">
              Clinical authenticity at home.
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[#a0aec0]">
              How Oculupi ensures patient test integrity and accurate saccadic latency data without requiring expensive hospital equipment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {/* Guardrail 1 */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-2 shadow-xs">
              <div className="text-2xl sm:text-3xl font-mono font-extrabold text-[#ecc94b] tracking-tight">
                01
              </div>
              <div className="text-sm sm:text-base font-bold text-[#e2e8f0]">
                Head-Pose Stability Lock
              </div>
              <p className="text-xs leading-relaxed text-[#a0aec0]">
                3D FaceMesh geometry verifies rigid head posture. If the neck rotates instead of the ocular muscles, the trial is automatically rejected.
              </p>
            </div>

            {/* Guardrail 2 */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-2 shadow-xs">
              <div className="text-2xl sm:text-3xl font-mono font-extrabold text-[#ecc94b] tracking-tight">
                02
              </div>
              <div className="text-sm sm:text-base font-bold text-[#e2e8f0]">
                30° Visual Arc Field
              </div>
              <p className="text-xs leading-relaxed text-[#a0aec0]">
                Canthus distance calibration enforces strict clinical UPMC VOMS stimulus angles across standard laptop displays.
              </p>
            </div>

            {/* Guardrail 3 */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-2 shadow-xs">
              <div className="text-2xl sm:text-3xl font-mono font-extrabold text-[#ecc94b] tracking-tight">
                03
              </div>
              <div className="text-sm sm:text-base font-bold text-[#e2e8f0]">
                60 FPS WASM Telemetry
              </div>
              <p className="text-xs leading-relaxed text-[#a0aec0]">
                Client-side WebAssembly captures millisecond coordinates with high-resolution performance timers, guaranteeing zero dropped frames.
              </p>
            </div>

            {/* Guardrail 4 */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#2d3748] border border-slate-600 space-y-2 shadow-xs">
              <div className="text-2xl sm:text-3xl font-mono font-extrabold text-[#ecc94b] tracking-tight">
                04
              </div>
              <div className="text-sm sm:text-base font-bold text-[#e2e8f0]">
                Gemini 2.0 Anomaly Sentinel
              </div>
              <p className="text-xs leading-relaxed text-[#a0aec0]">
                Multi-agent validation audits each session for physiological plausibility before generating the clinical recovery passport.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 6: Clinical Guidelines & FAQ (Interactive 2-Column Accordion)
      ───────────────────────────────────────────────────────────── */}
      <section className="py-10 md:py-14 bg-[#14181f] border-b border-[#2d3748]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-7">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <div className="text-xs font-mono text-[#ecc94b] uppercase tracking-wider font-bold">
              Clinical & Privacy Guidelines
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#e2e8f0] leading-tight">
              Questions, answered plainly.
            </h2>
            <p className="text-sm leading-relaxed text-[#a0aec0]">
              Everything you need to know about our photophobia-safe protocol, WebAssembly edge privacy, and clinical validity.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
            {[
              {
                q: "Why is the app in permanent dark mode?",
                a: "Concussion and brain-injury patients suffer from acute photophobia (light sensitivity). Deep Slate (#1A1F26) prevents screen glare from triggering headaches or nausea, ensuring symptoms are only provoked by actual ocular movement.",
              },
              {
                q: "Is my video saved or recorded?",
                a: "No. Never. Eye-tracking runs entirely inside your browser's WebAssembly memory. Zero video frames or facial images are ever recorded, stored, or transmitted.",
              },
              {
                q: "What hardware is required?",
                a: "Any laptop or desktop computer with a standard webcam and a modern browser (Chrome, Safari, Firefox, Edge). No headsets, chin rests, or specialized infrared cameras needed.",
              },
              {
                q: "Can I share results with my doctor or specialist?",
                a: "Yes. Export an official physician-ready clinical summary with full trajectory metrics, symptom delta charts, and a cryptographic integrity checksum with one click.",
              },
              {
                q: "How does Oculupi prevent falsified or inaccurate tests?",
                a: "Our 3D FaceMesh pipeline enforces rigid head-pose lock (±2°). If a patient moves their neck or glances away instead of engaging ocular motor muscles, the trial is automatically flagged and rejected.",
              },
              {
                q: "What is baseline testing and why does it matter?",
                a: "A 60-second baseline test recorded while healthy establishes your personal normal ocular latency (typically 180–230 ms). If an injury occurs later, clinicians compare your recovery against your own baseline rather than population estimates.",
              },
              {
                q: "Is Oculupi a diagnostic tool or a recovery tracking platform?",
                a: "Oculupi is designed for longitudinal recovery monitoring and return-to-learn/work clearance tracking in collaboration with healthcare providers. It complements, but does not replace, in-person acute medical evaluation.",
              },
              {
                q: "How does webcam tracking achieve millisecond precision?",
                a: "Using client-side WebAssembly and high-resolution hardware timers (performance.now()), Oculupi samples ocular pupil-to-canthus displacement at 60 frames per second, synchronizing stimulus jump triggers with sub-millisecond precision.",
              },
            ].map((f, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={f.q}
                  className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                    isOpen
                      ? "bg-[#2d3748] border-[#ecc94b]/60 shadow-md"
                      : "bg-[#2d3748]/70 border-slate-600/80 hover:border-slate-500 hover:bg-[#2d3748]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-4.5 flex items-center justify-between gap-3.5 text-left transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-bold tracking-tight text-[#e2e8f0]">
                      {f.q}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 font-mono text-sm font-extrabold transition-transform duration-200 ${
                        isOpen
                          ? "bg-[#ecc94b] text-[#1a1f26] rotate-45"
                          : "bg-[#1a1f26] text-[#a0aec0] border border-slate-600"
                      }`}
                    >
                      +
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 sm:px-4.5 sm:pb-4.5 pt-0 text-xs text-[#a0aec0] leading-relaxed border-t border-slate-600/40 mt-0.5">
                      <div className="pt-2.5">{f.a}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 7: Closing Call-to-Action
      ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#1a1f26] text-white py-10 md:py-14 border-t border-[#2d3748]">
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#e2e8f0] leading-tight">
            Track recovery with objective data.
          </h2>

          <p className="text-sm leading-relaxed text-[#a0aec0] max-w-md mx-auto">
            A 60-second baseline today makes tomorrow&apos;s decisions <br className="hidden sm:inline" />
            clearer for you, your family, and your doctor.
          </p>

          <div className="pt-2 flex items-center justify-center">
            <Link
              href="/sign-up"
              className="group inline-flex items-center gap-3.5 pl-6 pr-2 py-2 rounded-full bg-[#ecc94b] hover:bg-[#e2bd3b] text-[#1a1f26] font-bold text-sm tracking-tight transition-all active:scale-[0.98] shadow-sm font-sans"
            >
              <span className="font-sans font-bold text-[15px] text-[#1a1f26]">Start test</span>
              <span className="w-7 h-7 rounded-full bg-[#1c232d] text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
