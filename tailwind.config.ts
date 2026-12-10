import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        canvas: "var(--bg)",
        surface: {
          DEFAULT: "var(--surface)",
          subtle: "var(--surface-2)",
          elevated: "var(--surface-elevated)",
        },
        ink: {
          DEFAULT: "var(--ink)",
          "2": "var(--ink-2)",
          secondary: "var(--ink-2)",
          muted: "var(--ink-muted)",
        },
        hairline: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        pastel: {
          lavender: {
            bg: "var(--tone-lavender-bg)",
            border: "var(--tone-lavender-border)",
            ink: "var(--tone-lavender-ink)",
          },
          mint: {
            bg: "var(--tone-mint-bg)",
            border: "var(--tone-mint-border)",
            ink: "var(--tone-mint-ink)",
          },
          peach: {
            bg: "var(--tone-peach-bg)",
            border: "var(--tone-peach-border)",
            ink: "var(--tone-peach-ink)",
          },
          sky: {
            bg: "var(--tone-sky-bg)",
            border: "var(--tone-sky-border)",
            ink: "var(--tone-sky-ink)",
          },
          rose: {
            bg: "var(--tone-rose-bg)",
            border: "var(--tone-rose-border)",
            ink: "var(--tone-rose-ink)",
          },
          amber: {
            bg: "var(--tone-amber-bg)",
            border: "var(--tone-amber-border)",
            ink: "var(--tone-amber-ink)",
          },
        },
      },
      boxShadow: {
        "soft-sm": "var(--shadow-sheet)",
      },
    },
  },
  plugins: [],
};
export default config;
