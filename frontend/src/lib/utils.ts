import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLatency(ms: number): string {
  return `${ms.toFixed(1)} ms`;
}

export function getStatusColor(status: string) {
  switch (status?.toUpperCase()) {
    case "NORMAL":
      return {
        bg: "bg-emerald-500/10",
        border: "border-emerald-500/30",
        text: "text-emerald-400",
        dot: "bg-emerald-400",
        badge: "NORMAL RECOVERY TRAJECTORY",
      };
    case "ELEVATED":
      return {
        bg: "bg-amber-500/10",
        border: "border-amber-500/30",
        text: "text-amber-400",
        dot: "bg-amber-400",
        badge: "ELEVATED SACCADIC DELAY",
      };
    case "SEVERE":
      return {
        bg: "bg-rose-500/10",
        border: "border-rose-500/30",
        text: "text-rose-400",
        dot: "bg-rose-400",
        badge: "ACUTE VESTIBULAR DYSFUNCTION",
      };
    default:
      return {
        bg: "bg-slate-800/40",
        border: "border-slate-700",
        text: "text-slate-400",
        dot: "bg-slate-400",
        badge: "INITIAL BASELINE",
      };
  }
}
