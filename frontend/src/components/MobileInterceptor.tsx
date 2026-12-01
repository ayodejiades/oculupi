"use client";

import React, { useState, useEffect } from "react";
import { Monitor, Mail, CheckCircle2, ShieldAlert } from "lucide-react";

interface MobileInterceptorProps {
  children: React.ReactNode;
}

type ViewportGateState =
  | { status: "checking" }
  | { status: "desktop" }
  | { status: "blocked"; handoff: "idle" | "sent" };

export function MobileInterceptor({ children }: MobileInterceptorProps) {
  const [gateState, setGateState] = useState<ViewportGateState>({ status: "checking" });
  const [emailInput, setEmailInput] = useState("");

  useEffect(() => {
    const checkMobile = () => {
      const isNarrow = window.innerWidth < 768;
      // Keep in sync with middleware.ts regex (includes Mobile token)
      const isMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
        navigator.userAgent
      );
      setGateState((prev) => {
        if (isNarrow || isMobileUA) {
          return prev.status === "blocked" ? prev : { status: "blocked", handoff: "idle" };
        }
        return { status: "desktop" };
      });
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const handleSendLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput) return;

    // Open standard mailto link
    const subject = encodeURIComponent("Oculupi Clinical VOMS Link - Open on Desktop");
    const body = encodeURIComponent(
      `Open your clinical concussion VOMS eye-tracking test on your desktop or laptop:\n\n${window.location.href}\n\nClinical grade saccadic measurement requires desktop camera resolution and WebAssembly delegation.`
    );
    window.location.href = `mailto:${emailInput}?subject=${subject}&body=${body}`;
    setGateState((prev) =>
      prev.status === "blocked" ? { status: "blocked", handoff: "sent" } : prev
    );
  };

  // SSR initial state: Render nothing to prevent flicker
  if (gateState.status === "checking") {
    return <div className="min-h-screen bg-slate-950" />;
  }

  if (gateState.status === "blocked") {
    return (
      <div className="min-h-screen bg-[#1a1f26] flex flex-col items-center justify-center p-4 sm:p-6 text-center text-[#e2e8f0]">
        <div className="max-w-md w-full bg-[#2d3748] border border-slate-600 rounded-2xl p-5 sm:p-8 shadow-2xl space-y-5 sm:space-y-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center mx-auto text-[#ecc94b]">
            <Monitor className="w-6 h-6 sm:w-8 sm:h-8" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] sm:text-xs font-mono bg-amber-500/10 text-[#ecc94b] border border-amber-500/20">
              <ShieldAlert className="w-3.5 h-3.5" />
              DESKTOP HARDWARE REQUIRED
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#e2e8f0]">
              Desktop Hardware Required
            </h2>
            <p className="text-xs sm:text-sm text-[#a0aec0] leading-relaxed">
              For clinical accuracy, the VOMS saccadic test requires a desktop or laptop camera. Mobile screens do not provide the angular visual field required for calibrated saccadic tracking.
            </p>
          </div>

          <div className="p-3.5 sm:p-4 bg-[#1a1f26] border border-slate-600 rounded-xl space-y-2 text-left text-xs font-mono text-[#a0aec0]">
            <div className="flex items-center justify-between text-[#e2e8f0]">
              <span>Required Resolution:</span>
              <span className="text-[#48bb78]">1080p / 720p 60fps</span>
            </div>
            <div className="flex items-center justify-between text-[#e2e8f0]">
              <span>Angular Span:</span>
              <span className="text-[#48bb78]">Horizontal ≥ 30°</span>
            </div>
            <div className="flex items-center justify-between text-[#e2e8f0]">
              <span>WASM GPU Delegation:</span>
              <span className="text-[#48bb78]">Desktop WebGL2</span>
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
                placeholder="name@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full sm:flex-1 bg-[#1a1f26] border border-slate-600 rounded-xl px-3.5 py-2.5 text-sm sm:text-xs text-[#e2e8f0] focus:outline-none focus:border-[#ecc94b]"
              />
              <button
                type="submit"
                className="w-full sm:w-auto justify-center bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] px-4 py-2.5 rounded-xl font-bold text-xs font-mono transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Mail className="w-4 h-4" />
                Send
              </button>
            </div>
          </form>

          {gateState.handoff === "sent" && (
            <div className="flex items-center justify-center gap-2 text-xs text-[#48bb78] font-mono">
              <CheckCircle2 className="w-4 h-4" />
              Opening email client with direct test link!
            </div>
          )}

          <div className="pt-2 border-t border-slate-600/80">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-white transition-colors"
            >
              &larr; Return to Oculupi Home
            </a>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
