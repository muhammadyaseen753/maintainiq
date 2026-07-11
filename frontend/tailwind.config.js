/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dbe6fe',
          200: '#bfd2fe',
          300: '#93b3fd',
          400: '#608bfa',
          500: '#3b66f5',
          600: '#2547e9',
          700: '#1f37d4',
          800: '#202fab',
          900: '#202d87',
        },
      },
    },
  },
  plugins: [],
};
