"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Info, SunMedium } from "lucide-react";
import { ClinicalDisclaimer } from "@/components/ClinicalDisclaimer";

export default function VomsPrepPage() {
  const router = useRouter();

  // Symptom baseline scores (0-10 standard VOMS baseline)
  const [headache, setHeadache] = useState(0);
  const [dizziness, setDizziness] = useState(0);
  const [nausea, setNausea] = useState(0);
  const [foggy, setFoggy] = useState(0);

  // Environmental checks
  const [seatedProperly, setSeatedProperly] = useState(false);
  const [adequateLighting, setAdequateLighting] = useState(false);
  const [glassesReady, setGlassesReady] = useState(false);

  // Photophobia display comfort slider (50% - 100%)
  const [displayBrightness, setDisplayBrightness] = useState(100);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.setProperty("--photophobia-brightness", `${displayBrightness}%`);
    }
  }, [displayBrightness]);

  const totalBaselineScore = headache + dizziness + nausea + foggy;

  const handleStartTest = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "oculupi_baseline_symptoms",
        JSON.stringify({ headache, dizziness, nausea, fogginess: foggy, totalBaselineScore, ts: new Date().toISOString() })
      );
    }
    router.push("/test");
  };

  return (
    <div className="flex-1 bg-[#1a1f26] text-[#e2e8f0] py-6 sm:py-10 px-4 sm:px-6 lg:px-8" style={{ filter: `brightness(${displayBrightness}%)` }}>
      <div className="max-w-5xl lg:max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Header Breadcrumb */}
        <div className="border-b border-[#2d3748] pb-4 sm:pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#a0aec0]">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#ecc94b] font-semibold">Pre-Test Calibration</span>
            </div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#e2e8f0] tracking-tight">
              Pre-Screening Baseline &amp; Positioning
            </h1>
          </div>
        </div>

        {/* Emergency Alert if acute baseline headache */}
        {headache >= 7 && <ClinicalDisclaimer severityAlert={true} />}

        {/* 2-Column Clinical Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Column: Environmental & Positioning Checklist (7 cols) */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            {/* Checklist */}
            <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-4 sm:p-7 space-y-4 sm:space-y-5 shadow-lg shadow-black/20">
              <div className="flex items-center justify-between border-b border-slate-600 pb-3">
                <span className="text-xs sm:text-sm font-mono font-bold text-[#e2e8f0] uppercase tracking-wider">
                  1. Clinical Positioning Checklist
                </span>
                <span className="text-xs font-mono font-bold text-[#ecc94b] bg-[#1a1f26] px-2.5 py-1 rounded-md border border-slate-600">
                  Required
                </span>
              </div>

              <div className="space-y-3.5">
                <label className="flex items-start gap-3.5 p-4 rounded-xl bg-[#1a1f26] border border-slate-600/90 hover:border-slate-500 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={seatedProperly}
                    onChange={(e) => setSeatedProperly(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded accent-[#ecc94b] cursor-pointer shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="font-bold text-sm sm:text-base text-[#e2e8f0]">
                      Distance: 50–70 cm from screen
                    </div>
                    <div className="text-[#a0aec0] text-xs sm:text-sm leading-relaxed">
                      Position your head centered at eye level with the monitor. Keep neck stable and relaxed.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3.5 p-4 rounded-xl bg-[#1a1f26] border border-slate-600/90 hover:border-slate-500 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={adequateLighting}
                    onChange={(e) => setAdequateLighting(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded accent-[#ecc94b] cursor-pointer shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="font-bold text-sm sm:text-base text-[#e2e8f0]">
                      Even Front Lighting
                    </div>
                    <div className="text-[#a0aec0] text-xs sm:text-sm leading-relaxed">
                      Avoid strong backlights or glare behind your head. Face should be clearly illuminated.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3.5 p-4 rounded-xl bg-[#1a1f26] border border-slate-600/90 hover:border-slate-500 cursor-pointer transition-all">
                  <input
                    type="checkbox"
                    checked={glassesReady}
                    onChange={(e) => setGlassesReady(e.target.checked)}
                    className="mt-1 w-5 h-5 rounded accent-[#ecc94b] cursor-pointer shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="font-bold text-sm sm:text-base text-[#e2e8f0]">
                      Corrective Lenses
                    </div>
                    <div className="text-[#a0aec0] text-xs sm:text-sm leading-relaxed">
                      Wear your normal prescription glasses or contact lenses for the visual tracking stimulus.
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Test Guidance */}
            <div className="p-5 sm:p-6 bg-[#2d3748] border border-slate-600 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2 text-[#ecc94b] font-bold font-mono text-xs sm:text-sm uppercase tracking-wider">
                <Info className="w-4 h-4 shrink-0" />
                <span>How The Test Works</span>
              </div>
              <p className="text-[#a0aec0] leading-relaxed text-xs sm:text-sm space-y-1">
                1. Face alignment oval verifies camera framing for 2 seconds.
                <br />
                2. A <strong>Canary Yellow target (#ECC94B)</strong> will jump horizontally across the dark screen 8 times.
                <br />
                3. Follow the jumping target with your eyes as quickly and accurately as possible without moving your head.
              </p>
            </div>

            {/* Photophobia Screen Comfort Slider */}
            <div className="p-5 sm:p-6 bg-[#2d3748] border border-slate-600 rounded-2xl space-y-3">
              <div className="flex items-center justify-between font-mono text-xs sm:text-sm">
                <span className="text-[#e2e8f0] font-semibold flex items-center gap-2">
                  <SunMedium className="w-4 h-4 text-[#ecc94b]" />
                  Photophobia Display Comfort
                </span>
                <span className="text-[#ecc94b] font-bold">{displayBrightness}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="100"
                value={displayBrightness}
                onChange={(e) => setDisplayBrightness(Number(e.target.value))}
                className="w-full h-2 bg-[#1a1f26] rounded-lg appearance-none cursor-pointer accent-[#ecc94b]"
                aria-label="Display brightness adjustment for light sensitivity"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400">
                <span>50% (Ultra-Dim)</span>
                <span>75% (Comfort)</span>
                <span>100% (Standard Dark)</span>
              </div>
            </div>
          </div>

          {/* Right Column: Standard VOMS Pre-Test Symptom Baseline (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-4 sm:p-7 space-y-5 sm:space-y-6 shadow-lg shadow-black/20">
              <div className="flex items-center justify-between border-b border-slate-600 pb-3">
                <span className="text-xs sm:text-sm font-mono font-bold text-[#e2e8f0] uppercase tracking-wider">
                  2. Pre-Test Symptom Baseline
                </span>
                <span className="text-xs sm:text-sm font-mono text-[#a0aec0] bg-[#1a1f26] px-2.5 py-1 rounded-md border border-slate-600">
                  Total: <strong className="text-[#ecc94b] text-sm">{totalBaselineScore}</strong>/40
                </span>
              </div>

              <div className="space-y-4 sm:space-y-5">
                {/* Headache */}
                <div className="space-y-2 bg-[#1a1f26] p-3.5 rounded-xl border border-slate-700/80">
                  <div className="flex justify-between items-center font-mono text-xs sm:text-sm">
                    <span className="text-[#e2e8f0] font-semibold">Headache Severity</span>
                    <span className="text-[#ecc94b] font-bold text-sm sm:text-base">{headache} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={headache}
                    onChange={(e) => setHeadache(Number(e.target.value))}
                    className="w-full h-3 sm:h-2 bg-[#2d3748] rounded-lg appearance-none cursor-pointer accent-[#ecc94b]"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>0 (None)</span>
                    <span>5 (Moderate)</span>
                    <span>10 (Severe)</span>
                  </div>
                </div>

                {/* Dizziness */}
                <div className="space-y-2 bg-[#1a1f26] p-3.5 rounded-xl border border-slate-700/80">
                  <div className="flex justify-between items-center font-mono text-xs sm:text-sm">
                    <span className="text-[#e2e8f0] font-semibold">Dizziness</span>
                    <span className="text-[#ecc94b] font-bold text-sm sm:text-base">{dizziness} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={dizziness}
                    onChange={(e) => setDizziness(Number(e.target.value))}
                    className="w-full h-3 sm:h-2 bg-[#2d3748] rounded-lg appearance-none cursor-pointer accent-[#ecc94b]"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>0 (None)</span>
                    <span>5 (Moderate)</span>
                    <span>10 (Severe)</span>
                  </div>
                </div>

                {/* Nausea */}
                <div className="space-y-2 bg-[#1a1f26] p-3.5 rounded-xl border border-slate-700/80">
                  <div className="flex justify-between items-center font-mono text-xs sm:text-sm">
                    <span className="text-[#e2e8f0] font-semibold">Nausea</span>
                    <span className="text-[#ecc94b] font-bold text-sm sm:text-base">{nausea} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={nausea}
                    onChange={(e) => setNausea(Number(e.target.value))}
                    className="w-full h-3 sm:h-2 bg-[#2d3748] rounded-lg appearance-none cursor-pointer accent-[#ecc94b]"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>0 (None)</span>
                    <span>5 (Moderate)</span>
                    <span>10 (Severe)</span>
                  </div>
                </div>

                {/* Brain Fog */}
                <div className="space-y-2 bg-[#1a1f26] p-3.5 rounded-xl border border-slate-700/80">
                  <div className="flex justify-between items-center font-mono text-xs sm:text-sm">
                    <span className="text-[#e2e8f0] font-semibold">Fogginess / Fatigue</span>
                    <span className="text-[#ecc94b] font-bold text-sm sm:text-base">{foggy} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={foggy}
                    onChange={(e) => setFoggy(Number(e.target.value))}
                    className="w-full h-3 sm:h-2 bg-[#2d3748] rounded-lg appearance-none cursor-pointer accent-[#ecc94b]"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-500">
                    <span>0 (None)</span>
                    <span>5 (Moderate)</span>
                    <span>10 (Severe)</span>
                  </div>
                </div>
              </div>

              {/* Start Test Action Button */}
              <button
                onClick={handleStartTest}
                disabled={!seatedProperly || !adequateLighting}
                className="w-full py-4 sm:py-3.5 px-4 sm:px-5 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-[#ecc94b]/10 disabled:opacity-50 font-mono cursor-pointer group"
              >
                <span>Proceed to Camera Calibration</span>
                <div className="w-5 h-5 rounded-full bg-[#1a1f26] flex items-center justify-center text-[#ecc94b] group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="w-3 h-3" />
                </div>
              </button>

              <div className="text-center text-xs font-mono text-[#a0aec0]">
                Baseline {totalBaselineScore}/40 saved locally • Zero Biometric Video Storage • Client-Side WASM
              </div>
            </div>
          </div>
        </div>

        <ClinicalDisclaimer />
      </div>
    </div>
  );
}
