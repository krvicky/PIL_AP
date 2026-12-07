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
      body: ['Calibri', 'Carlito', 'Segoe UI', 'Arial', 'sans-serif'],
      diagram: ['Arial', 'Helvetica Neue', 'Helvetica', 'sans-serif'],
    },
    extend: {
      borderRadius: { bar: '4px', card: '6px', hero: '12px' },
      boxShadow: { float: '0 2px 8px rgba(0,0,0,0.08)' },
    },
  },
  plugins: [],
};
