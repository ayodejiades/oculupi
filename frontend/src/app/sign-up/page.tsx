"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Check } from "lucide-react";
import { MedicalLogo } from "@/components/MedicalLogo";

interface ContextOption {
  id: string;
  label: string;
  desc: string;
}

const CONTEXT_OPTIONS: ContextOption[] = [
  {
    id: "workplace",
    label: "Everyday Life & Workplace",
    desc: "Desk work, screen fatigue & daily recovery",
  },
  {
    id: "academic",
    label: "Academic & Student",
    desc: "Classroom focus, reading & return-to-learn",
  },
  {
    id: "athletics",
    label: "Competitive Athletics & Sports",
    desc: "Return-to-play protocol & agility tracking",
  },
  {
    id: "rehab",
    label: "Clinical & Physical Therapy",
    desc: "Post-accident rehabilitation & check-ins",
  },
  {
    id: "military",
    label: "Military & First Responders",
    desc: "Tactical readiness & occupational health",
  },
  {
    id: "wellness",
    label: "General Brain Wellness",
    desc: "Routine neuro-ocular baseline tracking",
  },
];

export default function SignUpPage() {
  const router = useRouter();
  const [selectedContext, setSelectedContext] = useState<ContextOption>(CONTEXT_OPTIONS[0]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedToPrivacy, setAgreedToPrivacy] = useState(false);
  const [submitState, setSubmitState] = useState<"idle" | "submitting">("idle");

  // Close dropdown on outside click or escape key
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState === "submitting") return;
    setSubmitState("submitting");
    router.push("/test/prep");
  };

  return (
    <div className="flex-1 flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6 lg:px-8 bg-[#1a1f26] text-[#e2e8f0]">
      <div className="max-w-md w-full space-y-5 sm:space-y-6">
        {/* Medical Header */}
        <div className="text-center space-y-2.5 sm:space-y-3">
          <div className="flex justify-center pb-1">
            <Link href="/" className="hover:opacity-90 transition-opacity">
              <MedicalLogo size="lg" />
            </Link>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#e2e8f0]">
            Create Profile
          </h2>
        </div>

        {/* Profile Creation Card */}
        <form
          onSubmit={handleSignUp}
          className="bg-[#2d3748] border border-slate-700/80 rounded-2xl p-5 sm:p-8 space-y-5 shadow-2xl shadow-black/40"
        >
          <div className="space-y-4">

            {/* Custom Interactive Recovery Context Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <label className="text-[11px] font-mono text-[#a0aec0] font-semibold block mb-1.5 uppercase tracking-wider">
                Recovery Context
              </label>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((v) => !v)}
                className={`w-full bg-[#1a1f26] border rounded-xl py-3 sm:py-2.5 px-3.5 text-xs text-[#e2e8f0] text-left transition-all flex items-center justify-between cursor-pointer ${
                  isDropdownOpen
                    ? "border-[#ecc94b] ring-1 ring-[#ecc94b]/30 shadow-md"
                    : "border-slate-700/80 hover:border-slate-600"
                }`}
              >
                <span className="truncate font-sans font-medium text-xs sm:text-sm text-[#e2e8f0]">
                  {selectedContext.label}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ml-2 ${
                    isDropdownOpen ? "rotate-180 text-[#ecc94b]" : ""
                  }`}
                />
              </button>

              {/* Floating Menu Popover */}
              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-1.5 z-40 bg-[#1a1f26] border border-slate-600 rounded-xl p-1.5 shadow-2xl shadow-black/80 space-y-1 max-h-56 overflow-y-auto">
                  {CONTEXT_OPTIONS.map((opt) => {
                    const isSelected = selectedContext.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedContext(opt);
                          setIsDropdownOpen(false);
                        }}
                        className={`w-full p-2.5 rounded-lg flex items-center justify-between text-left transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#2d3748] border border-slate-600 text-[#ecc94b]"
                            : "hover:bg-[#2d3748]/60 text-[#e2e8f0]"
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-medium font-sans truncate text-[#e2e8f0]">
                            {opt.label}
                          </div>
                          <div className="text-[10px] text-[#a0aec0] truncate font-sans">
                            {opt.desc}
                          </div>
                        </div>

                        {isSelected && (
                          <Check className="w-4 h-4 text-[#ecc94b] shrink-0 ml-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label className="text-[11px] font-mono text-[#a0aec0] font-semibold block mb-1.5 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@example.com"
                className="w-full bg-[#1a1f26] border border-slate-700/80 hover:border-slate-600 rounded-xl py-3 sm:py-2.5 px-3.5 text-sm sm:text-xs text-[#e2e8f0] placeholder:text-slate-500 focus:outline-none focus:border-[#ecc94b] focus:ring-1 focus:ring-[#ecc94b]/30 transition-all font-mono"
              />
            </div>

            {/* Password */}
            <div>
              <label className="text-[11px] font-mono text-[#a0aec0] font-semibold block mb-1.5 uppercase tracking-wider">
                Create Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#1a1f26] border border-slate-700/80 hover:border-slate-600 rounded-xl py-3 sm:py-2.5 px-3.5 text-sm sm:text-xs text-[#e2e8f0] placeholder:text-slate-500 focus:outline-none focus:border-[#ecc94b] focus:ring-1 focus:ring-[#ecc94b]/30 transition-all font-mono"
              />
            </div>
          </div>

          {/* Privacy Attestation Card */}
          <div
            onClick={() => setAgreedToPrivacy(!agreedToPrivacy)}
            className={`p-3.5 bg-[#1a1f26] border rounded-xl flex items-start gap-3 cursor-pointer transition-colors select-none ${
              agreedToPrivacy ? "border-[#48bb78]/50" : "border-slate-700/80 hover:border-slate-600"
            }`}
          >
            <div className="mt-0.5 shrink-0">
              <input
                type="checkbox"
                id="privacy"
                checked={agreedToPrivacy}
                onChange={(e) => setAgreedToPrivacy(e.target.checked)}
                className="w-4 h-4 rounded accent-[#ecc94b] cursor-pointer"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            <label htmlFor="privacy" className="text-[11px] text-[#a0aec0] leading-relaxed cursor-pointer font-sans">
              I acknowledge that Oculupi computes ocular tracking locally in browser WebAssembly. 0 bytes of video leave this device.
            </label>
          </div>

          {/* Signature Canary Yellow Button */}
          <button
            type="submit"
            disabled={submitState === "submitting" || !agreedToPrivacy}
            className="w-full py-3.5 sm:py-3 px-5 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-[#ecc94b]/10 disabled:opacity-50 font-mono cursor-pointer group"
          >
            <span>{submitState === "submitting" ? "Preparing Calibration Rig..." : "Launch 60-Second Assessment"}</span>
            <div className="w-5 h-5 rounded-full bg-[#1a1f26] flex items-center justify-center text-[#ecc94b] group-hover:translate-x-0.5 transition-transform">
              <ArrowRight className="w-3 h-3" />
            </div>
          </button>

          {/* Sign In Link */}
          <div className="text-center text-xs text-[#a0aec0] pt-1">
            Already have an account?{" "}
            <Link href="/sign-in" className="text-[#ecc94b] font-bold hover:underline">
              Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
