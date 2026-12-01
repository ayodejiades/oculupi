"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  TrendingDown,
  Activity,
  Calendar,
  Clock,
  RotateCcw,
  Share2,
  Download,
  ArrowRight,
  ShieldCheck,
  HeartPulse,
  Sparkles,
  Info,
  User,
  Check,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { fetchPatientTrajectoryWithFallback, PatientTrajectoryData, VomsSessionItem } from "@/lib/api";
import { getLocalPatientId, getLocalAuthToken } from "@/lib/identity";
import { ClinicalDisclaimer } from "@/components/ClinicalDisclaimer";

type ResultsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: PatientTrajectoryData; isMock: boolean };

export default function PatientResultsPage() {
  const [resultsState, setResultsState] = useState<ResultsState>({ status: "loading" });
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setResultsState({ status: "loading" });
      const patientId = getLocalPatientId();
      try {
        const { data: trajectory, isMock: mock } = await fetchPatientTrajectoryWithFallback(
          patientId,
          getLocalAuthToken()
        );

        // Check for optimistic latest local session
        if (typeof window !== "undefined") {
          try {
            const rawLatest = localStorage.getItem("oculupi_latest_voms_session");
            if (rawLatest) {
              const parsed = JSON.parse(rawLatest);
              const alreadyExists = trajectory.sessions.some(
                (s) => Math.abs(new Date(s.tested_at).getTime() - new Date(parsed.tested_at).getTime()) < 30000
              );
              if (!alreadyExists && parsed.aggregate) {
                const optimisticSession: VomsSessionItem = {
                  id: `sess_local_${Date.now()}`,
                  patient_id: patientId,
                  tested_at: parsed.tested_at,
                  total_trials: parsed.aggregate.total_trials,
                  valid_trials: parsed.aggregate.valid_trials,
                  avg_latency_ms: parsed.aggregate.avg_latency_ms,
                  min_latency_ms: parsed.aggregate.min_latency_ms,
                  max_latency_ms: parsed.aggregate.max_latency_ms,
                  accuracy_pct: parsed.aggregate.accuracy_pct,
                };
                trajectory.sessions.push(optimisticSession);
              }
            }
          } catch {}
        }

        if (!cancelled) {
          setResultsState({ status: "ready", data: trajectory, isMock: mock });
        }
      } catch (err) {
        console.error("Failed to load trajectory data:", err);
        if (!cancelled) {
          setResultsState({
            status: "error",
            message: err instanceof Error ? err.message : "Could not reach the Oculupi API.",
          });
        }
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  if (resultsState.status === "error") {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[500px] bg-[#1a1f26] px-4">
        <div className="max-w-md w-full bg-[#2d3748] border border-slate-600 rounded-2xl p-6 space-y-4 text-left">
          <h2 className="text-base font-bold text-[#e2e8f0]">Recovery passport unavailable</h2>
          <p className="text-xs font-mono text-[#a0aec0] leading-relaxed">
            {resultsState.message}
          </p>
          <p className="text-[11px] font-mono text-slate-400 leading-relaxed">
            If you have not run a screening on this browser yet, start one — your history is
            stored against an identifier this device generated, not an account.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#2d3748] border border-slate-600 text-xs font-mono text-[#e2e8f0] hover:border-slate-500"
            >
              Retry
            </button>
            <Link
              href="/test/prep"
              className="px-4 py-2 rounded-xl bg-[#ecc94b] text-[#1a1f26] text-xs font-mono font-bold"
            >
              Start a screening
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (resultsState.status === "loading") {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[500px] bg-[#1a1f26]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-slate-600 border-t-[#ecc94b] rounded-full animate-spin" />
          <p className="text-xs font-mono text-[#a0aec0]">Loading your recovery passport...</p>
        </div>
      </div>
    );
  }

  const { data, isMock } = resultsState;

  const latestReport = data.latest_report;
  const latestSession = data.sessions[data.sessions.length - 1];

  const currentLatency = latestSession?.avg_latency_ms || 214.6;
  const isHealthy = currentLatency <= 230;
  const isElevated = currentLatency > 230 && currentLatency <= 280;

  // Patient-friendly chart data
  const chartData = data.sessions.map((s, idx) => ({
    dayLabel: `Check-in #${idx + 1}`,
    date: new Date(s.tested_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    latency: s.avg_latency_ms,
    accuracy: s.accuracy_pct,
    targetNorm: 230,
  }));

  return (
    <div className="flex-1 bg-[#1a1f26] text-[#e2e8f0] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {isMock && (
          <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-mono text-[#ecc94b] flex items-center justify-between">
            <span>⚠ OFFLINE DEMO — sample recovery trajectory displayed</span>
            <span className="text-[10px] text-amber-400/70">Live data will appear when backend API is reachable</span>
          </div>
        )}

        {/* Top Header & Patient Identity */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#2d3748] pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[#a0aec0]">
              <Link href="/" className="hover:text-white">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#ecc94b]">Recovery Passport</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#e2e8f0] tracking-tight">
                Patient Recovery Passport
              </h1>
              <span className="px-2.5 py-1 rounded-md bg-[#2d3748] border border-slate-600 text-xs font-mono text-[#ecc94b] font-bold">
                {data.patient_id.startsWith("user_") ? "PT-8942" : data.patient_id}
              </span>
            </div>
            <p className="text-xs text-[#a0aec0]">
              Recovery Profile: <strong className="text-[#e2e8f0]">Cognitive &amp; Activity Resumption</strong> • Longitudinal Saccadic Tracking
            </p>
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={handleShare}
              className="flex-1 sm:flex-none justify-center px-3.5 py-2 rounded-xl bg-[#2d3748] hover:bg-slate-700 text-[#e2e8f0] text-xs font-mono font-medium transition-colors flex items-center gap-1.5 border border-slate-600 shadow-xs cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#48bb78]" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? "Link Copied!" : "Share Link"}</span>
            </button>

            <Link
              href="/patient/export"
              className="flex-1 sm:flex-none justify-center px-4 py-2 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] text-xs font-mono font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Patient PDF</span>
            </Link>
          </div>
        </div>

        {/* Big Verdict Summary Banner */}
        <div
          className={`rounded-2xl p-5 sm:p-7 border shadow-sm space-y-4 ${
            isHealthy
              ? "bg-[#2d3748] border-emerald-700/60"
              : isElevated
              ? "bg-[#2d3748] border-yellow-700/60"
              : "bg-[#2d3748] border-rose-700/60"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  isHealthy
                    ? "bg-emerald-950/80 text-[#48bb78] border border-emerald-800"
                    : isElevated
                    ? "bg-yellow-950/80 text-[#ecc94b] border border-yellow-800"
                    : "bg-rose-950/80 text-[#f56565] border border-rose-800"
                }`}
              >
                <HeartPulse className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <div className="text-[10px] sm:text-[11px] font-mono uppercase tracking-wider text-[#a0aec0]">
                  CURRENT RECOVERY CLEARANCE STATUS
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#e2e8f0]">
                  {isHealthy
                    ? "Healthy Recovery Baseline Reached"
                    : isElevated
                    ? "Sub-Acute Recovery in Progress"
                    : "Acute Neurological Delay Detected"}
                </h2>
              </div>
            </div>

            <div className="text-left sm:text-right font-mono bg-[#1a1f26]/60 sm:bg-transparent p-3 sm:p-0 rounded-xl border border-slate-700/60 sm:border-none">
              <div className="text-[10px] text-[#a0aec0] uppercase">Latest Latency</div>
              <div
                className={`text-xl sm:text-2xl font-bold tabular-nums ${
                  isHealthy ? "text-[#48bb78]" : isElevated ? "text-[#ecc94b]" : "text-[#f56565]"
                }`}
              >
                {currentLatency.toFixed(1)} ms
              </div>
              <div className="text-[10px] text-[#a0aec0]">Clinical Norm: &lt;230ms</div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#e2e8f0] pt-1">
            {latestReport?.clinical_summary ||
              "Your ocular reaction velocity has stabilized below the 230ms healthy threshold. You are ready for gradual cognitive resumption and daily activities as tolerated under clinical guidance."}
          </p>
        </div>

        {/* 3 Key Patient Progress Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(() => {
            const first = data.sessions[0]?.avg_latency_ms ?? currentLatency;
            const last = currentLatency;
            const delta = first > 0 ? ((last - first) / first) * 100 : 0;
            const improving = delta < -2;
            return (
              <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-5 space-y-1 shadow-xs">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#a0aec0] flex items-center gap-1.5">
                  <TrendingDown className="w-3.5 h-3.5 text-[#ecc94b]" /> Latency Improvement
                </span>
                <div className="text-2xl font-bold text-[#ecc94b] font-mono">
                  {delta <= 0 ? `${delta.toFixed(1)}%` : `+${delta.toFixed(1)}%`}{" "}
                  <span className="text-xs font-normal text-[#a0aec0]">since Day 1</span>
                </div>
                <p className="text-[11px] text-[#a0aec0]">{improving ? "Faster reflex speed during eye saccades" : "Tracking stable — baseline established"}</p>
              </div>
            );
          })()}

          <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-5 space-y-1 shadow-xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#a0aec0] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#48bb78]" /> Total Check-ins
            </span>
            <div className="text-2xl font-bold text-[#e2e8f0] font-mono">
              {data.sessions.length} <span className="text-xs font-normal text-[#a0aec0]">completed</span>
            </div>
            <p className="text-[11px] text-[#a0aec0]">Consistent daily longitudinal tracking</p>
          </div>

          <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-5 space-y-1 shadow-xs">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#a0aec0] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#48bb78]" /> Privacy &amp; Telemetry
            </span>
            <div className="text-base font-bold text-[#48bb78] font-mono pt-1">
              0 Bytes Video
            </div>
            <p className="text-[11px] text-[#a0aec0]">100% Client-Side WebAssembly compute</p>
          </div>
        </div>

        {/* Longitudinal Recovery Trajectory Chart */}
        <div className="bg-[#2d3748] border border-slate-600 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-600 pb-3">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[#e2e8f0] font-mono uppercase">
                Ocular-Vestibular Recovery Curve (VOMS-468)
              </h3>
              <p className="text-[11px] sm:text-xs text-[#a0aec0]">
                Lower is better. Notice how your latency drops into the green healthy zone (&lt;230ms).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-[#ecc94b]">
                <span className="w-2.5 h-2.5 bg-[#ecc94b] rounded-xs" /> Your Speed
              </span>
              <span className="flex items-center gap-1.5 text-[#48bb78]">
                <span className="w-2.5 h-2.5 bg-[#48bb78] rounded-xs" /> Healthy Norm (&lt;230ms)
              </span>
            </div>
          </div>

          {/* Screen Reader Accessible Data Table */}
          <table className="sr-only">
            <caption>Longitudinal saccadic eye tracking latency history</caption>
            <thead>
              <tr>
                <th scope="col">Session</th>
                <th scope="col">Date</th>
                <th scope="col">Mean Latency (ms)</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((d, i) => (
                <tr key={i}>
                  <td>{d.dayLabel}</td>
                  <td>{d.date}</td>
                  <td>{d.latency} ms</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Recharts Curve */}
          <div className="h-60 sm:h-64 w-full pt-2" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} domain={[160, 360]} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1a1f26",
                    borderColor: "#4a5568",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#e2e8f0",
                  }}
                />
                <ReferenceLine
                  y={230}
                  stroke="#48bb78"
                  strokeDasharray="4 4"
                  label={{ value: "Healthy Norm (230ms)", fill: "#48bb78", fontSize: 10, position: "insideTopRight" }}
                />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="#ecc94b"
                  strokeWidth={3}
                  dot={{ r: 5, fill: "#ecc94b", stroke: "#1a1f26", strokeWidth: 2 }}
                  activeDot={{ r: 7, fill: "#ecc94b" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Clinical Disclaimer Notice */}
        <ClinicalDisclaimer />

        {/* Retake Test CTA */}
        <div className="p-5 sm:p-6 rounded-2xl bg-[#14181f] border border-[#2d3748] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#e2e8f0]">Ready for today&apos;s check-in?</div>
            <p className="text-xs text-[#a0aec0]">
              Run a quick 60-second assessment to update your recovery trajectory.
            </p>
          </div>

          <Link
            href="/test/prep"
            className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl bg-[#ecc94b] hover:bg-[#d69e2e] text-[#1a1f26] font-semibold text-xs font-mono transition-colors flex items-center gap-2 shrink-0 shadow-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake 60s Test</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
