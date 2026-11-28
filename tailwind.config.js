/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Naaraf brand blues (light → dark)
        ice: "#DFF2FF",
        sky: "#A3D5FF",
        azure: "#75BFEC",
        cornflower: "#6F9CDE",
        periwinkle: "#6879D0",

        // Dark navy bases, derived from the periwinkle hue so white text
        // sits on a background that reads as part of the same family.
        deep: "#2d386f",       // page background
        navy: "#1E2852",       // raised surfaces (footer, contact panel)
        ink: "#0B1029",        // near-black (shutter, deepest shade)

        // Complementary warm accents (orange sits opposite blue on the wheel)
        accent: {
          DEFAULT: "#FFB45E",  // amber — eyebrows, highlights, dots, icons
          strong: "#F28C4B",   // apricot — primary CTA buttons (navy text)
          hover: "#E0743A",    // CTA hover
        },

        // Aliases used by legacy components
        primary: "#131B39",
        background: "#DFF2FF",
        dark: "#0B1029",
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'serif'],
        drama: ['"Playfair Display"', 'serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      letterSpacing: {
        'figma-display': '6.4px',
        'figma-title': '4.5px',
      },
    },
  },
  plugins: [],
}
