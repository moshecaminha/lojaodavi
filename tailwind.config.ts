import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#0E2354", 900: "#0A1A40", 800: "#0E2354", 700: "#16306E", 600: "#1F3F8C", 100: "#E6ECF8" },
        sun: { DEFAULT: "#FFC20E", 600: "#E5A800", 300: "#FFDA66", 100: "#FFF4CC" },
        ink: "#13203D",
      },
      fontFamily: {
        display: ["Baloo 2", "Fredoka", "system-ui", "sans-serif"],
        sans: ["Nunito", "system-ui", "sans-serif"],
      },
      boxShadow: { card: "0 2px 10px rgba(14,35,84,0.08)", pop: "0 8px 24px rgba(14,35,84,0.18)" },
    },
  },
  plugins: [],
} satisfies Config;
