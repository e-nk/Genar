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
						purple: '#623CA7',    // Primary Purple
						green: '#D0E76A',     // Primary Green
						blue: '#0F1932',       // Primary Blue
						violet: '#24326B',			//main color even on logo
            white: '#EFF6FF',      //  Background White
            black: '#000000',      // Black
						murrey: '#82204A',
						brandtint50: '#ebeff9',
						brandtint100: '#dce3f4',
						brandtint200: '#b8c7ea',
						brandtint300: '#91a7de',
						brandtint400: '#6e8bd3',
						brandtint500: '#4b6fc9',
						brandtint600: '#3558b1',
						brandtint700: '#2a478d',
						brandtint800: '#20356a',
          },
        },
      },
      fontFamily: {
        // Brand guidelines fonts
        poppins: ['Poppins', 'serif'],  // Primary font
				//garamond: ['Didact Gothic', 'serif'],  // Primary font
      },
    },
  },
  plugins: [
    
  ],
}

export default config