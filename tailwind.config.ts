import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#d3e8ff",
          200: "#a6d0ff",
          300: "#75b5ff",
          400: "#3a90ff",
          500: "#0f6df2",
          600: "#0756c4",
          700: "#0646a0",
          800: "#083a80",
          900: "#0b3168"
        }
      }
    }
  },
  plugins: []
};

export default config;
