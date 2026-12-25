/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#12151b', panel: '#1b2029', raised: '#272e3a', line: '#343d4c',
        cream: '#ece6da', dim: '#a9afbb',
        coral: '#f0896a', coralDeep: '#e0764f', mint: '#86cfae', butter: '#edc77f', iris: '#8b8fe0',
      },
      fontFamily: { sans: ['ui-rounded', 'SF Pro Rounded', '-apple-system', 'BlinkMacSystemFont', 'Nunito', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
