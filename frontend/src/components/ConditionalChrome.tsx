"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { MedicalLogo } from "@/components/MedicalLogo";

export function ConditionalChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isIsolatedRoute = pathname?.startsWith("/test") || pathname?.startsWith("/mobile-blocked");

  if (isIsolatedRoute) {
    // Complete chrome isolation for VOMS neurological test — no header/footer
    return <main className="flex-1 flex flex-col">{children}</main>;
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#1a1f26]/90 backdrop-blur-md border-b border-[#2d3748]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <MedicalLogo size="md" />
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/sign-up"
              className="group inline-flex items-center gap-3.5 pl-6 pr-2 py-1.5 rounded-full bg-[#ecc94b] hover:bg-[#e2bd3b] text-[#1a1f26] font-bold text-sm tracking-tight transition-all active:scale-[0.98] shadow-sm"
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
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">{children}</main>

      <footer className="bg-[#14181f] text-slate-500 border-t border-[#2d3748] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs font-mono">
          © 2026 Oculupi Inc.
        </div>
      </footer>
    </>
  );
}
