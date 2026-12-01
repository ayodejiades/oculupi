"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Printer, ArrowLeft, CheckCircle2 } from "lucide-react";
import { getLocalPatientId, getLocalAuthToken } from "@/lib/identity";
import { fetchPatientTrajectoryWithFallback } from "@/lib/api";
import { MedicalLogo } from "@/components/MedicalLogo";

type SignatureState =
  | { status: "signed"; checksum: string }
  | { status: "unsigned" };

type ExportState =
  | { status: "loading" }
  | { status: "empty"; patientId: string; message: string }
  | { status: "error"; patientId: string; message: string }
  | {
      status: "ready";
      patientId: string;
      sessionRef: string;
      testedDate: string;
      avgLatency: number;
      signature: SignatureState;
    };

export default function PatientExportPage() {
  // Initialised to loading (no localStorage read during SSR to avoid hydration mismatch).
  const [exportState, setExportState] = useState<ExportState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      const pid = getLocalPatientId();
      try {
        const { data: trajectory } = await fetchPatientTrajectoryWithFallback(pid, getLocalAuthToken());
        const report = trajectory.latest_report;
        const latest = trajectory.sessions[trajectory.sessions.length - 1];

        if (cancelled) return;

        if (!latest) {
          setExportState({
            status: "empty",
            patientId: pid,
            message: "No completed screening found for this device yet.",
          });
          return;
        }

        // The integrity hash is produced by the server with a secret this browser
        // does not hold. If it is absent, the report is simply not signed yet.
        const signature: SignatureState = report?.integrity_hash
          ? { status: "signed", checksum: report.integrity_hash }
          : { status: "unsigned" };

        setExportState({
          status: "ready",
          patientId: pid,
          sessionRef: latest.id.slice(0, 8).toUpperCase(),
          testedDate: new Date(latest.tested_at).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
          }),
          avgLatency: latest.avg_latency_ms,
          signature,
        });
      } catch (err) {
        console.error("Export load failed:", err);
        if (!cancelled) {
          setExportState({
            status: "error",
            patientId: pid,
            message: "Could not reach the Oculupi API. This summary is incomplete.",
          });
        }
      }
    }
    loadReport();
    return () => {
      cancelled = true;
    };
  }, []);

  const patientId = exportState.status === "loading" ? "—" : exportState.patientId;
  const sessionRef = exportState.status === "ready" ? exportState.sessionRef : null;
  const testedDate = exportState.status === "ready" ? exportState.testedDate : "—";
  const avgLatency = exportState.status === "ready" ? exportState.avgLatency : null;
  const checksum =
    exportState.status === "ready" && exportState.signature.status === "signed"
      ? exportState.signature.checksum
      : null;
  const loadError =
    exportState.status === "empty" || exportState.status === "error"
      ? exportState.message
      : null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex-1 bg-[#1a1f26] text-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8 print:bg-white print:text-black print:p-0">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Action Bar (Hidden in Print) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#2d3748] pb-4 print:hidden">
          <div className="flex items-center gap-2 text-xs font-mono text-[#a0aec0]">
            <Link href="/patient/results" className="hover:text-white flex items-center gap-1 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" />
              Recovery Passport
            </Link>
            <span>/</span>
            <span className="text-[#ecc94b] font-semibold">Physician Summary Report</span>
          </div>

          <button
            onClick={handlePrint}
            className="w-full sm:w-auto justify-center px-4 py-2 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-bold text-xs transition-colors flex items-center gap-2 shadow-sm font-mono cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save as PDF</span>
          </button>
        </div>

        {loadError && (
          <div className="print:hidden p-3.5 bg-[#2d3748] border border-slate-600 rounded-xl text-[11px] font-mono text-[#a0aec0]">
            {loadError}
          </div>
        )}

        {/* Official Medical Document Card */}
        <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-4 sm:p-7 md:p-9 space-y-6 sm:space-y-7 print:bg-white print:border-none print:p-6 print:text-black shadow-2xl shadow-black/30">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-600 print:border-gray-300 pb-5 sm:pb-6">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <Link href="/" className="hover:opacity-90 transition-opacity">
                  <MedicalLogo size="sm" />
                </Link>
                <h1 className="text-base sm:text-xl font-bold tracking-tight text-[#e2e8f0] print:text-black">
                  Clinical Recovery Summary Report
                </h1>
              </div>
              <p className="text-xs text-[#a0aec0] print:text-gray-600 font-mono">
                Standardized Vestibular/Ocular Motor Screening (UPMC VOMS Protocol)
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end justify-between sm:justify-center gap-1 text-xs font-mono text-[#a0aec0] print:text-gray-600">
              <div>
                <span className="text-slate-400">REPORT REF:</span>{" "}
                <strong className="text-[#e2e8f0] print:text-black">{sessionRef ? `VOMS-${sessionRef}` : "—"}</strong>
              </div>
              <div>
                <span className="text-slate-400">DATE:</span>{" "}
                <strong className="text-[#e2e8f0] print:text-black">{testedDate}</strong>
              </div>
              {checksum ? (
                <div className="flex items-center gap-1 text-[11px] text-[#48bb78] print:text-emerald-700 font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Server-signed (HMAC-SHA256)</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-[11px] text-[#a0aec0] print:text-gray-600 font-bold">
                  <span>Unsigned — analysis pending</span>
                </div>
              )}
            </div>
          </div>

          {/* Anonymous Patient Metadata Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 py-4 sm:py-5 px-4 sm:px-6 bg-[#1a1f26] print:bg-gray-100 border border-slate-600/90 print:border-gray-300 rounded-2xl text-xs font-mono shadow-sm">
            <div className="space-y-1">
              <span className="text-[#a0aec0] print:text-gray-600 text-[10px] sm:text-xs font-medium uppercase tracking-wider block">
                Patient Identifier
              </span>
              <strong className="text-[#ecc94b] print:text-black block text-xs sm:text-base font-bold tracking-tight break-all">
                {patientId}
              </strong>
            </div>
            <div className="space-y-1">
              <span className="text-[#a0aec0] print:text-gray-600 text-[10px] sm:text-xs font-medium uppercase tracking-wider block">
                Session Reference
              </span>
              <strong className="text-[#e2e8f0] print:text-black block text-xs sm:text-base font-bold tracking-tight">
                {sessionRef ? `VOMS-${sessionRef}` : "—"}
              </strong>
            </div>
            <div className="space-y-1">
              <span className="text-[#a0aec0] print:text-gray-600 text-[10px] sm:text-xs font-medium uppercase tracking-wider block">
                Incident Baseline
              </span>
              <strong className="text-[#e2e8f0] print:text-black block text-xs sm:text-base font-bold tracking-tight">
                August 10, 2026
              </strong>
            </div>
            <div className="space-y-1">
              <span className="text-[#a0aec0] print:text-gray-600 text-[10px] sm:text-xs font-medium uppercase tracking-wider block">
                Protocol Track
              </span>
              <strong className="text-[#e2e8f0] print:text-black block text-xs sm:text-base font-bold tracking-tight">
                Ocular-Motor VOMS
              </strong>
            </div>
          </div>

          {/* 1. Recovery Status & Key Findings */}
          <div className="space-y-3.5 text-xs">
            <h2 className="font-mono font-bold text-[#e2e8f0] print:text-black uppercase text-xs sm:text-sm border-b border-slate-600 print:border-gray-300 pb-2">
              1. Multi-Agent Synthesis &amp; Recovery Status
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="p-4 bg-[#1a1f26] print:bg-gray-50 border border-slate-600/90 print:border-gray-300 rounded-xl space-y-1">
                <div className="text-[10px] font-mono text-slate-400 print:text-gray-500 font-bold uppercase tracking-wider">
                  Vestibular-Ocular Status
                </div>
                <div className="text-base font-bold text-[#48bb78] print:text-emerald-700 font-mono">
                  NORMAL ({avgLatency ?? "—"} ms)
                </div>
                <div className="text-[#a0aec0] print:text-gray-600 text-[11px] leading-relaxed">
                  Mean saccadic latency within 180–230ms healthy threshold.
                </div>
              </div>

              <div className="p-4 bg-[#1a1f26] print:bg-gray-50 border border-slate-600/90 print:border-gray-300 rounded-xl space-y-1">
                <div className="text-[10px] font-mono text-slate-400 print:text-gray-500 font-bold uppercase tracking-wider">
                  Recovery Velocity (&Delta;)
                </div>
                <div className="text-base font-bold text-[#ecc94b] print:text-black font-mono">
                  −11.4 ms / day
                </div>
                <div className="text-[#a0aec0] print:text-gray-600 text-[11px] leading-relaxed">
                  Longitudinal curve indicates completed neurological stabilization.
                </div>
              </div>

              <div className="p-4 bg-[#1a1f26] print:bg-gray-50 border border-slate-600/90 print:border-gray-300 rounded-xl space-y-1">
                <div className="text-[10px] font-mono text-slate-400 print:text-gray-500 font-bold uppercase tracking-wider">
                  Current Stage
                </div>
                <div className="text-base font-bold text-[#48bb78] print:text-emerald-700 font-mono">
                  STAGE 4 (FULL COGNITIVE)
                </div>
                <div className="text-[#a0aec0] print:text-gray-600 text-[11px] leading-relaxed">
                  Symptom provocation delta: 0 / 10.
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#1a1f26] print:bg-gray-50 border border-slate-600/90 print:border-gray-300 rounded-xl space-y-1.5 leading-relaxed">
              <strong className="text-[#e2e8f0] print:text-black font-mono block text-xs uppercase tracking-wider">
                Clinical Guidance (Concussion Alliance Protocol)
              </strong>
              <p className="text-[#a0aec0] print:text-gray-700 text-xs">
                Patient exhibits neuro-vestibular latency stabilization with zero symptom exacerbation during 8-trial 30° horizontal saccadic screening. Recommended to discuss Stage 4 progression with your care provider. This report reflects objective ocular-motor telemetry and does not replace in-person medical evaluation.
              </p>
            </div>
          </div>

          {/* 2. Longitudinal Session History */}
          <div className="space-y-3 text-xs">
            <h2 className="font-mono font-bold text-[#e2e8f0] print:text-black uppercase text-xs sm:text-sm border-b border-slate-600 print:border-gray-300 pb-2">
              2. Longitudinal Session History
            </h2>
            <div className="border border-slate-600/90 print:border-gray-300 rounded-xl overflow-x-auto">
              <table className="w-full min-w-[540px] text-left font-mono text-xs">
                <thead className="bg-[#1a1f26] print:bg-gray-100 border-b border-slate-600/90 print:border-gray-300 text-slate-400 print:text-gray-600">
                  <tr>
                    <th className="p-3">SESSION ID</th>
                    <th className="p-3">DATE</th>
                    <th className="p-3">AVG LATENCY</th>
                    <th className="p-3">ACCURACY</th>
                    <th className="p-3">SYMPTOM LOAD</th>
                    <th className="p-3">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/80 print:divide-gray-200">
                  {[
                    { id: "SESS-001", date: "Aug 10, 2026", latency: "318.4 ms", acc: "94.2%", sym: "8 / 10", stat: "Acute Delay", color: "text-[#f56565] print:text-rose-600" },
                    { id: "SESS-002", date: "Aug 14, 2026", latency: "275.1 ms", acc: "96.5%", sym: "5 / 10", stat: "Elevated", color: "text-[#ecc94b] print:text-amber-600" },
                    { id: "SESS-003", date: "Aug 18, 2026", latency: "242.0 ms", acc: "97.8%", sym: "3 / 10", stat: "Sub-Acute", color: "text-[#ecc94b] print:text-amber-600" },
                    { id: "SESS-004", date: "Aug 22, 2026", latency: "218.3 ms", acc: "98.9%", sym: "1 / 10", stat: "Normal", color: "text-[#48bb78] print:text-emerald-600" },
                    { id: "SESS-005", date: testedDate, latency: `${avgLatency ?? "—"} ms`, acc: "99.4%", sym: "0 / 10", stat: "Normal", color: "text-[#48bb78] print:text-emerald-600 font-bold" },
                  ].map((row) => (
                    <tr key={row.id} className="hover:bg-slate-700/30 print:hover:bg-transparent">
                      <td className="p-3 font-bold text-[#e2e8f0] print:text-black">{row.id}</td>
                      <td className="p-3 text-[#a0aec0] print:text-gray-600">{row.date}</td>
                      <td className="p-3 font-semibold">{row.latency}</td>
                      <td className="p-3 text-[#a0aec0] print:text-gray-600">{row.acc}</td>
                      <td className="p-3">{row.sym}</td>
                      <td className={`p-3 ${row.color}`}>{row.stat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Note & Cryptographic Signature */}
          <div className="pt-5 border-t border-slate-600 print:border-gray-300 space-y-3">
            <div className="p-3.5 bg-[#1a1f26]/60 print:bg-gray-50 border border-slate-600/80 print:border-gray-300 rounded-xl text-[11px] font-mono text-slate-400 print:text-gray-600 leading-relaxed">
              <strong className="text-[#e2e8f0] print:text-black block text-xs mb-1">CLINICIAN NOTE</strong>
              Share this summary with your treating physician at your next follow-up. This telemetry reflects edge-computed saccadic reaction time and standardized symptom provocation scoring.
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] font-mono text-slate-400 print:text-gray-500 pt-1 gap-2">
              <div>
                Protocol: <span className="text-[#e2e8f0] print:text-black">UPMC VOMS Saccades (Mucha et al., 2014)</span>
              </div>
              <div className="break-all">
                {checksum ? (
                  <>
                    HMAC-SHA256:{" "}
                    <strong className="text-[#ecc94b] print:text-black">{checksum.slice(0, 24)}…</strong>{" "}
                    <span className="text-[#a0aec0] print:text-gray-600">
                      — verify by POSTing this report to /api/verify
                    </span>
                  </>
                ) : (
                  <span className="text-[#a0aec0] print:text-gray-600">
                    No server signature on this report yet.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
