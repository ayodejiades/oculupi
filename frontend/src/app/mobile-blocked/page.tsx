"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Monitor, Mail, CheckCircle2, ShieldAlert, ArrowLeft } from "lucide-react";

export default function MobileBlockedPage() {
  const [emailInput, setEmailInput] = useState("");
  const [handoff, setHandoff] = useState<"idle" | "sent">("idle");

  const handleSendLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput) return;
    const subject = encodeURIComponent("Oculupi Clinical VOMS Link - Open on Desktop");
    const body = encodeURIComponent(
      `Open your clinical concussion VOMS eye-tracking test on your desktop or laptop:\n\n${typeof window !== "undefined" ? window.location.origin + "/test" : "https://oculupi.health/test"}\n\nClinical grade saccadic measurement requires desktop camera resolution and WebAssembly delegation.`
    );
    window.location.href = `mailto:${emailInput}?subject=${subject}&body=${body}`;
    setHandoff("sent");
  };

  return (
    <div className="min-h-screen bg-[#1a1f26] flex flex-col items-center justify-center p-4 sm:p-6 text-center text-[#e2e8f0] font-sans">
      <div className="max-w-md w-full bg-[#2d3748] border border-slate-600 rounded-2xl p-5 sm:p-8 shadow-2xl shadow-black/40 space-y-5 sm:space-y-6">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-center mx-auto text-rose-400 shadow-sm">
          <Monitor className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-mono bg-rose-950/60 text-rose-300 border border-rose-800 font-semibold">
            <ShieldAlert className="w-3.5 h-3.5" />
            HTTP EDGE INTERCEPT • DESKTOP REQUIRED
          </div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#e2e8f0]">
            Desktop Hardware Required
          </h1>
          <p className="text-xs text-[#a0aec0] leading-relaxed">
            Clinical VOMS saccadic testing requires a minimum 30° horizontal visual field arc and desktop GPU WebAssembly acceleration. Mobile phone viewports do not meet clinical screening tolerances.
          </p>
        </div>

        <div className="p-3.5 sm:p-4 bg-[#1a1f26] border border-slate-600 rounded-xl space-y-2 text-left text-xs font-mono text-[#a0aec0]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Camera Resolution:</span>
            <span className="text-[#e2e8f0] font-bold">720p / 1080p 60fps</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Angular Span:</span>
            <span className="text-[#ecc94b] font-bold">&ge; 30° Arc</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Compute Delegate:</span>
            <span className="text-[#48bb78] font-bold">Desktop WebAssembly</span>
          </div>
        </div>

        <form onSubmit={handleSendLink} className="space-y-3">
          <label className="block text-xs font-medium text-[#a0aec0] text-left">
            Send test link to your email to open on desktop:
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              placeholder="you@email.com"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="w-full sm:flex-1 px-3.5 py-2.5 rounded-xl bg-[#1a1f26] border border-slate-600 text-sm sm:text-xs text-[#e2e8f0] placeholder:text-slate-500 focus:outline-none focus:border-[#ecc94b]"
            />
            <button
              type="submit"
              className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-xs transition-colors flex items-center gap-1.5 shrink-0 font-mono cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              Send Link
            </button>
          </div>
          {handoff === "sent" && (
            <p className="text-[11px] font-mono text-[#48bb78] flex items-center gap-1 justify-center">
              <CheckCircle2 className="w-3 h-3" /> Mail client launched with desktop link!
            </p>
          )}
        </form>

        <div className="pt-2 border-t border-slate-600/80">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Oculupi Home
          </Link>
        </div>
      </div>
    </div>
  );
}
