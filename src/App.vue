<script setup>
import { onMounted, onBeforeUnmount, computed, watch, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Toast from 'primevue/toast'
import { useAuthStore } from '@/stores/auth'
import AppFooter from './components/common/layout/AppFooter.vue'
import TopHeader from './components/common/layout/TopHeader.vue'
import MobileBottomNav from './components/common/layout/MobileBottomNav.vue'

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()
const { locale } = useI18n()

// The mobile tab bar is fixed; the shell reserves space at the bottom (app
// layout only) so page content / footer isn't hidden behind it.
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

// ---------------------------------------------------------------------------
// Design v2: page transitions and scroll position (presentation only)
//
//   website (1024px+)   pages fade and rise
//   app, between tabs   cross-fade
//   app, inner screens  slide in from the end (forward), from the start (back)
// ---------------------------------------------------------------------------
// AI Technology is the second half of the Plans tab (with Packages), as in the mockup.
const TAB_ROUTES = ['home', 'packages', 'ai-technology', 'live.trade', 'wallet', 'orders']
const desktopQuery = window.matchMedia('(min-width: 1024px)')
const pageTransition = ref('ds-page')

// vue-router numbers history entries, which tells forward from back.
const scrollByPosition = new Map()
let lastPosition = window.history.state?.position ?? 0
let scrollAfterLeave = 0

const stopAfterEach = router.afterEach((to, from, failure) => {
  if (failure) return
  const position = window.history.state?.position ?? lastPosition
  const isBack = position < lastPosition
  scrollByPosition.set(lastPosition, window.scrollY)
  lastPosition = position
  scrollAfterLeave = isBack ? (scrollByPosition.get(position) ?? 0) : 0

  if (desktopQuery.matches) pageTransition.value = 'ds-page'
  else if (TAB_ROUTES.includes(to.name) && TAB_ROUTES.includes(from.name))
    pageTransition.value = 'ds-tab'
  else pageTransition.value = isBack ? 'ds-pop' : 'ds-push'
})
onBeforeUnmount(stopAfterEach)

// Pages under one layout (the /user area) share a key, so they swap inside it.
// /login and /register are one component that switches its form, so they
// share a key too: the page stays mounted, as it did before design v2.
const SHARED_PAGE_KEYS = { login: 'auth', register: 'auth' }
const pageKey = (viewRoute) =>
  SHARED_PAGE_KEYS[viewRoute.name] ?? viewRoute.matched[0]?.path ?? viewRoute.path

// Going back restores the old position. Pages often load their content after
// they appear, so keep trying for a moment, and stop as soon as the user scrolls.
let cancelRestore = null
const restoreScroll = (y) => {
  cancelRestore?.()
  window.scrollTo(0, y)
  if (!y) return
  let frame = 0
  const started = performance.now()
  const stop = () => {
    cancelAnimationFrame(frame)
    ;['wheel', 'touchstart', 'keydown'].forEach((type) => window.removeEventListener(type, stop))
    cancelRestore = null
  }
  const tick = () => {
    if (Math.abs(window.scrollY - y) < 2 || performance.now() - started > 1200) return stop()
    window.scrollTo(0, y)
    frame = requestAnimationFrame(tick)
  }
  ;['wheel', 'touchstart', 'keydown'].forEach((type) =>
    window.addEventListener(type, stop, { passive: true }),
  )
  cancelRestore = stop
  frame = requestAnimationFrame(tick)
}
const onPageAfterLeave = () => restoreScroll(scrollAfterLeave)
</script>

<template>
  <div class="ds-shell overflow-x-hidden" :class="{ 'is-app': showBottomNav }">
    <Toast position="top-center" />
    <TopHeader />
    <RouterView v-slot="{ Component, route: viewRoute }">
      <Transition :name="pageTransition" mode="out-in" @after-leave="onPageAfterLeave">
        <div :key="pageKey(viewRoute)" class="ds-page-view">
          <component :is="Component" />
        </div>
      </Transition>
    </RouterView>
    <AppFooter v-if="showFooter" />
    <MobileBottomNav />
  </div>
</template>

<style scoped></style>
