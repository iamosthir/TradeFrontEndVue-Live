<script setup>
import { computed } from 'vue'
import { RouterView, RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import ClientTypeBadge from '@/components/common/ClientTypeBadge.vue'
import { useI18n } from 'vue-i18n'
import { useIsDesktop } from '@/composables/useBreakpoint'

const authStore = useAuthStore()
const { t } = useI18n()

// User profile data from auth store
const userProfile = computed(() => {
  const user = authStore.user
  if (!user) {
    return {
      name: 'User',
      email: '',
      initials: 'U',
    }
  }

  const fullName = `${user.name || ''} ${user.l_name || ''}`.trim() || 'User'
  const initials = `${(user.name || 'U')[0]}${(user.l_name || '')[0] || ''}`.toUpperCase()

  return {
    name: fullName,
    email: user.email || '',
    // Design v2: the account ID users know (and can sign in with)
    accountId: user.account_id ?? '',
    initials: initials,
  }
})

// Navigation items for the user settings sidebar
const navItems = computed(() => [
  { label: t('user.myProfile'), icon: 'pi pi-user', to: { name: 'user.settings' } },
  { label: t('user.security'), icon: 'pi pi-lock', to: { name: 'user.security' } },
  { label: t('user.kyc'), icon: 'pi pi-shield', to: { name: 'user.kyc' } },
  { label: t('user.fast_kyc'), icon: 'pi pi-verified', to: { name: 'user.fast-kyc' } },
  {
    label: t('user.withdraw'),
    icon: 'pi pi-credit-card',
    to: { name: 'user.withdraw' },
  },
  { label: t('user.deposit'), icon: 'pi pi-upload', to: { name: 'user.deposit' } },
  { label: t('user.transactions'), icon: 'pi pi-history', to: { name: 'user.transactions' } },
  { label: t('user.aiPlans'), icon: 'pi pi-microchip-ai', to: { name: 'user.ai-plans' } },
  // { label: t('user.subtrade'), icon: 'pi pi-wallet', to: { name: 'user.subtrade' } },
  {
    label: t('user.verificationDocuments'),
    icon: 'pi pi-file',
    to: { name: 'user.verification-documents' },
  },
])

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Same links as navItems above, grouped as in
// the mockup's account menu. The old mobile Sidebar (and its open/RTL state)
// is gone: on phones each page opens as an inner screen and the top bar's
// account menu lists these links.
// ---------------------------------------------------------------------------
const route = useRoute()
const isDesktop = useIsDesktop()

const NAV_GROUPS = [
  {
    key: 'account',
    label: 'common.account',
    routes: [
      'user.settings',
      'user.security',
      'user.kyc',
      'user.fast-kyc',
      'user.verification-documents',
    ],
  },
  {
    key: 'finance',
    label: 'common.finance',
    routes: ['user.deposit', 'user.withdraw', 'user.transactions', 'user.ai-plans'],
  },
]
const NAV_ICONS = {
  'user.settings': 'ph-user',
  'user.security': 'ph-lock-key',
  'user.kyc': 'ph-shield-check',
  'user.fast-kyc': 'ph-lightning',
  'user.verification-documents': 'ph-files',
  'user.deposit': 'ph-arrow-down',
  'user.withdraw': 'ph-arrow-up',
  'user.transactions': 'ph-clock-counter-clockwise',
  'user.ai-plans': 'ph-cpu',
}
const navGroups = computed(() => {
  const byName = new Map(navItems.value.map((item) => [item.to.name, item]))
  const groups = NAV_GROUPS.map((group) => ({
    key: group.key,
    label: t(group.label),
    items: group.routes.filter((name) => byName.has(name)).map((name) => byName.get(name)),
  }))
  // Anything not placed above still shows (in the first group)
  const placed = new Set(NAV_GROUPS.flatMap((group) => group.routes))
  groups[0].items.push(...navItems.value.filter((item) => !placed.has(item.to.name)))
  return groups
})
const navIcon = (item) => NAV_ICONS[item.to.name] || 'ph-circle'

// Account pages that already use the new design render on the page itself.
// The others keep a surface panel (their old colours need it) until their
// own redesign step adds them here.
const REDESIGNED_PAGES = new Set([
  'user.settings',
  'user.security',
  'user.kyc',
  'user.fast-kyc',
  'user.verification-documents',
  'user.deposit',
  'user.withdraw',
  'user.transactions',
  'user.ai-plans',
  'user.notifications',
  'user.currency-preferences',
  'user.api-management',
  'user.subtrade',
])
const usesPanel = computed(() => !REDESIGNED_PAGES.has(route.name))
</script>

<template>
  <div class="ua" :class="{ 'is-desk': isDesktop }">
    <!-- Website layout: account menu beside the page -->
    <aside v-if="isDesktop" class="ua-nav">
      <div class="ds-card ua-user">
        <span class="ds-avatar">{{ userProfile.initials }}</span>
        <div class="ua-user-main">
          <div class="ua-name">
            <span class="ua-name-text">{{ userProfile.name }}</span>
            <ClientTypeBadge :type="authStore.clientType" size="sm" />
          </div>
          <div v-if="userProfile.accountId" class="ua-email">
            <span class="ds-ltr">ID {{ userProfile.accountId }}</span>
          </div>
        </div>
      </div>
      <nav v-for="group in navGroups" :key="group.key" class="ua-group" :aria-label="group.label">
        <div class="ua-label">{{ group.label }}</div>
        <RouterLink
          v-for="item in group.items"
          :key="item.to.name"
          :to="item.to"
          class="ua-link"
          active-class="is-on"
        >
          <i :class="['ph', navIcon(item)]"></i>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>
    </aside>

    <!-- The account page (nested route) -->
    <main class="ua-main">
      <RouterView v-slot="{ Component, route: childRoute }">
        <Transition name="ds-fade-fast" mode="out-in">
          <div
            :key="childRoute.name"
            :class="usesPanel ? 'ua-panel bg-surface-800 text-white' : 'ua-page'"
          >
            <component :is="Component" />
          </div>
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.ua {
  padding-bottom: 16px;
}
@media (min-width: 768px) {
  .ua:not(.is-desk) {
    max-width: 720px;
    margin: 0 auto;
  }
}
/* Old-design pages: a surface panel with the padding they were built for */
.ua-panel {
  margin: 4px var(--gutter) 0;
  padding: 20px 16px;
  border-radius: var(--r-card);
}

/* ======================== Website layout ======================== */
.ua.is-desk {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: 32px;
  align-items: start;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 28px 72px;
}
.ua-nav {
  position: sticky;
  top: calc(var(--ds-shell-top) + 20px);
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.ua-user {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
}
.ua-user-main {
  min-width: 0;
}
.ua-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14.5px;
  font-weight: 620;
}
.ua-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ua-email {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--text-3);
}
.ua-group {
  display: flex;
  flex-direction: column;
}
.ua-label {
  padding: 0 12px 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-3);
}
.ua-link {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 40px;
  padding: 0 12px;
  border-radius: 12px;
  font-size: 14.5px;
  font-weight: 500;
  color: var(--text-2);
  transition:
    background-color 140ms ease,
    color 140ms ease;
}
.ua-link i {
  font-size: 18px;
}
.ua-link:hover {
  background: var(--fill);
  color: var(--text);
}
.ua-link.is-on {
  background: var(--accent-soft);
  color: var(--accent-text);
}
.ua-main {
  min-width: 0;
}
.is-desk .ua-panel {
  margin: 0;
  padding: 32px 36px;
}
</style>
