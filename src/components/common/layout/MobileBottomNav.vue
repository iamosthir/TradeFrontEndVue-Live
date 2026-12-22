<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'

const { t } = useI18n()
const authStore = useAuthStore()
const route = useRoute()
const tradeDashboard = useTradeDashboardStore()

// App tab bar: shown to logged-in users below 1024px.
const show = computed(() => authStore.isLoggedIn)

const tabs = [
  { key: 'home', to: '/', icon: 'ph-house' },
  { key: 'plans', to: '/packages', icon: 'ph-briefcase' },
  { key: 'trade', to: '/live-trade', icon: 'ph-chart-line-up' },
  { key: 'wallet', to: '/wallet', icon: 'ph-wallet' },
  { key: 'orders', to: '/orders', icon: 'ph-receipt' },
]

// '/' must match exactly (every path starts with '/'); others match inclusively
// so nested paths keep their tab highlighted.
const activeFor = (to, isActive, isExactActive) => (to === '/' ? isExactActive : isActive)

// ---- Design v2 (presentation only) ----

// AI Technology is the second half of the Plans tab (with Packages).
const ALSO_ACTIVE = { plans: ['/ai-technology'] }
const isAlsoActive = (tab) => (ALSO_ACTIVE[tab.key] || []).includes(route.path)
const isTabActive = (tab, isActive, isExactActive) =>
  activeFor(tab.to, isActive, isExactActive) || isAlsoActive(tab)

// Position of the sliding highlight; -1 hides it on screens outside the tabs.
const activeIndex = computed(() =>
  tabs.findIndex(
    (tab) =>
      (tab.to === '/'
        ? route.path === '/'
        : route.path === tab.to || route.path.startsWith(`${tab.to}/`)) || isAlsoActive(tab),
  ),
)

// Open positions badge; pops when the count changes.
const openOrdersCount = computed(() => tradeDashboard.activeOrders?.length || 0)
const badgePulse = ref(0)
watch(openOrdersCount, (now, before) => {
  if (now !== before) badgePulse.value++
})
</script>

<template>
  <nav
    v-if="show"
    class="tabbar"
    :style="{ '--i': Math.max(activeIndex, 0) }"
    :aria-label="t('bottomNav.aria')"
  >
    <span class="tabbar-indicator" :class="{ 'is-off': activeIndex < 0 }" aria-hidden="true"></span>
    <RouterLink
      v-for="tab in tabs"
      :key="tab.key"
      :to="tab.to"
      custom
      v-slot="{ href, navigate, isActive, isExactActive }"
    >
      <a
        :href="href"
        class="tabbar-item"
        :class="{ 'is-active': isTabActive(tab, isActive, isExactActive) }"
        :aria-current="isTabActive(tab, isActive, isExactActive) ? 'page' : undefined"
        @click="navigate"
      >
        <i :class="[isTabActive(tab, isActive, isExactActive) ? 'ph-fill' : 'ph', tab.icon]"></i>
        <span class="tabbar-label">{{ t('bottomNav.' + tab.key) }}</span>
        <span
          v-if="tab.key === 'orders' && openOrdersCount"
          :key="badgePulse"
          class="tabbar-badge"
          :class="{ 'is-pop': badgePulse > 0 }"
          :aria-label="`${openOrdersCount} ${t('shell.openOrders')}`"
          >{{ openOrdersCount }}</span
        >
      </a>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* Floating dock, app layout only */
.tabbar {
  position: fixed;
  z-index: 50;
  inset-inline: 12px;
  bottom: calc(var(--safe-bottom) + var(--tabbar-gap));
  height: var(--tabbar-h);
  padding: 6px;
  border-radius: var(--r-pill);
  background: var(--glass);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid var(--line-strong);
  box-shadow: var(--shadow-float);
  display: grid;
  grid-template-columns: repeat(5, 1fr);
}
@media (min-width: 1024px) {
  .tabbar {
    display: none;
  }
}
@media (min-width: 560px) and (max-width: 1023.98px) {
  .tabbar {
    inset-inline: 0;
    width: min(520px, calc(100% - 24px));
    margin-inline: auto;
  }
}
.tabbar-indicator {
  position: absolute;
  top: 6px;
  bottom: 6px;
  inset-inline-start: 6px;
  width: calc((100% - 12px) / 5);
  border-radius: var(--r-pill);
  background: var(--accent-soft);
  transform: translate3d(calc(var(--i, 0) * 100% * var(--dir)), 0, 0);
  transition:
    transform 520ms var(--spring),
    opacity var(--d-fast) ease;
}
.tabbar-indicator.is-off {
  opacity: 0;
}
.tabbar-item {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border-radius: var(--r-pill);
  color: var(--text-3);
  -webkit-user-select: none;
  user-select: none;
  transition:
    color var(--d-fast) ease,
    transform var(--d-press) ease;
}
.tabbar-item i {
  font-size: 23px;
  transition: transform 420ms var(--spring);
}
.tabbar-label {
  font-size: 10.5px;
  font-weight: 550;
  letter-spacing: 0.01em;
  line-height: 1;
}
.tabbar-item.is-active {
  color: var(--accent-text);
}
.tabbar-item.is-active i {
  transform: translate3d(0, -1px, 0) scale(1.06);
}
.tabbar-item:active {
  transform: scale(0.92);
}
.tabbar-badge {
  position: absolute;
  top: 4px;
  inset-inline-start: calc(50% + 6px);
  min-width: 17px;
  height: 17px;
  padding: 0 5px;
  border-radius: var(--r-pill);
  background: var(--accent);
  color: var(--on-accent);
  font-size: 10px;
  font-weight: 700;
  line-height: 17px;
  text-align: center;
  box-shadow: 0 0 0 2px var(--glass-solid);
}
.tabbar-badge.is-pop {
  animation: tabbar-badge-pop 520ms var(--spring);
}
@keyframes tabbar-badge-pop {
  0% {
    transform: scale(0.4);
  }
  100% {
    transform: scale(1);
  }
}
@media (prefers-reduced-transparency: reduce) {
  .tabbar {
    background: var(--glass-solid);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
</style>
