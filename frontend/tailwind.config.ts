import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "media",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        ink: "#0b1220",
        paper: "#fdfcfa",
        "paper-2": "#f8f7f4",
        emerald: {
          50: "#ecfdf5",
          500: "#0eb485",
          600: "#0a7a5c",
          700: "#065f46",
        },
        clinical: {
          dark: "#0b1220",
          surface: "#0f172a",
          border: "#1e293b",
          neon: "#0eb485",
          neonGlow: "#10b981",
          warning: "#f59e0b",
          danger: "#ef4444",
          muted: "#94a3b8",
        },
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "JetBrains Mono", "monospace"],
        display: ["var(--font-outfit)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        "neon": "0 0 20px -2px rgba(52, 211, 153, 0.4)",
        "neon-lg": "0 0 35px -3px rgba(52, 211, 153, 0.6)",
      },
    },
  },
  plugins: [],
};
export default config;
