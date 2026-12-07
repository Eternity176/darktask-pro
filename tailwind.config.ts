import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#16171A",
        sidebar: "#1B1D21",
        surface: "#22252A",
        elevated: "#2A2D34",
        stroke: "#30343D",
        accent: {
          purple: "#8B5CF6",
          indigo: "#4F6BFF",
          orange: "#F59E0B",
          coral: "#EF4444",
          green: "#22C55E",
          blue: "#38BDF8",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
