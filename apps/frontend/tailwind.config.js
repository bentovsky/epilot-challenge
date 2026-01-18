/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'btc-orange': '#F7931A',
        'btc-dark': '#1A1A2E',
        'btc-darker': '#0F0F1A',
        'win': '#22C55E',
        'lose': '#EF4444',
      },
    },
  },
  plugins: [],
}
