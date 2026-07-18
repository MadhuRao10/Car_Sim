/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Orbitron', 'Titillium Web', 'Rajdhani', 'sans-serif'],
        sans: ['Titillium Web', 'Rajdhani', 'Orbitron', 'sans-serif'],
      },
      colors: {
        gauge: {
          safe: '#22c55e',
          warn: '#eab308',
          red: '#ef4444',
        },
      },
      boxShadow: {
        pedal: '0 8px 0 #991b1b, 0 12px 24px rgba(0,0,0,0.45)',
        'pedal-active': '0 2px 0 #991b1b, 0 4px 12px rgba(239,68,68,0.5)',
      },
    },
  },
  plugins: [],
};
