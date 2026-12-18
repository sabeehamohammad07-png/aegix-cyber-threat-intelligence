import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/features/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        aegix: {
          bg: "#080D19",
          surface: "#0D1525",
          card: "#111C2E",
          elevated: "#162339",
          border: "#1E2D45",
          blue: "#3478F6",
          cyan: "#25C9E8",
          success: "#20C997",
          warning: "#F4B942",
          danger: "#F05252",
          text: "#F5F7FC",
          muted: "#9AA9BF",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        panel: "0 10px 30px -12px rgba(2, 6, 18, 0.75)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
