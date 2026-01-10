import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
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
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        // Custom semantic colors
        ocean: {
          50: "hsl(199 89% 95%)",
          100: "hsl(199 89% 90%)",
          200: "hsl(199 89% 80%)",
          300: "hsl(199 89% 65%)",
          400: "hsl(199 89% 55%)",
          500: "hsl(199 89% 48%)",
          600: "hsl(199 89% 40%)",
          700: "hsl(199 89% 32%)",
          800: "hsl(199 89% 24%)",
          900: "hsl(199 89% 16%)",
        },
        teal: {
          50: "hsl(168 76% 95%)",
          100: "hsl(168 76% 90%)",
          200: "hsl(168 76% 80%)",
          300: "hsl(168 76% 65%)",
          400: "hsl(168 76% 52%)",
          500: "hsl(168 76% 42%)",
          600: "hsl(168 76% 35%)",
          700: "hsl(168 76% 28%)",
          800: "hsl(168 76% 20%)",
          900: "hsl(168 76% 12%)",
        },
        purple: {
          400: "hsl(280 80% 60%)",
          500: "hsl(280 80% 50%)",
        },
          300: "hsl(168 76% 65%)",
          400: "hsl(168 76% 52%)",
          500: "hsl(168 76% 42%)",
          600: "hsl(168 76% 35%)",
          700: "hsl(168 76% 28%)",
          800: "hsl(168 76% 20%)",
          900: "hsl(168 76% 12%)",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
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
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "particle-float": {
          "0%, 100%": { transform: "translate(0, 0) rotate(0deg)", opacity: "0.3" },
          "25%": { transform: "translate(10px, -30px) rotate(90deg)", opacity: "0.8" },
          "50%": { transform: "translate(-5px, -60px) rotate(180deg)", opacity: "0.5" },
          "75%": { transform: "translate(15px, -30px) rotate(270deg)", opacity: "0.8" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        shimmer: "shimmer 2s linear infinite",
        "particle-float": "particle-float 8s ease-in-out infinite",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-pattern": "linear-gradient(135deg, hsl(var(--gradient-start)) 0%, hsl(var(--gradient-mid)) 50%, hsl(var(--gradient-end)) 100%)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
