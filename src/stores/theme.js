import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import { updatePrimaryPalette, updateSurfacePalette } from '@primeuix/themes'
import {
  themeList,
  hexToRgbChannels,
  THEME_MODES,
  ACCENTS,
  DEFAULT_MODE,
  DEFAULT_ACCENT,
  themeKeyFor,
  themeFor,
  modeAccentOf,
} from '@/utils/themes'

// Older builds stored one theme key here ('light', 'blue', …). It is still read
// to carry an existing choice over, and kept in step with the resolved theme.
const LEGACY_KEY = 'colorTheme'
const MODE_KEY = 'themeMode'
const ACCENT_KEY = 'themeAccent'

const read = (key) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch (e) {
    console.warn('Could not persist color theme:', e)
  }
}

export const useThemeStore = defineStore('theme', () => {
  // The user's choice: a mode (system / light / dark) and an accent colour.
  // Until they pick one, the default set in the admin panel applies.
  const mode = ref(DEFAULT_MODE)
  const accent = ref(DEFAULT_ACCENT)
  const hasChoice = ref(false)

  // The device's own setting, followed live while mode is 'system'
  const darkQuery =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  const systemDark = ref(!!darkQuery?.matches)
  darkQuery?.addEventListener?.('change', (e) => {
    systemDark.value = e.matches
  })

  const resolvedMode = computed(() =>
    mode.value === 'system' ? (systemDark.value ? 'dark' : 'light') : mode.value,
  )
  // `current` is the applied theme key, `currentTheme` its definition (the logo
  // and the chart read these, as before)
  const current = computed(() => themeKeyFor(resolvedMode.value, accent.value))
  const currentTheme = computed(() => themeFor(current.value))

  const availableThemes = computed(() => themeList)
  const accents = computed(() => ACCENTS.map((key) => themeFor(key)))

  // Push both palettes into both worlds:
  //  - CSS variables on <html> drive Tailwind `primary-*` / `surface-*` utilities
  //  - updatePrimaryPalette / updateSurfacePalette drive PrimeVue component colors
  const applyTheme = (theme) => {
    // Tailwind utilities read `--color-surface-*`. Light themes ship an inverted
    // ramp there (`tailwindSurface`) so dark-first markup flips to a light look;
    // dark themes have no `tailwindSurface`, so they use `surface` unchanged.
    const tailwindSurface = theme.tailwindSurface || theme.surface

    if (typeof document !== 'undefined') {
      const root = document.documentElement

      // Light themes drop `.dark` so PrimeVue components render in light mode;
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
    // ramp (normal light ramp for light themes, dark ramp otherwise).
    try {
      updatePrimaryPalette({ ...theme.palette })
      updateSurfacePalette({ ...theme.surface })
    } catch (e) {
      console.warn('Could not update PrimeVue palette:', e)
    }
  }

  // Re-apply whenever the resolved theme changes (a choice, or the device
  // switching between light and dark while on System)
  watch(currentTheme, applyTheme)

  const persist = () => {
    hasChoice.value = true
    write(MODE_KEY, mode.value)
    write(ACCENT_KEY, accent.value)
    write(LEGACY_KEY, current.value)
  }

  const setMode = (value) => {
    if (!THEME_MODES.includes(value)) return
    mode.value = value
    persist()
  }
  const setAccent = (value) => {
    if (!ACCENTS.includes(value)) return
    accent.value = value
    persist()
  }
  // Older callers pick one theme key: 'light' = light + green, 'blue' = dark + blue
  const setTheme = (key) => {
    const picked = modeAccentOf(key)
    if (!picked) return
    mode.value = picked.mode
    accent.value = picked.accent
    persist()
  }

  // The admin's default (site settings), for visitors who have not picked a
  // theme. It is not saved as their choice, so a later change reaches them too.
  const applySiteDefault = (settings) => {
    if (hasChoice.value || !settings) return
    const { default_theme_mode: siteMode, default_theme_accent: siteAccent } = settings
    mode.value = THEME_MODES.includes(siteMode) ? siteMode : DEFAULT_MODE
    accent.value = ACCENTS.includes(siteAccent) ? siteAccent : DEFAULT_ACCENT
  }

  const initializeTheme = (settings = null) => {
    const storedMode = read(MODE_KEY)
    const storedAccent = read(ACCENT_KEY)
    if (THEME_MODES.includes(storedMode)) {
      hasChoice.value = true
      mode.value = storedMode
      accent.value = ACCENTS.includes(storedAccent) ? storedAccent : DEFAULT_ACCENT
    } else {
      // Carry over a choice saved by an older build
      const legacy = modeAccentOf(read(LEGACY_KEY))
      hasChoice.value = !!legacy
      mode.value = legacy ? legacy.mode : DEFAULT_MODE
      accent.value = legacy ? legacy.accent : DEFAULT_ACCENT
      applySiteDefault(settings)
    }
    applyTheme(currentTheme.value)
  }

  return {
    mode,
    accent,
    hasChoice,
    resolvedMode,
    current,
    availableThemes,
    accents,
    currentTheme,
    setMode,
    setAccent,
    setTheme,
    applySiteDefault,
    initializeTheme,
  }
})
