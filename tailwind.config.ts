import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2563eb',
          foreground: '#ffffff'
        },
        surface: '#0f172a',
        'surface-light': '#1e293b',
        accent: '#38bdf8'
      },
      boxShadow: {
        soft: '0 10px 40px rgba(15, 23, 42, 0.25)'
      }
    }
  },
  plugins: []
};

export default config;
