module.exports = {
  mode: 'jit',
  purge: [
    './src/**/*.{js,jsx,ts,tsx}',
    './public/index.html',
  ],
  theme: {
    extend: {
      colors: {
        shop: {
          dark: '#111827',
          orange: '#FF6B35',
          purple: '#7C3AED',
        },
      },
    },
  },
  plugins: [],
}
