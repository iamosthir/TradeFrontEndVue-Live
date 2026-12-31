import { createApp, watch } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import Aura from '@primeuix/themes/aura'
import 'primeicons/primeicons.css'
import './style.css'
import './assets/design-v2/index.css'
import API from './ClientApi'
import i18n from './i18n'

window.API = API
import App from './App.vue'
import router from './router'
import { useSiteSettingsStore } from './stores/siteSettings'
import { useThemeStore } from './stores/theme'

const app = createApp(App)

const pinia = createPinia()
app.use(pinia)
app.use(router)
app.use(i18n)
app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: '.dark',
    },
  },
})
app.use(ToastService)

// Site settings: the last known ones are read at once, fresh ones are fetched
const siteSettingsStore = useSiteSettingsStore()
const settingsLoaded = siteSettingsStore.initializeSettings()

// Apply the saved color theme before mount (PrimeVue is already registered,
// so updatePrimaryPalette can run; CSS vars also get set on <html>).
const themeStore = useThemeStore()
themeStore.initializeTheme(siteSettingsStore.settings)
// The admin panel's default theme, for visitors who have not picked one
watch(() => siteSettingsStore.settings, themeStore.applySiteDefault, { flush: 'sync' })

// On a first visit nothing is known yet: wait a moment for the default theme,
// so the page does not open in one theme and jump to another. A slow or
// unreachable API delays the page by this much at most.
const FIRST_VISIT_WAIT = 1000
if (themeStore.hasChoice || siteSettingsStore.settings) {
  app.mount('#app')
} else {
  Promise.race([
    settingsLoaded,
    new Promise((resolve) => setTimeout(resolve, FIRST_VISIT_WAIT)),
  ]).finally(() => app.mount('#app'))
}
