"use client";

import React from "react";
import { AlertTriangle, ShieldAlert, HeartPulse } from "lucide-react";

interface ClinicalDisclaimerProps {
  severityAlert?: boolean;
  className?: string;
}

export function ClinicalDisclaimer({ severityAlert = false, className = "" }: ClinicalDisclaimerProps) {
  if (severityAlert) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className={`p-4 bg-rose-950/80 border-2 border-rose-600/90 rounded-2xl text-xs font-mono text-rose-200 space-y-2 shadow-xl shadow-rose-950/30 ${className}`}
      >
        <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 animate-pulse" />
          <span>EMERGENCY CLINICAL RED-FLAG NOTICE</span>
        </div>
        <p className="leading-relaxed">
          Acute or severe symptom provocation (Headache &ge; 7/10 or sudden cognitive deterioration) requires immediate in-person medical evaluation to rule out intracranial pathology.
        </p>
        <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] font-bold text-white">
          <span>&bull; Call 911 / 999 or proceed to the nearest emergency department immediately.</span>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Clinical disclaimer and boundaries"
      className={`p-3.5 bg-[#1a1f26]/80 border border-slate-700/80 rounded-xl text-[11px] font-mono text-slate-400 leading-relaxed ${className}`}
    >
      <div className="flex items-start gap-2">
        <HeartPulse className="w-4 h-4 text-[#ecc94b] shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-300 block mb-0.5">RESEARCH &amp; SELF-MONITORING NOTICE</strong>
          Oculupi is an assistive self-monitoring tool and recovery passport. It is not a medical device, has not been approved for diagnostic clearance, and cannot diagnose or rule out concussion. If you suspect a concussion or your symptoms worsen, seek in-person medical care from a licensed healthcare provider.
        </div>
      </div>
    </div>
  );
}
