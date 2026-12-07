/** @type {import('tailwindcss').Config} */
// Tokens copied verbatim from TIGER_DESIGN_GUIDE.md §8.2. Do not add other colours.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class', // never toggled: the brand is light-only
  theme: {
    // Replace (not extend) the colour palette so Tailwind default blue/indigo cannot be used.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      black: '#000000',
      ta: {
        orange: '#F7901D', 'orange-deep': '#FE5304', 'orange-light': '#F9B66B',
        peach: '#FABC75', tint: '#FDE9D2', 'tint-2': '#FEF5EC', brown: '#683C0C',
        charcoal: '#4F4F4F',
        grey: { 50:'#F5F5F5',100:'#F2F2F2',150:'#EBEBEB',200:'#D9D9D9',300:'#D3D3D3',
                400:'#B9B9B9',500:'#AEAEAF',600:'#959595',700:'#595959' },
        agent: '#C4FEE8', hitl: '#FFF2CC', manual: '#D3D3D3',
        green: '#05C97F', yellow: '#FFBE02',
      },
    },
    fontFamily: {
      display: ['Poppins', 'Segoe UI', 'sans-serif'],
      // Deviation from the guide (approved 2026-12): Calibri/Carlito read poorly on screen.
      body: ['"IBM Plex Sans"', 'Segoe UI', 'Arial', 'sans-serif'],
      mono: ['"IBM Plex Mono"', 'Consolas', 'monospace'],
      diagram: ['Arial', 'Helvetica Neue', 'Helvetica', 'sans-serif'],
    },
    // Named type scale in rem; the root size is fluid (15px at 1440 wide, 17px at 1920), see index.css.
    // [size, line-height] — px values below are at a 16px root; multiply by 0.94 at 1440 and 1.06 at 1920.
    fontSize: {
      caption: ['0.8125rem', { lineHeight: '1.125rem' }], // 13 / 18
      sm: ['0.875rem', { lineHeight: '1.25rem' }],        // 14 / 20
      base: ['0.9375rem', { lineHeight: '1.375rem' }],    // 15 / 22
      md: ['1.0625rem', { lineHeight: '1.5rem' }],        // 17 / 24
      lg: ['1.625rem', { lineHeight: '2rem' }],           // 26 / 32
      xl: ['1.875rem', { lineHeight: '2.25rem' }],        // 30 / 36
      '2xl': ['2.125rem', { lineHeight: '2.5rem' }],      // 34 / 40
      display: ['3rem', { lineHeight: '3.5rem' }],        // 48 / 56
    },
    extend: {
      borderRadius: { bar: '6px', card: '10px', hero: '12px' },
      boxShadow: { float: '0 4px 16px rgba(0,0,0,0.08)', card: '0 1px 2px rgba(0,0,0,0.04)' },
    },
  },
  plugins: [],
};
