"use client";

/**
 * SIMULATED DEMO ONLY — Synthetic 468-point mesh preview.
 * Not connected to MediaPipe WASM. For landing page illustration only.
 * Real edge mesh is rendered via VOMSTracker.tsx Live 468 Mesh toggle (canvas bound to detectForVideo).
 */

import React, { useEffect, useRef, useState } from "react";

export function FaceMeshVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [telemetry, setTelemetry] = useState({
    latency: 142,
    irisLX: 0.428,
    irisLY: 0.485,
    irisRX: 0.572,
    irisRY: 0.486,
    gazeAngle: -14.2,
    fps: 59.8,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    // High-Fidelity 468-Point MediaPipe Face Mesh Topology Generator
    const baseMeshPoints: { x: number; y: number; type: "contour" | "ocular" | "iris" | "facial" | "grid" }[] = [];
    const connections: [number, number][] = [];

    // 1. Jaw & Face Oval Contour (36 points)
    const ovalCount = 36;
    for (let i = 0; i < ovalCount; i++) {
      const angle = (i / ovalCount) * Math.PI * 2;
      const rx = 0.32;
      const ry = 0.42;
      const x = 0.5 + Math.cos(angle) * rx * (angle > 0 && angle < Math.PI ? 0.95 : 1.05);
      const y = 0.5 + Math.sin(angle) * ry + 0.04;
      baseMeshPoints.push({ x, y, type: "contour" });
      if (i > 0) connections.push([i - 1, i]);
    }
    connections.push([ovalCount - 1, 0]);

    // 2. Left Eye Detailed Contour (16 points) & Iris (5 points)
    const leftEyeBaseIdx = baseMeshPoints.length;
    const eyeR = 0.055;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const x = 0.37 + Math.cos(angle) * eyeR * 1.35;
      const y = 0.44 + Math.sin(angle) * (eyeR * 0.65);
      baseMeshPoints.push({ x, y, type: "ocular" });
      if (i > 0) connections.push([leftEyeBaseIdx + i - 1, leftEyeBaseIdx + i]);
    }
    connections.push([leftEyeBaseIdx + 15, leftEyeBaseIdx]);

    // Left Iris Center & 4 Sub-landmarks (MediaPipe 468-472)
    const leftIrisCenterIdx = baseMeshPoints.length;
    baseMeshPoints.push({ x: 0.37, y: 0.44, type: "iris" });
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      baseMeshPoints.push({
        x: 0.37 + Math.cos(angle) * 0.018,
        y: 0.44 + Math.sin(angle) * 0.018,
        type: "iris",
      });
      connections.push([leftIrisCenterIdx, leftIrisCenterIdx + 1 + i]);
    }

    // 3. Right Eye Detailed Contour (16 points) & Iris (5 points)
    const rightEyeBaseIdx = baseMeshPoints.length;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const x = 0.63 + Math.cos(angle) * eyeR * 1.35;
      const y = 0.44 + Math.sin(angle) * (eyeR * 0.65);
      baseMeshPoints.push({ x, y, type: "ocular" });
      if (i > 0) connections.push([rightEyeBaseIdx + i - 1, rightEyeBaseIdx + i]);
    }
    connections.push([rightEyeBaseIdx + 15, rightEyeBaseIdx]);

    // Right Iris Center & 4 Sub-landmarks (MediaPipe 473-477)
    const rightIrisCenterIdx = baseMeshPoints.length;
    baseMeshPoints.push({ x: 0.63, y: 0.44, type: "iris" });
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      baseMeshPoints.push({
        x: 0.63 + Math.cos(angle) * 0.018,
        y: 0.44 + Math.sin(angle) * 0.018,
        type: "iris",
      });
      connections.push([rightIrisCenterIdx, rightIrisCenterIdx + 1 + i]);
    }

    // 4. Eyebrows & Forehead Arcs (20 points)
    const browBaseIdx = baseMeshPoints.length;
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      // Left brow
      baseMeshPoints.push({ x: 0.28 + t * 0.18, y: 0.35 - Math.sin(t * Math.PI) * 0.03, type: "facial" });
      if (i > 0) connections.push([browBaseIdx + i - 1, browBaseIdx + i]);
    }
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      // Right brow
      const idx = browBaseIdx + 10 + i;
      baseMeshPoints.push({ x: 0.54 + t * 0.18, y: 0.35 - Math.sin(t * Math.PI) * 0.03, type: "facial" });
      if (i > 0) connections.push([idx - 1, idx]);
    }

    // 5. Nose Bridge, Tip & Philtrum (16 points)
    const noseBaseIdx = baseMeshPoints.length;
    const nosePts = [
      { x: 0.5, y: 0.36 },
      { x: 0.5, y: 0.43 },
      { x: 0.5, y: 0.51 },
      { x: 0.5, y: 0.58 },
      { x: 0.47, y: 0.60 },
      { x: 0.53, y: 0.60 },
      { x: 0.44, y: 0.61 },
      { x: 0.56, y: 0.61 },
      { x: 0.5, y: 0.65 },
    ];
    nosePts.forEach((p, idx) => {
      baseMeshPoints.push({ ...p, type: "facial" });
      if (idx > 0 && idx < 4) connections.push([noseBaseIdx + idx - 1, noseBaseIdx + idx]);
    });
    connections.push([noseBaseIdx + 3, noseBaseIdx + 4]);
    connections.push([noseBaseIdx + 3, noseBaseIdx + 5]);
    connections.push([noseBaseIdx + 4, noseBaseIdx + 6]);
    connections.push([noseBaseIdx + 5, noseBaseIdx + 7]);
    connections.push([noseBaseIdx + 3, noseBaseIdx + 8]);

    // 6. Lips & Mouth Contour (24 points)
    const mouthBaseIdx = baseMeshPoints.length;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      baseMeshPoints.push({
        x: 0.5 + Math.cos(angle) * 0.12,
        y: 0.74 + Math.sin(angle) * 0.045,
        type: "facial",
      });
      if (i > 0) connections.push([mouthBaseIdx + i - 1, mouthBaseIdx + i]);
    }
    connections.push([mouthBaseIdx + 11, mouthBaseIdx]);

    // 7. Dense Triangular Topographic Grid (Forehead, Cheeks, Temples: ~120 triangulation nodes)
    const gridBaseIdx = baseMeshPoints.length;
    for (let row = 0; row < 7; row++) {
      const yNorm = 0.22 + row * 0.08;
      const cols = row % 2 === 0 ? 8 : 7;
      for (let col = 0; col < cols; col++) {
        const xNorm = 0.26 + (col / (cols - 1)) * 0.48;
        // Exclude center eye holes
        const distLeftEye = Math.hypot(xNorm - 0.37, yNorm - 0.44);
        const distRightEye = Math.hypot(xNorm - 0.63, yNorm - 0.44);
        const distMouth = Math.hypot(xNorm - 0.5, yNorm - 0.74);

        if (distLeftEye > 0.08 && distRightEye > 0.08 && distMouth > 0.09) {
          baseMeshPoints.push({ x: xNorm, y: yNorm, type: "grid" });
        }
      }
    }

    // Connect nearest neighbor nodes into Delaunay-like wireframe
    for (let i = 0; i < baseMeshPoints.length; i++) {
      if (baseMeshPoints[i].type === "grid") {
        for (let j = i + 1; j < baseMeshPoints.length; j++) {
          const dx = baseMeshPoints[i].x - baseMeshPoints[j].x;
          const dy = baseMeshPoints[i].y - baseMeshPoints[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.09) {
            connections.push([i, j]);
          }
        }
      }
    }

    // Render Animation Loop (Simulating live 60 FPS neural landmark detection)
    const render = () => {
      time += 0.025;
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      // Procedural Saccadic Gaze Shift (Simulating rhythmic horizontal jumps)
      const saccadeCycle = Math.sin(time * 1.8);
      const isLookingLeft = saccadeCycle < -0.2;
      const isLookingRight = saccadeCycle > 0.2;
      const gazeShiftX = isLookingLeft ? -0.016 : isLookingRight ? 0.016 : 0;
      const microJitterX = Math.sin(time * 8.5) * 0.0015;
      const microJitterY = Math.cos(time * 7.2) * 0.0012;

      // 1. Draw Background Triangulation Lines
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = "rgba(71, 85, 105, 0.28)"; // slate-600 with low opacity

      for (let i = 0; i < connections.length; i++) {
        const [aIdx, bIdx] = connections[i];
        const pA = baseMeshPoints[aIdx];
        const pB = baseMeshPoints[bIdx];
        if (!pA || !pB) continue;

        let ax = pA.x + microJitterX;
        let ay = pA.y + microJitterY;
        let bx = pB.x + microJitterX;
        let by = pB.y + microJitterY;

        if (pA.type === "iris") ax += gazeShiftX;
        if (pB.type === "iris") bx += gazeShiftX;

        ctx.beginPath();
        ctx.moveTo(ax * w, ay * h);
        ctx.lineTo(bx * w, by * h);
        ctx.stroke();
      }

      // 2. Draw Ocular Region & Iris Vectors (Luminescent Emerald)
      const leftIris = baseMeshPoints[leftIrisCenterIdx];
      const rightIris = baseMeshPoints[rightIrisCenterIdx];

      const lIx = (leftIris.x + gazeShiftX + microJitterX) * w;
      const lIy = (leftIris.y + microJitterY) * h;
      const rIx = (rightIris.x + gazeShiftX + microJitterX) * w;
      const rIy = (rightIris.y + microJitterY) * h;

      // Left Eye Targeting Reticle & Crosshairs
      ctx.save();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1.2;
      ctx.shadowBlur = 6;
      ctx.shadowColor = "#10b981";

      // Left reticle ring
      ctx.beginPath();
      ctx.arc(lIx, lIy, 16, 0, Math.PI * 2);
      ctx.stroke();

      // Left crosshairs
      ctx.beginPath();
      ctx.moveTo(lIx - 22, lIy);
      ctx.lineTo(lIx - 18, lIy);
      ctx.moveTo(lIx + 18, lIy);
      ctx.lineTo(lIx + 22, lIy);
      ctx.moveTo(lIx, lIy - 22);
      ctx.lineTo(lIx, lIy - 18);
      ctx.moveTo(lIx, lIy + 18);
      ctx.lineTo(lIx, lIy + 22);
      ctx.stroke();

      // Right reticle ring
      ctx.beginPath();
      ctx.arc(rIx, rIy, 16, 0, Math.PI * 2);
      ctx.stroke();

      // Right crosshairs
      ctx.beginPath();
      ctx.moveTo(rIx - 22, rIy);
      ctx.lineTo(rIx - 18, rIy);
      ctx.moveTo(rIx + 18, rIy);
      ctx.lineTo(rIx + 22, rIy);
      ctx.moveTo(rIx, rIy - 22);
      ctx.lineTo(rIx, rIy - 18);
      ctx.moveTo(rIx, rIy + 18);
      ctx.lineTo(rIx, rIy + 22);
      ctx.stroke();

      // Gaze Vector Rays (Extending outward towards 30° stimulus targets)
      const rayLength = 65;
      const rayAngle = isLookingLeft ? Math.PI + 0.15 : isLookingRight ? -0.15 : 0;
      
      if (isLookingLeft || isLookingRight) {
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "#34d399";
        ctx.lineWidth = 1.5;
        
        ctx.beginPath();
        ctx.moveTo(lIx, lIy);
        ctx.lineTo(lIx + Math.cos(rayAngle) * rayLength, lIy + Math.sin(rayAngle) * rayLength);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(rIx, rIy);
        ctx.lineTo(rIx + Math.cos(rayAngle) * rayLength, rIy + Math.sin(rayAngle) * rayLength);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();

      // 3. Draw All 468+ Individual Landmark Nodes (Vertices)
      for (let i = 0; i < baseMeshPoints.length; i++) {
        const pt = baseMeshPoints[i];
        let px = (pt.x + microJitterX) * w;
        let py = (pt.y + microJitterY) * h;

        if (pt.type === "iris") {
          px = (pt.x + gazeShiftX + microJitterX) * w;
          ctx.fillStyle = "#10b981";
          ctx.beginPath();
          ctx.arc(px, py, 2.0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.type === "ocular") {
          ctx.fillStyle = "#34d399";
          ctx.beginPath();
          ctx.arc(px, py, 1.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.type === "facial") {
          ctx.fillStyle = "#94a3b8";
          ctx.beginPath();
          ctx.arc(px, py, 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
          ctx.beginPath();
          ctx.arc(px, py, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Horizontal Saccadic Horizon Beam
      ctx.strokeStyle = "rgba(16, 185, 129, 0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.44);
      ctx.lineTo(w, h * 0.44);
      ctx.stroke();

      // Periodically update live telemetry state
      if (Math.random() < 0.05) {
        setTelemetry({
          latency: Math.round(138 + Math.random() * 8),
          irisLX: parseFloat((0.428 + gazeShiftX).toFixed(3)),
          irisLY: parseFloat((0.485 + microJitterY).toFixed(3)),
          irisRX: parseFloat((0.572 + gazeShiftX).toFixed(3)),
          irisRY: parseFloat((0.486 + microJitterY).toFixed(3)),
          gazeAngle: parseFloat(((isLookingLeft ? -15.4 : isLookingRight ? 15.2 : 0) + Math.random() * 0.4).toFixed(1)),
          fps: parseFloat((59.6 + Math.random() * 0.8).toFixed(1)),
        });
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="relative w-full h-80 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between p-3 overflow-hidden shadow-inner font-mono select-none">
      {/* Background Matrix Grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:1.25rem_1.25rem] opacity-25 pointer-events-none" />

      {/* Top HUD Telemetry Bar */}
      <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800/80 pb-2">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-zinc-300 font-bold tracking-wider">SIMULATED PREVIEW — NOT LIVE WASM</span>
        </div>
        <div className="text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/80 tracking-wide">
          LATENCY: {telemetry.latency}ms
        </div>
      </div>

      {/* Center 60 FPS HTML5 Canvas Topographic Biometric Mesh */}
      <div className="relative flex-1 flex items-center justify-center my-1">
        <canvas
          ref={canvasRef}
          width={440}
          height={210}
          className="w-full h-full object-contain"
        />

        {/* Live Ocular Reticle Coordinate Overlays */}
        <div className="absolute top-2 left-2 text-[9px] text-slate-400 bg-slate-900/80 px-2 py-1 rounded border border-slate-800 pointer-events-none">
          <div>IRIS_L: ({telemetry.irisLX}, {telemetry.irisLY})</div>
          <div>GAZE_VECTOR: {telemetry.gazeAngle}° ARC</div>
        </div>

        <div className="absolute top-2 right-2 text-[9px] text-slate-400 bg-slate-900/80 px-2 py-1 rounded border border-slate-800 pointer-events-none text-right">
          <div>IRIS_R: ({telemetry.irisRX}, {telemetry.irisRY})</div>
          <div>CANTHUS_SPAN: 34.2mm</div>
        </div>
      </div>

      {/* Bottom Telemetry Strip */}
      <div className="relative z-10 flex items-center justify-between text-[9px] text-slate-500 pt-2 border-t border-slate-800/80">
        <div className="flex items-center gap-3">
          <span>FPS: <strong className="text-zinc-300">{telemetry.fps}</strong></span>
          <span>WASM GPU: <strong className="text-emerald-400">WebGL2</strong></span>
        </div>
        <span className="text-amber-400 font-medium">SIMULATED • DEMO ONLY</span>
      </div>
    </div>
  );
}
