/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          50: '#f5f8ff',
          100: '#e6eefc',
          200: '#c7def6',
          300: '#9fc9ee',
          400: '#6eaee6',
          500: '#3b8fe0',
          600: '#2f6fc4',
          700: '#23539a',
          800: '#183a6b',
          900: '#0f2747'
        },
        accent: {
          500: '#ff7a59'
        },
        muted: {
          100: '#f6f7f9',
          300: '#e6e9ee',
          500: '#9aa3b2'
        }
      }
    },
  },
  plugins: [],
}
