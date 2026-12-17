import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0F172A", soft: "#475569", muted: "#94A3B8" },
        surface: { soft: "#F8FAFC", line: "#E2E8F0" },
        brand: {
          indigo: "#4F46E5",
          violet: "#7C3AED",
          blue: "#2563EB",
          soft: "#EEF2FF",
        },
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #4F46E5 0%, #7C3AED 60%, #2563EB 100%)",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -12px rgba(15,23,42,0.12)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
      },
    },
  },
  plugins: [],
};

export default config;
