/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        admin: {
          blue: '#0d6efd',
          navy: '#1f2937',
          ink: '#212529',
          canvas: '#f4f6f9',
        },
      },
      boxShadow: {
        panel: '0 1px 2px rgba(15, 23, 42, 0.05), 0 1px 6px rgba(15, 23, 42, 0.03)',
      },
    },
  },
  plugins: [],
}
