/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: { colors: { ink: '#101a34', muted: '#77819a', canvas: '#f6f7fb', brand: '#4f63ef' }, boxShadow: { card: '0 8px 28px rgba(24, 39, 75, .045)' } } },
  plugins: [],
}
