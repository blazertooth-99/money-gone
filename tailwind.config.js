/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: "#0B1120",
          surface: "#111827",
          card: "#1E293B",
          border: "#334155",
          text: "#F8FAFC",
          muted: "#94A3B8",
          accent: "#10B981",
          danger: "#EF4444",
          warn: "#F59E0B",
        },
      },
    },
  },
  plugins: [],
};
