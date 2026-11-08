<script setup>
import { onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Toast from 'primevue/toast'
import { useAuthStore } from '@/stores/auth'
import AppFooter from './components/common/layout/AppFooter.vue'
import TopHeader from './components/common/layout/TopHeader.vue'
import MobileBottomNav from './components/common/layout/MobileBottomNav.vue'

const authStore = useAuthStore()
const route = useRoute()
const { locale } = useI18n()

// The mobile bottom nav is fixed; reserve space at the bottom (mobile only)
// so page content / footer isn't hidden behind it.
const showBottomNav = computed(() => authStore.isLoggedIn)

// Routes where footer should be hidden
const routesWithoutFooter = ['login', 'orders', 'wallet', 'home']

// Check if current route should hide footer
const showFooter = computed(() => {
  return !routesWithoutFooter.includes(route.name)
})

const RTL_LOCALES = ['ar']

// Keep <html lang> and <html dir> in sync with the active locale. `lang` has to
// be the real locale, not just ar/en: declaring a French page as English tells
// mobile browsers the content needs translating, which is exactly what we are
// trying to avoid (see the notranslate opt-out in index.html).
const applyLocaleToHtml = (currentLocale) => {
  const htmlElement = document.documentElement
  htmlElement.setAttribute('lang', currentLocale)
  htmlElement.setAttribute('dir', RTL_LOCALES.includes(currentLocale) ? 'rtl' : 'ltr')
}

// Watch for locale changes
watch(
  locale,
  (newLocale) => {
    applyLocaleToHtml(newLocale)
  },
  { immediate: true },
)

// Initialize auth from localStorage on app mount
onMounted(() => {
  authStore.initializeAuth()
  applyLocaleToHtml(locale.value)
})
</script>

<template>
  <div
    class="overflow-x-hidden"
    :class="{ 'pb-[calc(5rem_+_env(safe-area-inset-bottom))] md:pb-0': showBottomNav }"
  >
    <Toast position="top-right" />
    <TopHeader />
    <RouterView />
    <AppFooter v-if="showFooter" />
    <MobileBottomNav />
  </div>
</template>

<style scoped></style>
