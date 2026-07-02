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

    if (typeof document !== 'undefined') {
      const root = document.documentElement
      Object.entries(theme.palette).forEach(([shade, hex]) => {
        root.style.setProperty(`--color-primary-${shade}`, hexToRgbChannels(hex))
      })
      Object.entries(theme.surface).forEach(([shade, hex]) => {
        root.style.setProperty(`--color-surface-${shade}`, hexToRgbChannels(hex))
      })
      // Text color on a primary fill — white unless the theme overrides it.
      root.style.setProperty('--color-on-primary', hexToRgbChannels(theme.onPrimary || '#ffffff'))
    }

    // PrimeVue expects hex values per shade.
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
