import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        sans: ["var(--font-sans)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        canvas: "var(--bg)",
        surface: "var(--surface)",
        elevated: "var(--elevated)",
        stage: "var(--preview-stage)",
        line: "var(--border)",
        lineStrong: "var(--border-strong)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        btnBg: "var(--btn-bg)",
        btnInk: "var(--btn-ink)",
        trackA: "var(--track-a)",
        trackB: "var(--track-b)",
        ok: "var(--ok)",
        warn: "var(--warn)",
        demo: "var(--demo)",
        danger: "var(--danger)",
      },
    },
  },
  plugins: [],
};

export default config;
