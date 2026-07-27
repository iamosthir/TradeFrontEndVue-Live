import { computed } from 'vue'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useThemeStore } from '@/stores/theme'

/**
 * Brand logo that follows the active theme:
 *   - light theme  -> light-mode logo (`logo`)
 *   - dark themes   -> dark-mode logo (`logoDark`)
 * Falls back to whichever logo is uploaded if only one exists, so nothing
 * breaks when the client provides just a single logo.
 *
 * Dark vs light is owned by the theme store — only the `light` theme is light;
 * the other themes are dark (they keep the `.dark` class). `currentTheme` is
 * reactive, so the logo swaps automatically when the theme is toggled.
 */
export function useBrandLogo() {
  const siteSettings = useSiteSettingsStore()
  const themeStore = useThemeStore()

  const logoSrc = computed(() => {
    const light = siteSettings.logo || ''
    const dark = siteSettings.logoDark || ''
    const isLight = !!themeStore.currentTheme?.isLight
    return isLight ? light || dark : dark || light
  })

  return { logoSrc }
}
