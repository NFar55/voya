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
        /* ── Brand palette (from designs) ── */
        brand: {
          50: "#FAF5F0",
          100: "#F0E6DA",
          200: "#DECCB5",
          300: "#C4A882",
          400: "#A07850",
          500: "#8B5E3C", // Primary terracotta / sienna
          600: "#7A4F30",
          700: "#6B4228",
          800: "#5A3620",
          900: "#3D2415",
        },

        /* ── Surface & background ── */
        surface: {
          DEFAULT: "#FFFFFF",
          raised: "#FDFCFB",
          page: "#FAF8F5", // Warm off-white parchment
          muted: "#F5F0EB", // Chat panel / blush background
        },

        /* ── Neutral warm grays ── */
        warm: {
          50: "#F7F5F3",
          100: "#EFECE8",
          200: "#E8E4DF",
          300: "#D5CFC8",
          400: "#B5AEA5",
          500: "#8A8580",
          600: "#6B6660",
          700: "#4D4945",
          800: "#3A3734",
          900: "#2D2A26",
        },

        /* ── Semantic ── */
        background: "var(--background)",
        foreground: "var(--foreground)",
      },

      fontFamily: {
        serif: ["var(--font-playfair)", "Playfair Display", "Georgia", "serif"],
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },

      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },

      letterSpacing: {
        "editorial": "0.12em",
      },

      boxShadow: {
        "card": "0 1px 3px 0 rgba(45, 42, 38, 0.06), 0 1px 2px -1px rgba(45, 42, 38, 0.04)",
        "card-hover": "0 4px 12px 0 rgba(45, 42, 38, 0.08), 0 2px 4px -2px rgba(45, 42, 38, 0.04)",
        "panel": "1px 0 4px 0 rgba(45, 42, 38, 0.04)",
      },

      borderRadius: {
        "xl": "0.875rem",
        "2xl": "1rem",
      },

      animation: {
        "fade-in": "fadeIn 0.3s ease-out",
        "slide-in-right": "slideInRight 0.3s ease-out",
        "slide-in-left": "slideInLeft 0.25s ease-out",
      },

      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideInRight: {
          "0%": { opacity: "0", transform: "translateX(12px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        slideInLeft: {
          "0%": { opacity: "0", transform: "translateX(-12px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
