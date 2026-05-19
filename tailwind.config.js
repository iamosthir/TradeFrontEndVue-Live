import primeui from 'tailwindcss-primeui'

export default {
  darkMode: 'selector',
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'bg-success': '#57b846',
      },
      backgroundColor: {
        success: '#57b846',
      },
    },
  },
  plugins: [primeui],
}
