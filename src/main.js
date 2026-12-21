import { createApp } from 'vue'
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

// Apply the saved color theme before mount (PrimeVue is already registered,
// so updatePrimaryPalette can run; CSS vars also get set on <html>).
const themeStore = useThemeStore()
themeStore.initializeTheme()

app.mount('#app')

// Initialize site settings after app mounts
const siteSettingsStore = useSiteSettingsStore()
siteSettingsStore.initializeSettings()
