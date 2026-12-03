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
        canvas: "#141414",
        surface: "#1C1C1C",
        elevated: "#242424",
        stroke: "#2C2C2C",
        accent: {
          purple: "#A45CFC",
          orange: "#F44C1C",
          green: "#0CCC84",
          blue: "#1CBCFC",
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
