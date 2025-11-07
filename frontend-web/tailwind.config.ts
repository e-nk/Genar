import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // School colors namespace
        school: {
          // Primary colors - Purple-based palette
          primary: {
            purple: '#623CA7',     // PRIMARY - Main brand color
            green: '#D0E76A',      // ACCENT - Highlights and success
            navy: '#1E293B',       // SECONDARY - Professional text
            violet: '#7C3AED',     // Alternative purple shade
            slate: '#475569',      // Subheadings
            gray: '#64748B',       // Body text
            
            // Legacy support (keep for backward compatibility)
            blue: '#1E293B',       // Now maps to navy
            white: '#EFF6FF',      // Background white
            black: '#1E293B',      // Maps to navy
            
            // Brand tints (purple-based)
            brandtint50: '#F5F3FF',
            brandtint100: '#EDE9FE',
            brandtint200: '#DDD6FE',
            brandtint300: '#C4B5FD',
            brandtint400: '#A78BFA',
            brandtint500: '#623CA7',  // Main purple
            brandtint600: '#5B21B6',
            brandtint700: '#4C1D95',
            brandtint800: '#2E1065',
          },
        },
      },
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],  // Primary font
				//garamond: ['Didact Gothic', 'serif'],  // Primary font
      },
    },
  },
  plugins: [],
}

export default config