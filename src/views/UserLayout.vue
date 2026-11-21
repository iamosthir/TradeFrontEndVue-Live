<script setup>
import { computed, ref } from 'vue'
import Avatar from 'primevue/avatar'
import Chip from 'primevue/chip'
import Sidebar from 'primevue/sidebar'
import Button from 'primevue/button'
import { RouterView, RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import ClientTypeBadge from '@/components/common/ClientTypeBadge.vue'
import { useI18n } from 'vue-i18n'

const authStore = useAuthStore()
const { t, locale } = useI18n()

// Mobile sidebar visibility
const isMobileSidebarVisible = ref(false)

// Check if RTL
const isRTL = computed(() => locale.value === 'ar')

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
</script>

<template>
  <div class="min-h-screen bg-surface-900 text-white p-1 md:p-8">
    <div
      class="max-w-7xl mx-auto shadow-2xl rounded-xl overflow-hidden flex flex-col md:flex-row bg-surface-800"
    >
      <!-- Mobile Menu Button -->
      <div class="md:hidden flex items-center justify-between p-4 border-b border-surface-700">
        <h1 class="text-lg font-semibold">{{ $t('user.userDashboard') || 'User Dashboard' }}</h1>
        <Button
          icon="pi pi-filter"
          text
          rounded
          class="!text-primary-400 hover:!text-primary-300"
          :aria-label="$t('common.toggleMenu')"
          @click="isMobileSidebarVisible = true"
        />
      </div>

      <!-- Desktop Sidebar -->
      <aside
        class="hidden md:flex w-full md:w-72 bg-surface-800 p-6 flex-col items-center md:items-start border-surface-700 md:border-r"
      >
        <!-- Profile Header -->
        <div class="flex flex-col items-center mb-8 w-full">
          <Avatar
            :label="userProfile.initials"
            class="mb-3 bg-primary-600 text-on-primary"
            size="xlarge"
            shape="circle"
            alt="User Avatar"
          />
          <h2 class="flex items-center gap-2 text-xl font-semibold mb-2">
            {{ userProfile.name }}
            <ClientTypeBadge :type="authStore.clientType" size="md" />
          </h2>
          <Chip :label="userProfile.email" class="text-sm bg-surface-700 text-surface-300" />
        </div>

        <!-- Navigation Links -->
        <nav class="w-full space-y-1">
          <router-link
            v-for="item in navItems"
            :key="item.label"
            :to="item.to"
            class="flex items-center p-3 rounded-lg text-white hover:bg-primary-800 transition-colors duration-200"
            active-class="bg-primary-600 text-on-primary font-semibold shadow-lg"
          >
            <i :class="[item.icon, 'mr-3 text-lg']"></i>
            <span>{{ item.label }}</span>
          </router-link>
        </nav>
      </aside>

      <!-- Mobile Sidebar -->
      <Sidebar
        v-model:visible="isMobileSidebarVisible"
        :position="isRTL ? 'right' : 'left'"
        class="bg-surface-900 text-white w-80"
      >
        <div class="flex flex-col h-full">
          <!-- Profile Header -->
          <div class="flex flex-col items-center mb-8 p-4">
            <Avatar
              :label="userProfile.initials"
              class="mb-3 bg-primary-600 text-on-primary"
              size="xlarge"
              shape="circle"
              alt="User Avatar"
            />
            <h2 class="flex items-center gap-2 text-xl font-semibold mb-2">
              {{ userProfile.name }}
              <ClientTypeBadge :type="authStore.clientType" size="md" />
            </h2>
            <Chip :label="userProfile.email" class="text-sm bg-surface-700 text-surface-300" />
          </div>

          <!-- Navigation Links -->
          <nav class="w-full space-y-1 px-4">
            <router-link
              v-for="item in navItems"
              :key="item.label"
              :to="item.to"
              class="flex items-center p-3 rounded-lg text-white hover:bg-primary-800 transition-colors duration-200"
              active-class="bg-primary-600 text-on-primary font-semibold shadow-lg"
              @click="isMobileSidebarVisible = false"
            >
              <i :class="[item.icon, 'mr-3 text-lg']"></i>
              <span>{{ item.label }}</span>
            </router-link>
          </nav>
        </div>
      </Sidebar>

      <!-- Main Content Area (Nested Router View) -->
      <main class="flex-1 p-6 md:p-10">
        <router-view />
      </main>
    </div>
  </div>
</template>
