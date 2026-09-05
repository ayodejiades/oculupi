"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, X, ArrowRight, ShieldCheck, Activity } from "lucide-react";
import { MedicalLogo } from "@/components/MedicalLogo";

export function ConditionalChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isIsolatedRoute = pathname?.startsWith("/test") || pathname?.startsWith("/mobile-blocked");

  if (isIsolatedRoute) {
    // Complete chrome isolation for VOMS neurological test — no header/footer
    return <main className="flex-1 flex flex-col">{children}</main>;
  }

  const navLinks = [
    { label: "Recovery Passport", href: "/patient/results" },
    { label: "Physician Report", href: "/patient/export" },
    { label: "Pre-Screening", href: "/test/prep" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#1a1f26]/95 backdrop-blur-md border-b border-[#2d3748]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="hover:opacity-90 transition-opacity shrink-0">
            <MedicalLogo size="md" />
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-mono text-[#a0aec0]">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`transition-colors hover:text-[#ecc94b] ${
                    isActive ? "text-[#ecc94b] font-bold" : "text-[#a0aec0]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop & Mobile Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/sign-in"
              className="hidden sm:inline-flex text-xs font-mono text-[#a0aec0] hover:text-[#e2e8f0] px-3 py-1.5 transition-colors"
            >
              Sign in
            </Link>

            <Link
              href="/sign-up"
              className="group inline-flex items-center gap-2 sm:gap-3 pl-3.5 sm:pl-5 pr-1.5 sm:pr-2 py-1.5 rounded-full bg-[#ecc94b] hover:bg-[#e2bd3b] text-[#1a1f26] font-bold text-xs sm:text-sm tracking-tight transition-all active:scale-[0.98] shadow-sm font-sans shrink-0"
            >
              <span className="font-sans font-bold text-xs sm:text-[14px] text-[#1a1f26]">Start test</span>
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#1c232d] text-white flex items-center justify-center text-xs group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </Link>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open navigation menu"}
              className="md:hidden p-2 rounded-xl bg-[#2d3748] border border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#2d3748] bg-[#14181f]/98 backdrop-blur-xl px-4 py-4 space-y-3 font-mono animate-in slide-in-from-top duration-200">
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 py-1">
                Navigation
              </div>
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[#2d3748] text-[#ecc94b] font-bold"
                        : "text-[#e2e8f0] hover:bg-[#2d3748]/60"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-700/80 flex flex-col gap-2">
              <Link
                href="/sign-in"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-xs text-[#a0aec0] hover:text-white"
              >
                Sign in to profile &rarr;
              </Link>
              <div className="px-3 py-2 rounded-xl bg-[#1a1f26] border border-slate-700 text-[11px] text-[#48bb78] flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Zero video transmitted • Client-side WASM</span>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="bg-[#14181f] text-[#a0aec0] border-t border-[#2d3748] py-8 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
            {/* Column 1: Brand & Overview */}
            <div className="space-y-3 sm:col-span-2 lg:col-span-1">
              <MedicalLogo size="sm" />
              <p className="text-[#a0aec0] text-xs leading-relaxed">
                Objective vestibular-ocular motor screening powered by client-side WebAssembly eye tracking. Photophobia-safe dark mode standard.
              </p>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#1a1f26] border border-slate-700 text-[10px] font-mono text-[#48bb78]">
                <Activity className="w-3 h-3" /> Edge Inference Enclave
              </div>
            </div>

            {/* Column 2: Patient Journeys */}
            <div className="space-y-2.5 font-mono">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#e2e8f0]">
                Patient Journeys
              </div>
              <ul className="space-y-1.5 text-xs text-[#a0aec0]">
                <li>
                  <Link href="/test/prep" className="hover:text-[#ecc94b] transition-colors">
                    Pre-Test Baseline
                  </Link>
                </li>
                <li>
                  <Link href="/test" className="hover:text-[#ecc94b] transition-colors">
                    VOMS 60s Screening
                  </Link>
                </li>
                <li>
                  <Link href="/patient/results" className="hover:text-[#ecc94b] transition-colors">
                    Recovery Passport
                  </Link>
                </li>
                <li>
                  <Link href="/patient/export" className="hover:text-[#ecc94b] transition-colors">
                    Doctor Export PDF
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Clinical Protocol */}
            <div className="space-y-2.5 font-mono">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#e2e8f0]">
                Clinical Protocol
              </div>
              <ul className="space-y-1.5 text-xs text-[#a0aec0]">
                <li>UPMC VOMS (Mucha et al., 2014)</li>
                <li>Concussion Alliance Protocol</li>
                <li>30° Visual Field Calibration</li>
                <li>60 FPS Sub-millisecond Timers</li>
              </ul>
            </div>

            {/* Column 4: Compliance & Hardware */}
            <div className="space-y-2.5 font-mono">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#e2e8f0]">
                Architecture
              </div>
              <ul className="space-y-1.5 text-xs text-[#a0aec0]">
                <li>Zero PII / Video Leaves Device</li>
                <li>Render Distributed Workflows</li>
                <li>Google Gemini 2.0 Sentinel</li>
                <li>Photophobia Deep Slate (#1A1F26)</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left text-xs font-mono text-slate-500">
            <div>© 2026 Oculupi Inc. All rights reserved.</div>
            <div className="text-[11px] text-slate-500">
              Assistive Self-Monitoring &amp; Recovery Tool • Not a Diagnostic Medical Device
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
