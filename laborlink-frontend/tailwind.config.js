/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        gov: {
          blue: '#003580',
          lightblue: '#0052A5',
          orange: '#FF6B00',
          green: '#1B7A3E',
          saffron: '#FF9933',
          white: '#FFFFFF',
          gray: '#F5F7FA',
          darkgray: '#6B7280',
          dark: '#1A1A2E',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'gov': '0 2px 8px rgba(0, 53, 128, 0.15)',
        'gov-lg': '0 4px 20px rgba(0, 53, 128, 0.2)',
      }
    },
  },
  plugins: [],
}
