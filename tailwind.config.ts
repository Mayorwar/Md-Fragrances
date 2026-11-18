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
        stone: {
          50: "#FFFDFA", 100: "#F1E7DD", 200: "#E8DDD2", 300: "#D7C6B7", 400: "#B29B88",
          500: "#7A6657", 600: "#655142", 700: "#4A2C17", 800: "#382216", 900: "#2B1A10", 950: "#1D110A",
        },
        gray: {
          50: "#FFFDFA", 100: "#F1E7DD", 200: "#E8DDD2", 300: "#D7C6B7", 400: "#B29B88",
          500: "#7A6657", 600: "#655142", 700: "#4A2C17", 800: "#382216", 900: "#2B1A10", 950: "#1D110A",
        },
        emerald: {
          50: "#EEF3ED", 100: "#DCE7DA", 200: "#C2D4BF", 300: "#A2BE9E", 400: "#7FA17A",
          500: "#688B63", 600: "#557A54", 700: "#466747", 800: "#38533A", 900: "#2D4230",
        },
        green: {
          50: "#EEF3ED", 100: "#DCE7DA", 200: "#C2D4BF", 300: "#A2BE9E", 400: "#7FA17A",
          500: "#688B63", 600: "#557A54", 700: "#466747", 800: "#38533A", 900: "#2D4230",
        },
        red: {
          50: "#F8EEEB", 100: "#EBD5CF", 200: "#D7B4A9", 300: "#C18C7D", 400: "#B87363",
          500: "#A34F45", 600: "#93473E", 700: "#7B3D36", 800: "#63332D", 900: "#4C2925",
        },
        amber: {
          50: "#F7F1E8", 100: "#EEE1CC", 200: "#E1CBA8", 300: "#D0B17E", 400: "#BB945B",
          500: "#A67B3E", 600: "#906A38", 700: "#775933", 800: "#60492D", 900: "#4A3927",
        },
        brand: {
          50: "var(--brand-50)",
          100: "var(--brand-100)",
          200: "var(--brand-200)",
          500: "var(--brand-500)",
          600: "var(--brand-600)",
          700: "var(--brand-700)",
          800: "var(--brand-800)",
          900: "var(--brand-900)",
          DEFAULT: "var(--brand-accent)",
          hover: "var(--brand-hover)",
        },
        surface: {
          subtle: "var(--bg-primary)",
          card: "var(--bg-surface)",
          border: "var(--border-subtle)",
          text: "var(--text-main)",
          muted: "var(--text-muted)",
        },
      },
      fontFamily: {
        sans: ["var(--font-selected, var(--font-inter))", "sans-serif"],
        heading: ["var(--font-selected, var(--font-jakarta))", "sans-serif"],
      },
      boxShadow: {
        clean: "0 1px 3px 0 rgba(74, 44, 23, 0.05), 0 1px 2px 0 rgba(74, 44, 23, 0.03)",
        elevated: "0 10px 25px -5px rgba(74, 44, 23, 0.12), 0 8px 10px -6px rgba(74, 44, 23, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
