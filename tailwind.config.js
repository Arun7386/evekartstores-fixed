/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#6C47FF',
          coral: '#FF5A4E',
          teal: '#00C9A7',
          gold: '#FFB800',
        },
      },
    },
  },
  plugins: [],
}
