/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8ff", 100: "#d9eeff", 200: "#bce2ff", 300: "#8ed0ff",
          400: "#59b4ff", 500: "#3393ff", 600: "#1b73f5", 700: "#145ce1",
          800: "#174ab6", 900: "#19418f", 950: "#142957",
        },
        jarvis: {
          bg: "#060a14",
          surface: "#0b1220",
          panel: "#0f1a2e",
          border: "#1a2a44",
          cyan: "#00e5ff",
          "cyan-dim": "#008ba0",
          blue: "#1b8fff",
          green: "#22c55e",
          amber: "#f59e0b",
          red: "#ef4444",
          muted: "#5a6b8a",
          text: "#c8d6e8",
          "text-dim": "#7a8ba8",
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
        display: ['"Outfit"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 10px 40px -12px rgba(15, 23, 42, 0.18)",
        glow: "0 0 20px rgba(0, 229, 255, 0.3), 0 0 40px rgba(0, 229, 255, 0.1)",
        "glow-sm": "0 0 12px rgba(0, 229, 255, 0.2)",
        "glow-green": "0 0 12px rgba(34, 197, 94, 0.4)",
      },
      keyframes: {
        "fade-in": { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        pulseSoft: { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0.55" } },
        "spin-slow": { "0%": { transform: "rotate(0deg)" }, "100%": { transform: "rotate(360deg)" } },
        "spin-reverse": { "0%": { transform: "rotate(360deg)" }, "100%": { transform: "rotate(0deg)" } },
        "pulse-ring": { "0%": { transform: "scale(1)", opacity: "0.6" }, "100%": { transform: "scale(1.8)", opacity: "0" } },
        "glow-pulse": { "0%, 100%": { opacity: "0.4", filter: "blur(8px)" }, "50%": { opacity: "0.8", filter: "blur(12px)" } },
        wave: { "0%, 100%": { transform: "scaleY(0.3)" }, "50%": { transform: "scaleY(1)" } },
        "slide-in": { "0%": { opacity: "0", transform: "translateX(-12px)" }, "100%": { opacity: "1", transform: "translateX(0)" } },
      },
      animation: {
        "fade-in": "fade-in 0.35s ease-out",
        "pulse-soft": "pulseSoft 1.6s ease-in-out infinite",
        "spin-slow": "spin-slow 8s linear infinite",
        "spin-reverse": "spin-reverse 6s linear infinite",
        "pulse-ring": "pulse-ring 2s ease-out infinite",
        "glow-pulse": "glow-pulse 3s ease-in-out infinite",
        wave: "wave 0.8s ease-in-out infinite",
        "slide-in": "slide-in 0.3s ease-out",
      },
    },
  },
  plugins: [],
};
