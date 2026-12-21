import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        sm: "1.25rem",
        md: "1.5rem",
        lg: "2rem",
      },
      screens: { "2xl": "1400px" },
    },
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Cormorant Garamond", "serif"],
        sans: ["var(--font-sans)", "Inter", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        // The owner-approved section colours (home grid, cream sections, reviews, phone menu).
        cream: "#f5f0e8",
        espresso: "#46291f",
        // The footer's own background. Its small text is #eadccd or lighter, so
        // this can't go much lighter than #626262 and keep 4.5:1.
        footer: "#2b1c17",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        rose: {
          50: "#fbf6f4",
          100: "#f3e6e0",
          200: "#e9cdc1",
          300: "#daab97",
          400: "#c98876",
          500: "#b07060",
          600: "#955a4d",
          700: "#7a4a40",
          800: "#5f3b34",
          900: "#4a2e29",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        // Storefront corners: photos, buttons and panels.
        edge: "2px",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        // Hero text entrance: whole lines fade and rise (no clipping masks).
        "fade-rise": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        // Slow hero zoom ("Ken Burns").
        kenburns: {
          from: { transform: "scale(1)" },
          to: { transform: "scale(1.08)" },
        },
        // Hero slide timer: the bar fills, then the slider moves on.
        "hero-progress": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
        // Infinite review marquee: the track holds the cards twice plus a trailing
        // gap (pr), so shifting by exactly half lands the copy where the original began.
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.4s ease-out",
        shimmer: "shimmer 1.5s infinite",
        "fade-rise": "fade-rise 0.8s cubic-bezier(0.22, 0.61, 0.36, 1) both",
        kenburns: "kenburns 9s ease-out forwards",
        "hero-progress": "hero-progress 6s linear forwards",
        marquee: "marquee var(--duration, 60s) linear infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
