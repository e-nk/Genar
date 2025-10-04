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
          // Primary colors
          primary: {
            blue: '#0F1932',       // Primary Blue
						violet: '#24326B',			//main color even on logo
            white: '#EFF6FF',      //  Background White
            black: '#000000',      // Black
          },
        },
      },
      fontFamily: {
        // Brand guidelines fonts
        poppins: ['Poppins', 'serif'],  // Primary font
      },
    },
  },
  plugins: [
    
  ],
}

export default config