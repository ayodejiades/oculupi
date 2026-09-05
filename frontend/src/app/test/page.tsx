import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MobileInterceptor } from "@/components/MobileInterceptor";
import { VOMSTracker } from "@/components/VOMSTracker";

export default function TestPage() {
  return (
    <MobileInterceptor>
      <div className="flex-1 min-h-[calc(100vh-3.5rem)] bg-[#1a1f26] text-[#e2e8f0] flex flex-col justify-center py-6 sm:py-8">
        <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2d3748] pb-4">
            <div className="space-y-1 text-left">
              <div className="text-xs font-mono text-[#ecc94b] font-bold uppercase tracking-wider">
                Clinical Screening Module
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#e2e8f0] tracking-tight">
                Vestibular/Ocular Motor Screening (VOMS)
              </h1>
              <p className="text-xs text-[#a0aec0]">
                Horizontal saccadic protocol • Client-side 60 FPS WebAssembly tracking • Zero video leaves device
              </p>
            </div>

            <Link
              href="/test/prep"
              className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl bg-[#2d3748] hover:bg-slate-700 border border-slate-600 hover:border-slate-500 text-xs font-mono text-[#e2e8f0] flex items-center gap-2 transition-all cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
              <span>Exit to Prep</span>
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 bg-[#1a1f26] border border-slate-600 rounded text-[10px] text-[#ecc94b] font-mono">
                Esc
              </kbd>
            </Link>
          </div>

        <VOMSTracker />
        </div>
      </div>
    </MobileInterceptor>
  );
}
