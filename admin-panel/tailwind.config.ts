import type { Config } from 'tailwindcss';

// Exact reference palette: Light Sea Green (#22A5B3), Police Blue (#254769),
// Soft Ice Blue (#EAF4FA), and Sunburst Yellow CTA (#EFE01E).
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#102438', 900: '#1A344E', 800: '#254769', 700: '#254769', 600: '#355D85' },
        aqua: { 50: '#EAF8FA', 300: '#6AD7E1', 400: '#3DC2CF', 500: '#22A5B3', 600: '#1B8B97', 700: '#146E78' },
        ice: { 50: '#F5FAFD', 100: '#EAF4FA', 200: '#D4E9F5' },
        sand: { 50: '#F6FAFC' },
        sun: { 400: '#F5E847', 500: '#EFE01E', 600: '#DEC910' },
        coral: { 500: '#D94A2B', 600: '#BF3E22' },
        ink: { 900: '#162C42', 600: '#4B6075', 400: '#7C8F9F' },
      },
      fontFamily: {
        display: ['"Montserrat Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 6px rgba(37,71,105,.06), 0 10px 28px -12px rgba(37,71,105,.16)',
        lift: '0 4px 12px rgba(37,71,105,.10), 0 22px 44px -14px rgba(16,36,56,.26)',
        popover: '0 12px 36px rgba(16,36,56,.22), 0 2px 8px rgba(16,36,56,.08)',
      },
      borderRadius: { xl2: '1.5rem', bento: '1.75rem' },
    },
  },
  plugins: [],
};
export default config;
