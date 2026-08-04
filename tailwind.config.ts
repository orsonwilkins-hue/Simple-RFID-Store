import type { Config } from "tailwindcss";

// SimpleRFID brand palette — see knowledge/brand-guide.md.
// The `brand` scale is centered on Bright Blue #0097f4 so existing brand-600/700
// usages render on-brand automatically; navy/green/blue tokens added for chrome.
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#e9f6fe",
          100: "#cfeafe",
          200: "#a3d8fc",
          300: "#6cc2fa",
          400: "#2aa6f6",
          500: "#0097f4",
          600: "#0097f4",
          700: "#0077cc",
          800: "#015c9e",
          900: "#0a4a7e",
        },
        navy: {
          DEFAULT: "#0d1117",
          card: "#161b22",
          border: "#21262d",
          soft: "#1c2230",
        },
        blue: {
          DEFAULT: "#0097f4",
          hover: "#0077cc",
          deep: "#3858a6",
          light: "#dde8f6",
        },
        green: {
          DEFAULT: "#89da63",
          dark: "#5cb338",
        },
        ink: {
          DEFAULT: "#0d1117",
          muted: "#4b5563",
          subtle: "#9aa3b2",
        },
      },
      fontFamily: {
        sans: ["var(--font-poppins)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(13 17 23 / 0.04), 0 4px 16px -4px rgb(13 17 23 / 0.08)",
        lift: "0 8px 30px -8px rgb(13 17 23 / 0.18)",
        glow: "0 8px 28px -8px rgb(0 151 244 / 0.45)",
      },
      keyframes: {
        orbDrift1: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(40px,30px) scale(1.05)" },
          "66%": { transform: "translate(-20px,50px) scale(0.97)" },
        },
        orbDrift2: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "40%": { transform: "translate(-50px,-30px) scale(1.08)" },
          "70%": { transform: "translate(20px,-50px) scale(0.95)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "orb-1": "orbDrift1 18s ease-in-out infinite",
        "orb-2": "orbDrift2 22s ease-in-out infinite",
        "orb-3": "orbDrift1 26s ease-in-out infinite",
        "fade-up": "fadeUp 0.6s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
