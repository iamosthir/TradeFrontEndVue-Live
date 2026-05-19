import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import Aura from '@primeuix/themes/aura'
import 'primeicons/primeicons.css'
import './style.css'
import API from './ClientApi'
import i18n from './i18n'

window.API = API
import App from './App.vue'
import router from './router'
import { useSiteSettingsStore } from './stores/siteSettings'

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

app.mount('#app')

// Initialize site settings after app mounts
const siteSettingsStore = useSiteSettingsStore()
siteSettingsStore.initializeSettings()
