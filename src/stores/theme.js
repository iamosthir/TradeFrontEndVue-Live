import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { updatePrimaryPalette, updateSurfacePalette } from '@primeuix/themes'
import { themes, themeList, DEFAULT_THEME, hexToRgbChannels } from '@/utils/themes'

const STORAGE_KEY = 'colorTheme'

export const useThemeStore = defineStore('theme', () => {
  const current = ref(DEFAULT_THEME)

  const availableThemes = computed(() => themeList)
  const currentTheme = computed(() => themes[current.value] || themes[DEFAULT_THEME])

  // Push both palettes into both worlds:
  //  - CSS variables on <html> drive Tailwind `primary-*` / `surface-*` utilities
  //  - updatePrimaryPalette / updateSurfacePalette drive PrimeVue component colors
  const applyTheme = (key) => {
    const theme = themes[key] || themes[DEFAULT_THEME]

    // Tailwind utilities read `--color-surface-*`. Light theme ships an inverted
    // ramp there (`tailwindSurface`) so dark-first markup flips to a light look;
    // dark themes have no `tailwindSurface`, so they use `surface` unchanged.
    const tailwindSurface = theme.tailwindSurface || theme.surface

    if (typeof document !== 'undefined') {
      const root = document.documentElement

      // Light theme drops `.dark` so PrimeVue components render in light mode;
      // `theme-light` scopes the CSS overrides for hardcoded colors (style.css).
      if (theme.isLight) {
        root.classList.remove('dark')
        root.classList.add('theme-light')
      } else {
        root.classList.add('dark')
        root.classList.remove('theme-light')
      }

      Object.entries(theme.palette).forEach(([shade, hex]) => {
        root.style.setProperty(`--color-primary-${shade}`, hexToRgbChannels(hex))
      })
      Object.entries(tailwindSurface).forEach(([shade, hex]) => {
        root.style.setProperty(`--color-surface-${shade}`, hexToRgbChannels(hex))
      })
      // Text color on a primary fill — white unless the theme overrides it.
      root.style.setProperty('--color-on-primary', hexToRgbChannels(theme.onPrimary || '#ffffff'))
    }

    // PrimeVue expects hex values per shade. It always gets the "true" surface
    // ramp (normal light ramp for the light theme, dark ramp otherwise).
    try {
      updatePrimaryPalette({ ...theme.palette })
      updateSurfacePalette({ ...theme.surface })
    } catch (e) {
      console.warn('Could not update PrimeVue palette:', e)
    }
  }

  const setTheme = (key) => {
    if (!themes[key]) return
    current.value = key
    applyTheme(key)
    try {
      localStorage.setItem(STORAGE_KEY, key)
    } catch (e) {
      console.warn('Could not persist color theme:', e)
    }
  }

  const initializeTheme = () => {
    let stored = null
    try {
      stored = localStorage.getItem(STORAGE_KEY)
    } catch {
      stored = null
    }
    current.value = stored && themes[stored] ? stored : DEFAULT_THEME
    applyTheme(current.value)
  }

  return {
    current,
    availableThemes,
    currentTheme,
    setTheme,
    initializeTheme,
  }
})
