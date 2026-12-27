import type { Config } from 'tailwindcss';

import { colors, radii } from './constants/theme';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  // NativeWind's web runtime needs 'class'. The app is light only for now.
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors,
      borderRadius: radii,
    },
  },
} satisfies Config;
