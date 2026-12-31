<script setup>
import { ref, watch, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import ThemeSwitcher from './ThemeSwitcher.vue'
import ClientTypeBadge from '@/components/common/ClientTypeBadge.vue'
import DsPopover from '@/components/v2/DsPopover.vue'
import DsSheet from '@/components/v2/DsSheet.vue'
import { useBrandLogo } from '@/composables/useBrandLogo'

// Initialize router, auth store, site settings, and i18n
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const siteSettingsStore = useSiteSettingsStore()
const tradeDashboard = useTradeDashboardStore()
const { t, locale } = useI18n()

// Get site name and logo from settings
const siteName = computed(() => siteSettingsStore.siteName)
// Logo follows the active theme (dark logo in dark themes, light logo in light).
const { logoSrc: logoUrl } = useBrandLogo()

// This ref controls the visibility of the mobile menu (now a bottom sheet)
const isMobileMenuVisible = ref(false)

// Navigation items (computed so labels update when locale changes)
const navItems = computed(() => [
  { label: t('common.home'), to: '/' },
  { label: t('common.packages'), to: '/packages' },
  { label: t('common.aiTechnology'), to: '/ai-technology' },
  { label: t('accountTypes.title'), to: '/account-types' },
  { label: t('common.support'), to: '/support' },
])

// Refs for the language dropdown
const getInitialLanguage = () => {
  const storedLang = localStorage.getItem('language') || 'en'
  return storedLang === 'ar' ? { name: 'العربية', code: 'ar' } : { name: 'English', code: 'en' }
}

const selectedLanguage = ref(getInitialLanguage())
const languages = ref([
  { name: 'English', code: 'en' },
  { name: 'العربية', code: 'ar' },
  { name: 'Français', code: 'fr' },
  { name: 'Deutsch', code: 'de' },
])

// Watch for language changes and update i18n locale
watch(
  selectedLanguage,
  (newLang) => {
    if (newLang) {
      locale.value = newLang.code
      localStorage.setItem('language', newLang.code)

      // Update document direction for RTL
      if (newLang.code === 'ar') {
        document.documentElement.setAttribute('dir', 'rtl')
      } else {
        document.documentElement.setAttribute('dir', 'ltr')
      }
    }
  },
  { immediate: true },
)

// Sign out: same sequence as before (clear auth, then go to the login page)
const logout = () => {
  isMobileMenuVisible.value = false
  userMenuOpen.value = false
  authStore.clearAuth()
  router.push({ name: 'login' })
}

// ---------------------------------------------------------------------------
// Design v2 — everything below is presentation only.
// ---------------------------------------------------------------------------

const ICONS = {
  '/': 'ph-house',
  '/packages': 'ph-briefcase',
  '/ai-technology': 'ph-cpu',
  '/account-types': 'ph-medal',
  '/support': 'ph-lifebuoy',
}

// Website navigation. Signed in, it carries the app's main sections too.
// No Home link when signed in: Home is the mobile dashboard and sends desktop
// visitors to Live Trade (HomeDashboardView). It returns with step 3.
const desktopNav = computed(() =>
  authStore.isLoggedIn
    ? [
        { label: t('bottomNav.trade'), to: '/live-trade' },
        { label: t('bottomNav.orders'), to: '/orders', count: true },
        { label: t('bottomNav.wallet'), to: '/wallet' },
        { label: t('common.packages'), to: '/packages' },
        { label: t('common.aiTechnology'), to: '/ai-technology' },
        { label: t('accountTypes.title'), to: '/account-types' },
      ]
    : navItems.value,
)

// Account links (desktop user menu; the account area has its own side menu)
const accountLinks = computed(() => [
  { label: t('common.settings'), icon: 'ph-gear-six', to: { name: 'user.settings' } },
  { label: t('user.deposit'), icon: 'ph-arrow-down', to: { name: 'user.deposit' } },
  { label: t('user.withdraw'), icon: 'ph-arrow-up', to: { name: 'user.withdraw' } },
  { label: t('user.aiPlans'), icon: 'ph-robot', to: { name: 'user.ai-plans' } },
])

// Mobile sheet: the whole account area, grouped as in the mockup's Account
// screen. On phones it stands in for the account layout's side menu.
const sheetAccountGroups = computed(() => [
  {
    key: 'account',
    label: t('common.account'),
    items: [
      { label: t('user.myProfile'), icon: 'ph-user', to: { name: 'user.settings' } },
      { label: t('user.security'), icon: 'ph-lock-key', to: { name: 'user.security' } },
      { label: t('user.kyc'), icon: 'ph-shield-check', to: { name: 'user.kyc' }, kyc: true },
      { label: t('user.fast_kyc'), icon: 'ph-lightning', to: { name: 'user.fast-kyc' } },
      {
        label: t('user.verificationDocuments'),
        icon: 'ph-files',
        to: { name: 'user.verification-documents' },
      },
    ],
  },
  {
    key: 'finance',
    label: t('common.finance'),
    items: [
      { label: t('user.deposit'), icon: 'ph-arrow-down', to: { name: 'user.deposit' } },
      { label: t('user.withdraw'), icon: 'ph-arrow-up', to: { name: 'user.withdraw' } },
      {
        label: t('user.transactions'),
        icon: 'ph-clock-counter-clockwise',
        to: { name: 'user.transactions' },
      },
      { label: t('user.aiPlans'), icon: 'ph-cpu', to: { name: 'user.ai-plans' } },
    ],
  },
])
// Verification pill. Case is ignored: the API stores "Under review", while the
// app writes "Under Review" after a Fast KYC upload.
const kycStatus = computed(() => {
  const verify = String(authStore.user?.account_verify || '').toLowerCase()
  if (verify === 'verified') return { cls: 'ds-pill-up', text: t('home.verified') }
  if (verify === 'under review') return { cls: 'ds-pill-warn', text: t('home.underReview') }
  return { cls: 'ds-pill-accent', text: t('home.verifyNow') }
})

// Pages in the mobile sheet that the tab bar does not already cover
const sheetNavItems = computed(() =>
  (authStore.isLoggedIn
    ? navItems.value.filter((item) =>
        ['/ai-technology', '/account-types', '/support'].includes(item.to),
      )
    : navItems.value
  ).map((item) => ({ ...item, icon: ICONS[item.to] })),
)

const openOrdersCount = computed(() =>
  authStore.isLoggedIn ? tradeDashboard.activeOrders?.length || 0 : 0,
)

const email = computed(() => authStore.user?.email || '')
const initials = computed(() => {
  const u = authStore.user || {}
  const letters = `${(u.name || '').trim().charAt(0)}${(u.l_name || '').trim().charAt(0)}`
  return (letters || authStore.getUserName.charAt(0) || '?').toUpperCase()
})
const brandLetter = computed(() => (siteName.value || '').trim().charAt(0).toUpperCase())
// Design v2: the phone bar's avatar ring takes the account type's colour
const avatarRing = computed(() => {
  const c = authStore.clientType?.color || ''
  return /^#([0-9a-f]{6})$/i.test(c) ? c : null
})

const isLinkActive = (to, isActive, isExactActive) => (to === '/' ? isExactActive : isActive)

// Popovers
const userMenuOpen = ref(false)
const langMenuOpen = ref(false)
const setLanguage = (lang) => {
  selectedLanguage.value = lang
  langMenuOpen.value = false
}

// Close every menu when the page changes (including browser back)
watch(
  () => route.fullPath,
  () => {
    isMobileMenuVisible.value = false
    userMenuOpen.value = false
    langMenuOpen.value = false
  },
)

// Mobile top bar: brand on the main tabs, back + title on inner screens.
// AI Technology shares the Plans tab with Packages.
const TAB_ROUTES = ['home', 'packages', 'ai-technology', 'live.trade', 'wallet', 'orders']
const ROUTE_TITLES = {
  about: 'common.about',
  support: 'common.support',
  packages: 'common.packages',
  'ai-technology': 'common.aiTechnology',
  'account-types': 'accountTypes.title',
  'user-dashboard': 'common.dashboard',
  'validate-user-access': 'validateAccess.title',
  'user.settings': 'user.myProfile',
  'user.security': 'user.security',
  'user.notifications': 'user.notifications',
  'user.currency-preferences': 'user.currencyPreferences',
  'user.kyc': 'user.kyc',
  'user.api-management': 'user.apiManagement',
  'user.fast-kyc': 'user.fast_kyc',
  'user.deposit': 'user.deposit',
  'user.withdraw': 'user.withdraw',
  'user.transactions': 'user.transactions',
  'user.ai-plans': 'user.aiPlans',
  'user.subtrade': 'user.subtrade',
  'user.verification-documents': 'user.verificationDocuments',
}
const isRootScreen = computed(() => !authStore.isLoggedIn || TAB_ROUTES.includes(route.name))
// The sign in / register page has its own switch between the two forms.
const isAuthScreen = computed(() => route.name === 'login' || route.name === 'register')
const screenTitle = computed(() => {
  const key = ROUTE_TITLES[route.name]
  return key ? t(key) : route.meta?.title || ''
})
const goBack = () => (window.history.state?.back ? router.back() : router.push('/'))

// Bar backgrounds appear once the page scrolls
const scrolled = ref(false)
const onScroll = () => {
  scrolled.value = window.scrollY > 4
}

// Sliding pill under the active website link
const navEl = ref(null)
const indicator = ref({ x: 0, w: 0, show: false })
const measureIndicator = () => {
  const el = navEl.value?.querySelector('.tb-nav-link.is-active')
  indicator.value = el
    ? { x: el.offsetLeft, w: el.offsetWidth, show: true }
    : { ...indicator.value, show: false }
}
let resizeObserver = null

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  nextTick(measureIndicator)
  document.fonts?.ready.then(measureIndicator)
  if (navEl.value && 'ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(measureIndicator)
    resizeObserver.observe(navEl.value)
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  resizeObserver?.disconnect()
})
watch(
  () => [route.path, locale.value, authStore.isLoggedIn],
  () => nextTick(measureIndicator),
)
</script>

<template>
  <!-- Website top navigation (1024px and up) -->
  <header class="tb-desk" :class="{ 'is-scrolled': scrolled }">
    <div class="tb-desk-in">
      <RouterLink to="/" class="tb-brand">
        <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="tb-logo" />
        <template v-else>
          <span class="ds-brand-mark ds-sm" aria-hidden="true">{{ brandLetter }}</span>
          <span class="ds-brand-name tb-brand-name">{{ siteName }}</span>
        </template>
      </RouterLink>

      <nav ref="navEl" class="tb-nav" :aria-label="t('bottomNav.aria')">
        <span
          class="tb-nav-ind"
          :class="{ 'is-on': indicator.show }"
          :style="{ transform: `translate3d(${indicator.x}px, 0, 0)`, width: `${indicator.w}px` }"
          aria-hidden="true"
        ></span>
        <RouterLink
          v-for="item in desktopNav"
          :key="item.to"
          :to="item.to"
          custom
          v-slot="{ href, navigate, isActive, isExactActive }"
        >
          <a
            :href="href"
            class="tb-nav-link"
            :class="{ 'is-active': isLinkActive(item.to, isActive, isExactActive) }"
            :aria-current="isLinkActive(item.to, isActive, isExactActive) ? 'page' : undefined"
            @click="navigate"
          >
            {{ item.label }}
            <span
              v-if="item.count && openOrdersCount"
              class="tb-nav-count"
              :aria-label="`${openOrdersCount} ${t('shell.openOrders')}`"
              >{{ openOrdersCount }}</span
            >
          </a>
        </RouterLink>
      </nav>

      <div class="ds-spacer"></div>

      <RouterLink
        v-if="authStore.isLoggedIn"
        :to="{ name: 'user.deposit' }"
        class="ds-btn ds-btn-primary ds-btn-sm"
      >
        <i class="ph ph-arrow-down"></i>
        <span class="ds-btn-label">{{ t('user.deposit') }}</span>
      </RouterLink>

      <div class="tb-icons">
        <ThemeSwitcher />
        <div class="ds-pop-wrap">
          <button
            type="button"
            class="ds-icon-btn"
            :aria-expanded="langMenuOpen"
            :aria-label="t('common.selectLanguage')"
            :title="t('common.selectLanguage')"
            @click="langMenuOpen = !langMenuOpen"
          >
            <i class="ph ph-globe"></i>
          </button>
          <DsPopover v-model:open="langMenuOpen">
            <div class="ds-pop-title">{{ t('shell.language') }}</div>
            <button
              v-for="lang in languages"
              :key="lang.code"
              type="button"
              class="ds-pop-item"
              role="menuitemradio"
              :aria-checked="selectedLanguage?.code === lang.code"
              @click="setLanguage(lang)"
            >
              <span>{{ lang.name }}</span>
              <i v-if="selectedLanguage?.code === lang.code" class="ph ph-check ds-pop-check"></i>
            </button>
          </DsPopover>
        </div>
      </div>

      <div v-if="authStore.isLoggedIn" class="ds-pop-wrap">
        <button
          type="button"
          class="tb-user"
          :aria-expanded="userMenuOpen"
          aria-haspopup="true"
          :aria-label="t('shell.accountMenu')"
          @click="userMenuOpen = !userMenuOpen"
        >
          <span class="ds-avatar ds-sm" aria-hidden="true">{{ initials }}</span>
          <span class="tb-user-name">{{ authStore.getUserName }}</span>
          <ClientTypeBadge :type="authStore.clientType" size="sm" decorative />
          <i class="ph ph-caret-down tb-caret"></i>
        </button>
        <DsPopover v-model:open="userMenuOpen">
          <div class="ds-pop-head">
            <div class="tb-pop-name">{{ authStore.getUserName }}</div>
            <div v-if="email" class="tb-pop-email">{{ email }}</div>
          </div>
          <RouterLink
            v-for="link in accountLinks"
            :key="link.label"
            :to="link.to"
            class="ds-pop-item"
            role="menuitem"
            @click="userMenuOpen = false"
          >
            <i :class="['ph', link.icon]"></i>{{ link.label }}
          </RouterLink>
          <RouterLink
            to="/support"
            class="ds-pop-item"
            role="menuitem"
            @click="userMenuOpen = false"
          >
            <i class="ph ph-lifebuoy"></i>{{ t('common.support') }}
          </RouterLink>
          <div class="ds-pop-sep"></div>
          <button type="button" class="ds-pop-item ds-danger" role="menuitem" @click="logout">
            <i class="ph ph-sign-out ds-flip-rtl"></i>{{ t('common.logout') }}
          </button>
        </DsPopover>
      </div>
      <template v-else-if="!isAuthScreen">
        <RouterLink to="/login" class="ds-btn ds-btn-secondary ds-btn-sm">{{
          t('common.signIn')
        }}</RouterLink>
        <RouterLink to="/register" class="ds-btn ds-btn-primary ds-btn-sm">{{
          t('common.signUp')
        }}</RouterLink>
      </template>
    </div>
  </header>

  <!-- App top bar (below 1024px): a floating capsule -->
  <header
    class="tb-mob"
    :class="{ 'is-scrolled': scrolled, 'has-title': !isRootScreen }"
    :style="avatarRing ? { '--tb-ring': avatarRing } : null"
  >
    <div class="tb-cap">
      <div class="tb-cap-start">
        <button
          v-if="!isRootScreen"
          type="button"
          class="tb-cap-btn tb-back"
          :aria-label="t('shell.back')"
          @click="goBack"
        >
          <i class="ph ph-caret-left ds-flip-rtl"></i>
        </button>
        <RouterLink v-else to="/" class="tb-brand">
          <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="tb-logo" />
          <template v-else>
            <span class="ds-brand-mark ds-sm" aria-hidden="true">{{ brandLetter }}</span>
            <span class="ds-brand-name tb-brand-name">{{ siteName }}</span>
          </template>
        </RouterLink>
        <div v-if="!isRootScreen" :key="route.name" class="tb-mob-title">{{ screenTitle }}</div>
      </div>

      <div class="tb-cap-end">
        <!-- Screens can teleport their own actions here -->
        <div id="ds-topbar-actions" class="tb-mob-actions"></div>
        <button
          v-if="authStore.isLoggedIn"
          type="button"
          class="tb-avatar-btn"
          :aria-label="t('shell.accountMenu')"
          @click="isMobileMenuVisible = true"
        >
          <span class="ds-avatar ds-sm">{{ initials }}</span>
        </button>
        <template v-else>
          <RouterLink
            v-if="!isAuthScreen"
            to="/login"
            class="ds-btn ds-btn-primary ds-btn-sm tb-signin"
            >{{ t('common.signIn') }}</RouterLink
          >
          <button
            type="button"
            class="tb-cap-btn"
            :aria-label="t('shell.openMenu')"
            @click="isMobileMenuVisible = true"
          >
            <i class="ph ph-list"></i>
          </button>
        </template>
      </div>
    </div>
  </header>

  <!-- Keeps page content clear of the fixed bars -->
  <div class="tb-spacer" aria-hidden="true"></div>

  <!-- Mobile menu -->
  <DsSheet v-model:open="isMobileMenuVisible" :title="t('common.menu')" flush>
    <div v-if="authStore.isLoggedIn" class="tb-sheet-user">
      <span class="ds-avatar">{{ initials }}</span>
      <div class="tb-sheet-user-main">
        <div class="tb-sheet-user-name">
          <span>{{ authStore.getUserName }}</span>
          <ClientTypeBadge :type="authStore.clientType" size="sm" />
        </div>
        <div v-if="email" class="tb-sheet-user-email">{{ email }}</div>
      </div>
    </div>

    <template v-if="authStore.isLoggedIn">
      <section v-for="group in sheetAccountGroups" :key="group.key" class="tb-sheet-section">
        <div class="ds-group-label">{{ group.label }}</div>
        <div class="ds-group">
          <RouterLink
            v-for="link in group.items"
            :key="link.to.name"
            :to="link.to"
            class="ds-row ds-press-row"
            @click="isMobileMenuVisible = false"
          >
            <span class="ds-row-icon"><i :class="['ph', link.icon]"></i></span>
            <span class="ds-row-main"
              ><span class="ds-row-title">{{ link.label }}</span></span
            >
            <span v-if="link.kyc" class="ds-row-trail"
              ><span class="ds-pill ds-pill-sm" :class="kycStatus.cls">{{
                kycStatus.text
              }}</span></span
            >
            <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
          </RouterLink>
        </div>
      </section>
    </template>

    <section class="tb-sheet-section">
      <div class="ds-group-label">{{ t('shell.explore') }}</div>
      <div class="ds-group">
        <RouterLink
          v-for="item in sheetNavItems"
          :key="item.to"
          :to="item.to"
          class="ds-row ds-press-row"
          @click="isMobileMenuVisible = false"
        >
          <span class="ds-row-icon"><i :class="['ph', item.icon]"></i></span>
          <span class="ds-row-main"
            ><span class="ds-row-title">{{ item.label }}</span></span
          >
          <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
        </RouterLink>
      </div>
    </section>

    <section class="tb-sheet-section">
      <div class="ds-group-label">{{ t('shell.preferences') }}</div>
      <div class="ds-group tb-theme-group">
        <ThemeSwitcher inline />
      </div>
    </section>

    <section class="tb-sheet-section">
      <div class="ds-group-label">{{ t('shell.language') }}</div>
      <div class="ds-group" role="radiogroup" :aria-label="t('shell.language')">
        <button
          v-for="lang in languages"
          :key="lang.code"
          type="button"
          class="ds-row ds-no-icon ds-press-row"
          role="radio"
          :aria-checked="selectedLanguage?.code === lang.code"
          @click="selectedLanguage = lang"
        >
          <span class="ds-row-main"
            ><span class="ds-row-title">{{ lang.name }}</span></span
          >
          <i
            v-if="selectedLanguage?.code === lang.code"
            class="ph ph-check ds-accent-t tb-check"
          ></i>
        </button>
      </div>
    </section>

    <section v-if="authStore.isLoggedIn" class="tb-sheet-section">
      <div class="ds-group">
        <button type="button" class="ds-row ds-press-row is-danger" @click="logout">
          <span class="ds-row-icon is-danger"><i class="ph ph-sign-out ds-flip-rtl"></i></span>
          <span class="ds-row-main"
            ><span class="ds-row-title">{{ t('common.logout') }}</span></span
          >
        </button>
      </div>
    </section>

    <template v-if="!authStore.isLoggedIn" #foot>
      <div class="ds-grid-2">
        <RouterLink
          to="/login"
          class="ds-btn ds-btn-secondary ds-btn-block"
          @click="isMobileMenuVisible = false"
          >{{ t('common.signIn') }}</RouterLink
        >
        <RouterLink
          to="/register"
          class="ds-btn ds-btn-primary ds-btn-block"
          @click="isMobileMenuVisible = false"
          >{{ t('common.signUp') }}</RouterLink
        >
      </div>
    </template>
  </DsSheet>
</template>

<style scoped>
/* ---- Shared ---- */
.tb-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--text);
}
.tb-logo {
  display: block;
  height: 32px;
  width: auto;
  max-width: 168px;
  object-fit: contain;
}
.tb-spacer {
  height: var(--ds-shell-top);
}

/* ---- Website top navigation ---- */
.tb-desk {
  display: none;
}
@media (min-width: 1024px) {
  .tb-desk {
    display: block;
    position: fixed;
    top: 0;
    inset-inline: 0;
    z-index: 50;
    height: 64px;
    background: var(--bg);
    border-bottom: 1px solid transparent;
    transition:
      border-color var(--d-fast) ease,
      box-shadow var(--d-base) ease;
  }
  .tb-mob {
    display: none !important;
  }
}
.tb-desk.is-scrolled {
  border-bottom-color: var(--line);
  box-shadow: 0 8px 24px -18px rgb(0 0 0 / 0.35);
}
.tb-desk-in {
  height: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 28px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.tb-desk .tb-brand {
  margin-inline-end: 18px;
}
.tb-brand-name {
  font-size: 16px;
}
.tb-nav {
  position: relative;
  display: flex;
  gap: 2px;
  min-width: 0;
}
/* positioned physically (left) because it is driven by offsetLeft */
.tb-nav-ind {
  position: absolute;
  top: 0;
  left: 0;
  height: 38px;
  border-radius: var(--r-pill);
  background: var(--fill);
  opacity: 0;
  transition:
    transform 480ms var(--spring),
    width 480ms var(--spring),
    opacity var(--d-fast) ease;
}
.tb-nav-ind.is-on {
  opacity: 1;
}
.tb-nav-link {
  position: relative;
  z-index: 1;
  height: 38px;
  padding: 0 14px;
  border-radius: var(--r-pill);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14.5px;
  font-weight: 560;
  color: var(--text-2);
  white-space: nowrap;
  transition: color var(--d-fast) ease;
}
.tb-nav-link:hover,
.tb-nav-link.is-active {
  color: var(--text);
}
.tb-nav-count {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: var(--r-pill);
  background: var(--accent);
  color: var(--on-accent);
  font-size: 10.5px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}
.tb-icons {
  display: flex;
  gap: 2px;
  margin-inline-start: 4px;
}
.tb-user {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 42px;
  padding-block: 4px;
  padding-inline: 4px 10px;
  border-radius: var(--r-pill);
  color: var(--text);
  transition: background-color var(--d-fast) ease;
}
.tb-user:hover,
.tb-user[aria-expanded='true'] {
  background: var(--fill);
}
.tb-user-name {
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 600;
}
.tb-caret {
  color: var(--text-3);
  font-size: 14px;
}
.tb-pop-name {
  font-weight: 600;
  font-size: 14.5px;
}
.tb-pop-email {
  font-size: 12px;
  color: var(--text-3);
  overflow-wrap: anywhere;
}
@media (max-width: 1279px) {
  .tb-desk-in {
    padding-inline: 20px;
  }
  .tb-desk .tb-brand {
    margin-inline-end: 6px;
  }
  .tb-desk .tb-brand-name,
  .tb-user-name {
    display: none;
  }
}
/* Six links have to fit beside the actions, in the longer languages too */
@media (max-width: 1439px) {
  .tb-nav-link {
    padding: 0 10px;
  }
}
@media (max-width: 1365px) {
  .tb-nav-link {
    padding: 0 7px;
    font-size: 13.5px;
  }
}

/* ---- App top bar: a floating capsule ----
   Same total height as before (--ds-shell-top), so pages keep their spacing.
   Dark themes: frosted glass. Light: solid, with a hairline and a soft shadow. */
.tb-mob {
  --tb-ring: var(--accent);
  position: fixed;
  top: 0;
  inset-inline: 0;
  z-index: 50;
  height: var(--ds-shell-top);
  padding: calc(var(--safe-top) + 5px) 10px 3px;
  display: flex;
  align-items: stretch;
}
/* the page fades out under the bar instead of showing around the capsule */
.tb-mob::before {
  content: '';
  position: absolute;
  inset: 0 0 -10px;
  z-index: -1;
  background: linear-gradient(to bottom, var(--bg) 62%, transparent);
  pointer-events: none;
}
.tb-cap {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-inline: 6px 4px;
  border-radius: var(--r-pill);
  transition:
    background-color var(--d-base) ease,
    box-shadow var(--d-base) ease,
    border-color var(--d-base) ease;
}
html:not(.dark) .tb-cap {
  background: var(--bg-raised);
  border: 1px solid rgb(16 20 28 / 0.07);
  box-shadow:
    0 1px 2px rgb(20 26 40 / 0.05),
    0 8px 22px -16px rgb(20 26 40 / 0.35);
}
html:not(.dark) .tb-mob.is-scrolled .tb-cap {
  border-color: rgb(16 20 28 / 0.1);
  box-shadow:
    0 1px 2px rgb(20 26 40 / 0.06),
    0 14px 30px -16px rgb(20 26 40 / 0.45);
}
html.dark .tb-cap {
  background:
    linear-gradient(160deg, rgb(255 255 255 / 0.08), rgb(255 255 255 / 0.02) 70%),
    color-mix(in srgb, var(--bg-raised) 62%, transparent);
  border: 1px solid rgb(255 255 255 / 0.09);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.08),
    0 10px 28px -18px rgb(0 0 0 / 0.7);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  backdrop-filter: blur(20px) saturate(160%);
}
html.dark .tb-mob.is-scrolled .tb-cap {
  background:
    linear-gradient(160deg, rgb(255 255 255 / 0.09), rgb(255 255 255 / 0.025) 70%),
    color-mix(in srgb, var(--bg-raised) 80%, transparent);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.1),
    0 16px 34px -16px rgb(0 0 0 / 0.8);
}
@media (prefers-reduced-transparency: reduce) {
  html.dark .tb-cap {
    background: var(--glass-solid);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

.tb-cap-start,
.tb-cap-end {
  display: flex;
  align-items: center;
  min-width: 0;
}
.tb-cap-start {
  flex: 1;
  gap: 8px;
}
.tb-cap-end {
  flex: none;
  gap: 4px;
}
.tb-mob .tb-brand {
  padding-inline-start: 6px;
}
.tb-mob .tb-logo {
  height: 26px;
  max-width: 132px;
}

/* round buttons inside the capsule (back, menu, and the actions pages send) */
.tb-cap-btn,
.tb-mob-actions :deep(.ds-icon-btn) {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: var(--r-pill);
  font-size: 19px;
  color: var(--text);
  background: var(--fill);
  transition:
    transform var(--d-press) var(--ease-out),
    background-color var(--d-fast) ease;
}
.tb-cap-btn:active,
.tb-mob-actions :deep(.ds-icon-btn:active) {
  transform: scale(0.9);
}
.tb-back {
  font-size: 18px;
}
.tb-mob-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.tb-mob-actions:empty {
  display: none;
}
.tb-mob-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 16px;
  font-weight: 650;
  letter-spacing: -0.015em;
  animation: tb-title-in 320ms var(--ease-out) both;
}
@keyframes tb-title-in {
  from {
    opacity: 0;
    transform: translateX(-6px);
  }
}
html[dir='rtl'] .tb-mob-title {
  animation-name: tb-title-in-rtl;
}
@keyframes tb-title-in-rtl {
  from {
    opacity: 0;
    transform: translateX(6px);
  }
}
.tb-signin {
  height: 34px;
  padding-inline: 14px;
}

/* avatar with a ring in the account type's colour */
.tb-avatar-btn {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: var(--r-pill);
  padding: 2px;
  background: conic-gradient(
    from 210deg,
    var(--tb-ring),
    color-mix(in srgb, var(--tb-ring) 35%, transparent),
    var(--tb-ring)
  );
  transition: transform var(--d-press) var(--ease-out);
}
.tb-avatar-btn .ds-avatar {
  width: 100%;
  height: 100%;
  font-size: 13px;
  /* the tint sits on a solid base, so the ring doesn't show through */
  background: linear-gradient(var(--accent-soft), var(--accent-soft)), var(--bg-raised);
  box-shadow: 0 0 0 2px var(--bg-raised);
}
.tb-avatar-btn:active {
  transform: scale(0.92);
}

@media (prefers-reduced-motion: reduce) {
  .tb-mob-title {
    animation: none;
  }
}

/* ---- Mobile menu sheet ---- */
.tb-sheet-user {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px var(--gutter) 4px;
}
.tb-sheet-user-main {
  min-width: 0;
}
.tb-sheet-user-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 17px;
  font-weight: 620;
  letter-spacing: -0.01em;
}
.tb-sheet-user-email {
  margin-top: 1px;
  font-size: 13px;
  color: var(--text-3);
  overflow-wrap: anywhere;
}
.tb-sheet-section {
  margin-top: 22px;
}
.tb-sheet-section:first-child {
  margin-top: 8px;
}
.tb-theme-group {
  padding: 14px 16px;
}
.tb-check {
  font-size: 18px;
}
</style>
