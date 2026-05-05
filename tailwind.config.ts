import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        yellow: { neon: '#F5E642' },
        magenta: { neon: '#FF2D9B' },
        cyan: { neon: '#00F5FF' },
        bg: {
          base: '#0a0a0f',
          2: '#0f0f1a',
          3: '#141428',
        },
      },
      fontFamily: {
        mono: ['"Space Mono"', 'monospace'],
        sans: ['Syne', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
export default config
