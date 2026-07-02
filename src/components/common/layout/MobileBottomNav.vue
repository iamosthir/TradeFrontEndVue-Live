<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const authStore = useAuthStore()

// Binance-style app shell bar: shown to logged-in users on mobile only.
const show = computed(() => authStore.isLoggedIn)

const tabs = [
  { key: 'home', to: '/', icon: 'pi-home' },
  { key: 'ai', to: '/ai-technology', icon: 'pi-microchip-ai' },
  { key: 'trade', to: '/live-trade', icon: 'pi-chart-line' },
  { key: 'wallet', to: '/user/withdraw', icon: 'pi-wallet' },
  { key: 'settings', to: '/user/settings', icon: 'pi-cog' },
]

// '/' must match exactly (every path starts with '/'); others match inclusively
// so nested paths keep their tab highlighted.
const activeFor = (to, isActive, isExactActive) => (to === '/' ? isExactActive : isActive)
</script>

<template>
  <nav
    v-if="show"
    class="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-surface-800 bg-surface-900/95 backdrop-blur-md"
    style="padding-bottom: env(safe-area-inset-bottom)"
    :aria-label="t('bottomNav.aria')"
  >
    <div class="flex items-stretch">
      <RouterLink
        v-for="tab in tabs"
        :key="tab.key"
        :to="tab.to"
        custom
        v-slot="{ href, navigate, isActive, isExactActive }"
      >
        <a
          :href="href"
          @click="navigate"
          :aria-current="activeFor(tab.to, isActive, isExactActive) ? 'page' : undefined"
          class="relative flex-1 flex flex-col items-center justify-center gap-1.5 pt-3.5 pb-2.5 transition-colors select-none"
          :class="
            activeFor(tab.to, isActive, isExactActive)
              ? 'text-primary-400'
              : 'text-surface-400 hover:text-surface-200'
          "
        >
          <!-- active indicator -->
          <span
            v-if="activeFor(tab.to, isActive, isExactActive)"
            class="absolute top-0 h-0.5 w-8 rounded-full bg-primary-500"
          ></span>
          <i :class="['pi', tab.icon, 'text-lg']"></i>
          <span class="text-[10px] font-medium leading-none">{{ t('bottomNav.' + tab.key) }}</span>
        </a>
      </RouterLink>
    </div>
  </nav>
</template>
