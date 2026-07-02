// Color theme registry for the user-selectable brand themes.
//
// Each theme defines:
//   - palette: the BRAND/accent color (primary). Drives Tailwind `primary-*`
//     utilities and PrimeVue's primary via updatePrimaryPalette.
//   - surface: a TINTED DARK neutral ramp. Drives Tailwind `surface-*`
//     utilities (backgrounds, borders, text) and PrimeVue's surface via
//     updateSurfacePalette. This is what makes the whole background shift hue
//     per theme (Blue -> cool slate, Amber -> warm charcoal, etc.) while the
//     UI stays dark.
//
// Both maps drive CSS variables on <html> (see stores/theme.js + tailwind.config.js).
//
// IMPORTANT: Themes only affect BRAND + NEUTRAL surface colors. Semantic
// colors — buy=green / sell=red, profit/loss, success/error toasts, status
// indicators — are intentionally NOT part of this system and stay conventional
// across every theme.

export const DEFAULT_THEME = 'blue'

export const themes = {
  blue: {
    key: 'blue',
    label: 'Blue',
    swatch: '#3b82f6',
    palette: {
      50: '#eff6ff',
      100: '#dbeafe',
      200: '#bfdbfe',
      300: '#93c5fd',
      400: '#60a5fa',
      500: '#3b82f6',
      600: '#2563eb',
      700: '#1d4ed8',
      800: '#1e40af',
      900: '#1e3a8a',
      950: '#172554',
    },
    // Cool blue-gray (Tailwind "slate")
    surface: {
      50: '#f8fafc',
      100: '#f1f5f9',
      200: '#e2e8f0',
      300: '#cbd5e1',
      400: '#94a3b8',
      500: '#64748b',
      600: '#475569',
      700: '#334155',
      800: '#1e293b',
      900: '#0f172a',
      950: '#020617',
    },
  },
  green: {
    key: 'green',
    label: 'Green',
    swatch: '#22c55e',
    palette: {
      50: '#f0fdf4',
      100: '#dcfce7',
      200: '#bbf7d0',
      300: '#86efac',
      400: '#4ade80',
      500: '#22c55e',
      600: '#16a34a',
      700: '#15803d',
      800: '#166534',
      900: '#14532d',
      950: '#052e16',
    },
    // Desaturated green-gray
    surface: {
      50: '#f3f7f4',
      100: '#e6f0e9',
      200: '#c9ddcf',
      300: '#a4c2ad',
      400: '#6f9a7e',
      500: '#4c7359',
      600: '#345441',
      700: '#243a2c',
      800: '#15281c',
      900: '#0d1f15',
      950: '#061309',
    },
  },
  purple: {
    key: 'purple',
    label: 'Purple',
    swatch: '#8b5cf6',
    palette: {
      50: '#f5f3ff',
      100: '#ede9fe',
      200: '#ddd6fe',
      300: '#c4b5fd',
      400: '#a78bfa',
      500: '#8b5cf6',
      600: '#7c3aed',
      700: '#6d28d9',
      800: '#5b21b6',
      900: '#4c1d95',
      950: '#2e1065',
    },
    // Violet-tinted charcoal
    surface: {
      50: '#f7f6fb',
      100: '#eeeaf6',
      200: '#d9d2e8',
      300: '#b8acd0',
      400: '#8d7eaa',
      500: '#6a5b88',
      600: '#4e4068',
      700: '#382d4e',
      800: '#261d38',
      900: '#181029',
      950: '#0e0819',
    },
  },
  teal: {
    key: 'teal',
    label: 'Teal',
    swatch: '#14b8a6',
    palette: {
      50: '#f0fdfa',
      100: '#ccfbf1',
      200: '#99f6e4',
      300: '#5eead4',
      400: '#2dd4bf',
      500: '#14b8a6',
      600: '#0d9488',
      700: '#0f766e',
      800: '#115e59',
      900: '#134e4a',
      950: '#042f2e',
    },
    // Teal-tinted dark
    surface: {
      50: '#f2f8f7',
      100: '#e3f0ee',
      200: '#c4ddd9',
      300: '#9bc2bc',
      400: '#659a92',
      500: '#43736c',
      600: '#2d544e',
      700: '#1f3a36',
      800: '#132824',
      900: '#0b1d1a',
      950: '#05110f',
    },
  },
  amber: {
    key: 'amber',
    label: 'Amber',
    swatch: '#f59e0b',
    palette: {
      50: '#fffbeb',
      100: '#fef3c7',
      200: '#fde68a',
      300: '#fcd34d',
      400: '#fbbf24',
      500: '#f59e0b',
      600: '#d97706',
      700: '#b45309',
      800: '#92400e',
      900: '#78350f',
      950: '#451a03',
    },
    // Warm charcoal
    surface: {
      50: '#faf8f4',
      100: '#f3eee5',
      200: '#e6dccb',
      300: '#d2c2a6',
      400: '#b39a72',
      500: '#8a7252',
      600: '#69553c',
      700: '#4c3c2a',
      800: '#33281c',
      900: '#221a11',
      950: '#140e08',
    },
  },
  binance: {
    key: 'binance',
    label: 'Binance',
    swatch: '#f0b90b',
    // Dark text sits on the bright-yellow accent (white would be unreadable).
    onPrimary: '#0b0e11',
    // Binance gold (brand sits at 500/600 so buttons read bright yellow)
    palette: {
      50: '#fffbe6',
      100: '#fef3b0',
      200: '#fde87d',
      300: '#fbdb49',
      400: '#f7cc20',
      500: '#f4c20c',
      600: '#f0b90b',
      700: '#cb9c08',
      800: '#9e7a09',
      900: '#6d540b',
      950: '#3b2d05',
    },
    // Near-black Binance surfaces (page #0b0e11, cards #181a20, borders #2b3139)
    surface: {
      50: '#f5f6f8',
      100: '#eaecef',
      200: '#c8cdd4',
      300: '#98a0ac',
      400: '#707a8a',
      500: '#535b68',
      600: '#3a414b',
      700: '#2b3139',
      800: '#181a20',
      900: '#0b0e11',
      950: '#05070a',
    },
  },
}

// Ordered list for rendering the picker.
export const themeList = Object.values(themes)

// Convert a #rrggbb hex string into space-separated RGB channels ("59 130 246")
// so Tailwind can apply opacity modifiers, e.g. bg-primary-500/20.
export const hexToRgbChannels = (hex) => {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `${r} ${g} ${b}`
}
