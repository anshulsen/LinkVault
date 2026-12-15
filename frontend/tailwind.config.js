/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#20221f',
        muted: '#72756f',
        canvas: '#f7f8f5',
        line: '#e7e9e3',
        accent: '#486b53',
        'accent-soft': '#e9f0e9',
      },
      boxShadow: {
        card: '0 8px 28px rgba(32, 34, 31, 0.045)',
      },
    },
  },
  plugins: [],
};
