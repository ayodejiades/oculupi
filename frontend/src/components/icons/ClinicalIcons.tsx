import React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Bespoke Precision Clinical SVG Iconography
 * 100% custom-crafted for Oculupi.
 * Zero dependency on Lucide React.
 */

// 1. Clinical Diagnostic Note (Stethoscope + Rx document crosshair)
export const IconDiagnosticNote = ({ className = "w-4 h-4", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M4.5 3v5a4.5 4.5 0 0 0 9 0V3M18 10a3 3 0 1 1-6 0M9 12.5V17a5 5 0 0 0 10 0v-2" />
    <circle cx="18" cy="10" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

// 2. Precision Arrow Right
export const IconArrowRight = ({ className = "w-4 h-4", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// 3. Precision Arrow Up Right
export const IconArrowUpRight = ({ className = "w-4 h-4", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M7 17L17 7M7 7h10v10" />
  </svg>
);

// 4. Clinical Verification Tick (Circle + Check)
export const IconCheckCircle = ({ className = "w-3.5 h-3.5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <circle cx="12" cy="12" r="9" strokeWidth="2" />
    <path d="M8.5 12.5l2.5 2.5 5-5" />
  </svg>
);

// 5. Clinical Verification Tick (Flat Check)
export const IconCheck = ({ className = "w-3.5 h-3.5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M5 13l4 4L19 7" />
  </svg>
);

// 6. Security Enclave / Head-Pose Lock
export const IconEnclaveLock = ({ className = "w-5 h-5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <rect x="4" y="10" width="16" height="11" rx="2" strokeWidth="2" />
    <path d="M8 10V7a4 4 0 1 1 8 0v3" />
    <circle cx="12" cy="15.5" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

// 7. Ocular 30° Arc Reticle with Crosshairs
export const IconOcularReticle = ({ className = "w-5 h-5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <circle cx="12" cy="12" r="9" strokeWidth="1.8" strokeDasharray="3 3" />
    <circle cx="12" cy="12" r="4" strokeWidth="2" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeWidth="2" />
  </svg>
);

// 8. 60 FPS WebAssembly Silicon Microchip
export const IconWasmChip = ({ className = "w-5 h-5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <rect x="5" y="5" width="14" height="14" rx="2" strokeWidth="2" />
    <rect x="9" y="9" width="6" height="6" strokeWidth="1.5" />
    <path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4" strokeWidth="1.5" />
  </svg>
);

// 9. Gemini AI Neural Sentinel / Diamond Prism
export const IconGeminiNeural = ({ className = "w-5 h-5", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9L12 2Z" strokeWidth="2" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

// 10. Medical Partner Shield
export const IconMedicalShield = ({ className = "w-3 h-3", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M12 2L4 6v6c0 5.5 3.8 10.7 8 12 4.2-1.3 8-6.5 8-12V6l-8-4z" />
    <path d="M9 12l2 2 4-4" strokeWidth="2.2" />
  </svg>
);

// 11. Clinical Standard / Protocol Badge
export const IconProtocolBadge = ({ className = "w-3 h-3", ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <circle cx="12" cy="9" r="6" strokeWidth="2" />
    <path d="M8.5 14.5L7 22l5-3 5 3-1.5-7.5" strokeWidth="1.8" />
  </svg>
);
