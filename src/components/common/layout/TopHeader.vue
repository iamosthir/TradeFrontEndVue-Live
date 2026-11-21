<script setup>
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSiteSettingsStore } from '@/stores/siteSettings'
import { useI18n } from 'vue-i18n'
import Sidebar from 'primevue/sidebar'
import Button from 'primevue/button'
import Dropdown from 'primevue/dropdown'
import Menu from 'primevue/menu'
import { RouterLink } from 'vue-router'
import ThemeSwitcher from './ThemeSwitcher.vue'
import ClientTypeBadge from '@/components/common/ClientTypeBadge.vue'
import { useBrandLogo } from '@/composables/useBrandLogo'

// Initialize router, auth store, site settings, and i18n
const router = useRouter()
const authStore = useAuthStore()
const siteSettingsStore = useSiteSettingsStore()
const { t, locale } = useI18n()

// Get site name and logo from settings
const siteName = computed(() => siteSettingsStore.siteName)
// Logo follows the active theme (dark logo in dark themes, light logo in light).
const { logoSrc: logoUrl } = useBrandLogo()

// This ref will control the visibility of the mobile sidebar
const isMobileMenuVisible = ref(false)

// Navigation items (computed so labels update when locale changes)
const navItems = computed(() => [
  { label: t('common.home'), to: '/' },
  { label: t('common.packages'), to: '/packages' },
  { label: t('common.aiTechnology'), to: '/ai-technology' },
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

// --- NEW RIGHT SIDE USER MENU ITEMS ---
// (computed so labels update when locale changes)
const userMenuItems = computed(() => [
  {
    label: t('common.account'),
    items: [
      {
        label: t('common.settings'),
        icon: 'pi pi-cog',
        command: () => {
          router.push({ name: 'user.settings' })
        },
      },
      {
        label: t('user.withdraw'),
        icon: 'pi pi-wallet',
        command: () => {
          router.push({ name: 'user.withdraw' })
        },
      },
    ],
  },
  {
    label: t('common.finance'),
    items: [
      {
        label: t('common.deposits'),
        icon: 'pi pi-arrow-circle-down',
        command: () => {
          router.push({ name: 'user.deposit' })
        },
      },
      {
        label: t('common.withdraw'),
        icon: 'pi pi-arrow-circle-up',
        command: () => {
          router.push({ name: 'user.withdraw' })
        },
      },
    ],
  },
  {
    separator: true,
  },
  {
    label: t('common.logout'),
    icon: 'pi pi-sign-out',
    command: () => {
      authStore.clearAuth()
      router.push({ name: 'login' })
    },
    class: 'text-red-500 hover:bg-surface-700',
  },
])

// Ref for the Menu component instance
const userMenu = ref(null)

// Method to toggle the Menu visibility
const toggleUserMenu = (event) => {
  userMenu.value.toggle(event)
}
</script>

<template>
  <nav class="bg-surface-800 text-white shadow-lg">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <div class="flex-shrink-0">
          <router-link to="/" class="flex items-center gap-3">
            <img v-if="logoUrl" :src="logoUrl" :alt="siteName" class="h-10 w-auto" />
            <span v-else class="text-2xl font-bold tracking-wider">{{ siteName }}</span>
          </router-link>
        </div>

        <!-- Commented out navigation links -->
        <div class="hidden md:flex md:items-center md:space-x-6">
          <router-link
            v-for="item in navItems"
            :key="item.label"
            :to="item.to"
            class="text-surface-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
          >
            {{ item.label }}
          </router-link>
        </div>

        <div class="hidden md:flex items-center space-x-4">
          <ThemeSwitcher />

          <router-link
            v-if="!authStore.isLoggedIn"
            to="/login"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            {{ $t('common.login') }}
          </router-link>

          <router-link
            v-if="authStore.isLoggedIn"
            to="/live-trade"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary px-4 py-2 rounded-md text-sm font-medium transition-colors ml-5"
          >
            {{ $t('common.liveTrade') }}
          </router-link>

          <div v-if="authStore.isLoggedIn" class="flex items-center space-x-2">
            <span class="inline-flex items-center gap-1.5 text-surface-300 text-sm font-medium">
              {{ authStore.getUserName }}
              <ClientTypeBadge :type="authStore.clientType" size="sm" />
            </span>
            <Button
              type="button"
              icon="pi pi-user"
              class="p-button-rounded p-button-text p-button-lg text-surface-300 hover:text-white"
              @click="toggleUserMenu"
              aria-controls="user_menu"
              aria-haspopup="true"
            />
            <Menu
              ref="userMenu"
              id="user_menu"
              :model="userMenuItems"
              :popup="true"
              :pt="{
                root: { class: 'bg-surface-800 border-surface-700 shadow-xl' },
                menu: { class: 'text-white' },
                menuitem: { class: 'hover:bg-surface-700' },
                separator: { class: 'border-t border-surface-700 my-1' },
              }"
            />
          </div>

          <Dropdown
            v-model="selectedLanguage"
            :options="languages"
            optionLabel="name"
            :placeholder="$t('common.selectLanguage')"
            :pt="{
              root: { class: 'bg-transparent border-none shadow-none w-auto' },
              input: {
                class:
                  'text-surface-300 hover:text-white transition-colors py-2 px-0 !pl-0 text-sm font-medium',
              },
              trigger: { class: 'text-surface-300' },
              panel: { class: 'bg-surface-800 border-surface-700 shadow-lg' },
              item: { class: 'text-white hover:bg-surface-700' },
              header: { class: 'bg-surface-800 border-surface-700' },
            }"
          >
            <template #value="slotProps">
              <div v-if="slotProps.value" class="flex items-center cursor-pointer">
                <i class="pi pi-globe mr-1.5"></i>
                <span class="text-sm font-medium uppercase">{{ slotProps.value.code }}</span>
              </div>
              <span v-else class="text-surface-300">
                {{ slotProps.placeholder }}
              </span>
            </template>
            <template #option="slotProps">
              <div class="flex items-center px-2 py-1">
                <div>{{ slotProps.option.name }} ({{ slotProps.option.code }})</div>
              </div>
            </template>
          </Dropdown>
        </div>

        <div class="md:hidden flex items-center">
          <Button
            icon="pi pi-bars"
            text
            rounded
            class="text-surface-300 hover:text-white"
            :aria-label="$t('common.toggleMenu')"
            @click="isMobileMenuVisible = true"
          />
        </div>
      </div>
    </div>
  </nav>

  <Sidebar
    v-model:visible="isMobileMenuVisible"
    position="right"
    class="bg-surface-900 text-white w-full sm:w-80"
  >
    <div class="p-4 flex flex-col h-full">
      <h3 class="text-xl font-semibold mb-6">{{ $t('common.menu') }}</h3>

      <!-- Commented out navigation links -->
      <div class="flex flex-col space-y-3 mb-6">
        <router-link
          v-for="item in navItems"
          :key="item.label"
          :to="item.to"
          class="text-surface-300 hover:text-white px-3 py-2 rounded-md text-base font-medium transition-colors"
          @click="isMobileMenuVisible = false"
        >
          {{ item.label }}
        </router-link>
      </div>

      <div
        v-if="authStore.isLoggedIn"
        class="flex flex-col space-y-3 mb-6 border-t border-surface-700 pt-6"
      >
        <router-link
          to="/live-trade"
          class="bg-primary-600 hover:bg-primary-700 text-on-primary text-center px-4 py-3 rounded-md text-base font-medium transition-colors"
          @click="isMobileMenuVisible = false"
        >
          {{ $t('common.liveTrade') }}
        </router-link>

        <h4 class="text-sm font-bold text-surface-400">{{ $t('common.account') }}</h4>

        <router-link
          :to="{ name: 'user.settings' }"
          class="text-surface-300 hover:text-white px-3 py-2 rounded-md text-base font-medium transition-colors"
          @click="isMobileMenuVisible = false"
        >
          <i :class="[userMenuItems[0].items[0].icon, 'mr-2']"></i>
          {{ userMenuItems[0].items[0].label }}
        </router-link>
        <router-link
          :to="{ name: 'user.withdraw' }"
          class="text-surface-300 hover:text-white px-3 py-2 rounded-md text-base font-medium transition-colors"
          @click="isMobileMenuVisible = false"
        >
          <i :class="[userMenuItems[0].items[1].icon, 'mr-2']"></i>
          {{ userMenuItems[0].items[1].label }}
        </router-link>

        <h4 class="text-sm font-bold text-surface-400">{{ $t('common.finance') }}</h4>
        <router-link
          :to="{ name: 'user.deposit' }"
          class="text-surface-300 hover:text-white px-3 py-2 rounded-md text-base font-medium transition-colors"
          @click="isMobileMenuVisible = false"
        >
          <i :class="[userMenuItems[1].items[0].icon, 'mr-2']"></i>
          {{ userMenuItems[1].items[0].label }}
        </router-link>
        <router-link
          :to="{ name: 'user.ai-plans' }"
          class="text-surface-300 hover:text-white px-3 py-2 rounded-md text-base font-medium transition-colors"
          @click="isMobileMenuVisible = false"
        >
          <i class="pi pi-microchip-ai mr-2"></i>
          {{ $t('user.aiPlans') }}
        </router-link>

        <a
          href="#"
          class="text-red-400 hover:text-red-300 px-3 py-2 rounded-md text-base font-medium transition-colors border-t border-surface-700 mt-3 pt-3"
          @click.prevent="
            () => {
              authStore.clearAuth()
              router.push({ name: 'login' })
              isMobileMenuVisible = false
            }
          "
        >
          <i class="pi pi-sign-out mr-2"></i> {{ $t('common.logout') }}
        </a>
      </div>

      <div class="flex flex-col space-y-3 mt-auto border-t border-surface-700 pt-6">
        <template v-if="!authStore.isLoggedIn">
          <router-link
            to="/login"
            class="bg-surface-800 hover:bg-surface-700 text-white text-center px-4 py-3 rounded-md text-sm font-medium transition-colors"
            @click="isMobileMenuVisible = false"
          >
            {{ $t('common.signIn') }}
          </router-link>
          <router-link
            to="/register"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary text-center px-4 py-3 rounded-md text-sm font-medium transition-colors"
            @click="isMobileMenuVisible = false"
          >
            {{ $t('common.signUp') }}
          </router-link>
        </template>

        <ThemeSwitcher inline />

        <Dropdown
          v-model="selectedLanguage"
          :options="languages"
          optionLabel="name"
          :placeholder="$t('common.selectLanguage')"
          :pt="{
            root: { class: 'w-full bg-surface-800 border-surface-700 rounded-md' },
            input: { class: 'text-surface-300 py-3 px-4' },
            trigger: { class: 'text-surface-300' },
            panel: { class: 'bg-surface-800 border-surface-700' },
            item: { class: 'text-white hover:bg-surface-700' },
            header: { class: 'bg-surface-800 border-surface-700' },
          }"
        >
          <template #value="slotProps">
            <div v-if="slotProps.value" class="flex items-center justify-center">
              <i class="pi pi-globe mr-1.5"></i>
              <span class="text-sm font-medium uppercase">{{ slotProps.value.name }}</span>
            </div>
            <span v-else class="flex items-center justify-center text-surface-300">
              {{ slotProps.placeholder }}
            </span>
          </template>
          <template #option="slotProps">
            <div class="flex items-center px-2 py-1">
              <div>{{ slotProps.option.name }} ({{ slotProps.option.code }})</div>
            </div>
          </template>
        </Dropdown>
      </div>
    </div>
  </Sidebar>
</template>
