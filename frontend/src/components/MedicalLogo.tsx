import React from "react";

interface MedicalLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function MedicalLogo({ className = "", size = "md" }: MedicalLogoProps) {
  const iconSizes = {
    sm: "w-7 h-7",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };

  const textSizes = {
    sm: "text-sm",
    md: "text-[17px]",
    lg: "text-xl",
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Mayo Clinic-Inspired Triple-Shield Clinical Emblem in Canary Yellow */}
      <div className={`${iconSizes[size]} text-[#ecc94b] flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 32 32" fill="none" className="w-full h-full" stroke="currentColor">
          {/* Upper Left Shield */}
          <path
            d="M 4 4 H 16 V 12 C 16 17.5 10 21.5 10 21.5 C 10 21.5 4 17.5 4 12 Z"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Upper Right Shield */}
          <path
            d="M 16 4 H 28 V 12 C 28 17.5 22 21.5 22 21.5 C 22 21.5 16 17.5 16 12 Z"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Center Overlapping Shield with Deep Slate Knockout */}
          <path
            d="M 10 10 H 22 V 18 C 22 24.5 16 28.5 16 28.5 C 16 28.5 10 24.5 10 18 Z"
            fill="#1a1f26"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle Ocular / Clinical Aperture dot in center */}
          <circle cx="16" cy="17" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </div>

      {/* Authoritative Institutional Typography */}
      <span className={`font-extrabold tracking-[-0.02em] text-[#e2e8f0] font-sans ${textSizes[size]}`}>
        OCULUPI
      </span>
    </div>
  );
}
