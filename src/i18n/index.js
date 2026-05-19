import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import ar from './locales/ar.json'
import fr from './locales/fr.json'
import de from './locales/de.json'

// Get stored language or default to English
const getStoredLanguage = () => {
  const stored = localStorage.getItem('language')
  return stored || 'en'
}

const i18n = createI18n({
  legacy: false, // Use Composition API mode
  locale: getStoredLanguage(),
  fallbackLocale: 'en',
  messages: {
    en,
    ar,
    fr,
    de,
  },
})

export default i18n
