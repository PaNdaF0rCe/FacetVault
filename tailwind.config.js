/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Every whole-percent step, so classes like border-white/8 compile
      opacity: Object.fromEntries(Array.from({ length: 101 }, (_, n) => [n, String(n / 100)])),
      // Navy & Gold palette: navy #0D1B2A, ocean #1B365D,
      // antique gold #C99A47, champagne #E6C17A, ivory #F5EBDD
      colors: {
        // `white` and `amber` are remapped so existing utilities follow the palette
        white: "#F5EBDD",
        amber: {
          50: "#FCF7EE",
          100: "#F8EBD0",
          200: "#F0D9A8",
          300: "#E6C17A", // champagne gold
          400: "#C99A47", // antique gold
          500: "#B08436",
          600: "#8F6A2A",
          700: "#6E511F",
          800: "#4D3915",
          900: "#33260E",
        },
        champagne: {
          50: "#FCF7EE",
          100: "#F8EBD0",
          200: "#F0D9A8",
          300: "#E6C17A", // champagne gold
          400: "#C99A47", // antique gold
          500: "#B08436",
          600: "#8F6A2A",
          700: "#6E511F",
          800: "#4D3915",
          900: "#33260E",
        },
        obsidian: {
          900: "#0D1B2A",
          800: "#112338",
          700: "#162B47",
          600: "#1B365D",
        },
        sapphire: {
          400: "#E6C17A",
          500: "#2A4A75",
          600: "#1B365D",
          700: "#152A48",
        },
        ivory: "#F5EBDD",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        display: [
          '"Cormorant Garamond"',
          '"Playfair Display"',
          "ui-serif",
          "Georgia",
          "serif",
        ],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: {
        eyebrow: "0.34em",
        wider2: "0.24em",
      },
      boxShadow: {
        "lux-soft": "0 12px 36px rgba(0,0,0,0.16)",
        "lux-elevated": "0 22px 58px rgba(0,0,0,0.32)",
        "lux-hero": "0 30px 80px rgba(0,0,0,0.42)",
        "lux-glow":
          "0 10px 30px rgba(201,154,71,0.18), 0 0 0 1px rgba(201,154,71,0.18)",
        "lux-ring": "0 0 0 3px rgba(201,154,71,0.12)",
      },
      backgroundImage: {
        "lux-radial":
          "radial-gradient(circle at 20% 10%, rgba(201,154,71,0.05), transparent 42%), radial-gradient(circle at 80% 90%, rgba(27,54,93,0.55), transparent 52%)",
        "lux-gold":
          "linear-gradient(135deg, #F0D9A8 0%, #E6C17A 45%, #C99A47 100%)",
        "lux-rule":
          "linear-gradient(to right, transparent, rgba(201,154,71,0.45), transparent)",
        "lux-card":
          "linear-gradient(180deg, rgba(22,43,71,0.78), rgba(17,35,56,0.92))",
      },
      keyframes: {
        "lux-shimmer": {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "lux-fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "lux-pulse-ring": {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "lux-shimmer": "lux-shimmer 3.2s linear infinite",
        "lux-fade-up": "lux-fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both",
        "lux-pulse-ring": "lux-pulse-ring 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
