"use client";

/**
 * SIMULATED DEMO ONLY — Synthetic telemetry stream for landing illustration.
 * Not connected to live WASM. Real telemetry is in VOMSTracker liveLatency + cameraFps.
 */

import React, { useEffect, useState, useRef } from "react";

interface LogEntry {
  id: string;
  timestamp: string;
  source: "SYS" | "WASM" | "VOMS" | "GAZE";
  text: string;
  highlight?: boolean;
}

export function BiometricTelemetryFeed() {
  const [latency, setLatency] = useState(139);
  const [fps, setFps] = useState(60.2);
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: "1", timestamp: "00:00.012", source: "WASM", text: "HEAP_ALLOC 4.2 MB [client enclave]" },
    { id: "2", timestamp: "00:00.045", source: "SYS", text: "PUPIL_L [468]  x0.432 y0.481 · Δ +0.02" },
    { id: "3", timestamp: "00:00.089", source: "SYS", text: "PUPIL_R [473]  x0.581 y0.479 · Δ −0.01" },
    { id: "4", timestamp: "00:00.134", source: "VOMS", text: "CANTHUS 133 · arc 29.8° calibrated" },
    { id: "5", timestamp: "00:00.180", source: "GAZE", text: "GAZE_LOCK 99.4% [fixation held]", highlight: true },
  ]);

  const [waveformBars, setWaveformBars] = useState<number[]>([
    45, 52, 60, 48, 65, 80, 55, 42, 68, 75, 58, 62, 70, 50, 64, 58,
  ]);

  const logContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let step = 6;
    const interval = setInterval(() => {
      const now = performance.now();
      const timeStr = `${(now / 1000).toFixed(3)}s`;
      const nextLatency = Math.round(136 + Math.random() * 8);
      setLatency(nextLatency);
      setFps(parseFloat((59.8 + Math.random() * 0.6).toFixed(1)));

      setWaveformBars((prev) => {
        const nextVal = Math.round(35 + Math.random() * 55);
        return [...prev.slice(1), nextVal];
      });

      const logTemplates: { source: "SYS" | "WASM" | "VOMS" | "GAZE"; text: string; highlight?: boolean }[] = [
        {
          source: "SYS",
          text: `PUPIL_L [468]  x${(0.428 + Math.random() * 0.01).toFixed(3)} y${(0.482 + Math.random() * 0.005).toFixed(3)} · Δ ${(Math.random() * 0.04 - 0.02).toFixed(2)}`,
        },
        {
          source: "SYS",
          text: `PUPIL_R [473]  x${(0.575 + Math.random() * 0.01).toFixed(3)} y${(0.481 + Math.random() * 0.005).toFixed(3)} · Δ ${(Math.random() * 0.04 - 0.02).toFixed(2)}`,
        },
        {
          source: "VOMS",
          text: `SACCADE  ${(Math.random() * 30 - 15).toFixed(1)}° · ${nextLatency}ms`,
          highlight: Math.random() > 0.6,
        },
        {
          source: "GAZE",
          text: `SPAN 34.4mm · ratio ${(0.49 + Math.random() * 0.03).toFixed(3)}`,
        },
        {
          source: "WASM",
          text: `WebGL2  1.42ms · 60 FPS`,
        },
      ];

      const template = logTemplates[Math.floor(Math.random() * logTemplates.length)];
      setLogs((prev) => {
        const updated = [...prev.slice(-8), { id: String(step++), timestamp: timeStr, ...template }];
        return updated;
      });

      if (logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
    }, 340);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full rounded-2xl bg-[#2d3748] p-2 border border-slate-600 shadow-2xl shadow-black/40">
      <div className="rounded-xl bg-[#1a1f26] border border-slate-700/80 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-[#14181f]">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-xs bg-[#ecc94b] shadow-[0_0_8px_rgba(236,201,75,0.6)] animate-pulse" />
            <span className="text-[11px] font-mono tracking-widest uppercase text-[#e2e8f0] font-bold">
              Simulated Ocular Telemetry • Demo
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 font-mono">
            <span className="text-[10px] tracking-widest uppercase text-slate-400">LATENCY</span>
            <span className="text-[15px] font-bold tracking-tight text-[#ecc94b] tabular-nums">
              {latency}
              <span className="text-slate-400 font-normal text-[11px]">ms</span>
            </span>
          </div>
        </div>

        {/* Log stream */}
        <div
          ref={logContainerRef}
          className="mx-3 mt-3 h-[148px] overflow-hidden rounded-lg bg-[#14181f] border border-slate-700/60 p-3 space-y-1.5 font-mono text-[10px] leading-relaxed"
        >
          {logs.map((log) => (
            <div
              key={log.id}
              className={`flex items-start gap-2 ${log.highlight ? "text-[#ecc94b] font-semibold" : "text-[#a0aec0]"}`}
            >
              <span className="text-slate-500 text-[9px] shrink-0 mt-0.5 tabular-nums">{log.timestamp}</span>
              <span
                className={`px-1 py-0 rounded text-[9px] font-semibold tracking-wider shrink-0 border ${
                  log.source === "SYS"
                    ? "bg-[#2d3748] text-slate-300 border-slate-600"
                    : log.source === "WASM"
                    ? "bg-sky-950/60 text-sky-300 border-sky-800"
                    : log.source === "VOMS"
                    ? "bg-yellow-950/60 text-[#ecc94b] border-yellow-800"
                    : "bg-emerald-950/60 text-[#48bb78] border-emerald-800"
                }`}
              >
                {log.source}
              </span>
              <span className="truncate tracking-tight">{log.text}</span>
            </div>
          ))}
        </div>

        {/* Saccadic Histogram */}
        <div className="px-4 pt-3 pb-3">
          <div className="flex items-center justify-between text-[10px] font-mono tracking-widest uppercase">
            <span className="text-slate-400 font-semibold">Saccadic Velocity Spectrum</span>
            <span className="text-[#ecc94b] font-mono tabular-nums">AVG 140.4ms · 60 FPS</span>
          </div>
          <div className="mt-2 h-[36px] w-full flex items-end gap-[3px] bg-[#14181f] rounded-lg border border-slate-700/60 p-1.5">
            {waveformBars.map((height, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-[2px] bg-slate-800 overflow-hidden flex items-end transition-all duration-300"
                style={{ height: `${height}%` }}
              >
                <div
                  className={`w-full rounded-[2px] transition-all duration-300 ${
                    height > 72 ? "bg-[#ecc94b]" : height > 52 ? "bg-[#48bb78]" : "bg-slate-500"
                  }`}
                  style={{ height: "100%" }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Footer strip */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#14181f] border-t border-slate-700/60 text-[10px] font-mono">
          <div className="flex items-center gap-2 text-slate-400">
            <span className="tabular-nums">FPS <strong className="text-[#e2e8f0] font-bold">{fps}</strong></span>
            <span className="text-slate-600">·</span>
            <span className="hidden sm:inline">GPU <strong className="text-slate-300 font-medium">WebGL2 WASM</strong></span>
          </div>
          <span className="text-[#48bb78] font-bold tracking-wider uppercase text-[10px]">
            0 bytes video transmitted
          </span>
        </div>
      </div>
    </div>
  );
}
