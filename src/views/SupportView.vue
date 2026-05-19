<script setup>
import { computed, onMounted } from 'vue'
import { useSiteSettingsStore } from '@/stores/siteSettings'

const siteSettingsStore = useSiteSettingsStore()

const settings = computed(() => siteSettingsStore.settings)

// Get site name
const siteName = computed(() => siteSettingsStore.siteName)

// Get site description
const siteDescription = computed(() => siteSettingsStore.siteDescription)

// Get contact email
const contactEmail = computed(() => siteSettingsStore.contactEmail)

// Get site address (legacy field, may not be present)
const siteAddress = computed(() => settings.value?.site_address || '')

// Get logo URL
const logoUrl = computed(() => siteSettingsStore.logo || null)

// Get site statistics
const statistics = computed(() => {
  return [
    {
      label: 'Total Investors',
      value: settings.value?.total_investors || 0,
      icon: 'pi-users',
    },
    {
      label: 'Active Investors',
      value: settings.value?.active_investors || 0,
      icon: 'pi-user-plus',
    },
    {
      label: 'Contracted Companies',
      value: settings.value?.contracted_companies || 0,
      icon: 'pi-building',
    },
  ]
})

// Handle email click
const handleEmailClick = () => {
  if (contactEmail.value) {
    window.location.href = `mailto:${contactEmail.value}`
  }
}

// Handle external link click
const handleVisitWebsite = () => {
  const url = settings.value?.frontend_url || settings.value?.external_link
  if (url) {
    window.open(url, '_blank')
  }
}

onMounted(async () => {
  // Ensure settings are loaded
  if (!siteSettingsStore.settings) {
    await siteSettingsStore.fetchSiteSettings()
  }
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-4 auth_page_bg">
    <div class="max-w-5xl w-full">
      <!-- Main Card -->
      <div
        class="bg-gray-800/95 backdrop-blur-lg text-white rounded-2xl shadow-2xl overflow-hidden"
      >
        <!-- Header Section -->
        <div class="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-center">
          <div v-if="logoUrl" class="flex items-center justify-center mb-4">
            <img :src="logoUrl" :alt="siteName" class="h-20 w-auto" />
          </div>
          <div v-else class="flex items-center justify-center mb-4">
            <i class="pi pi-comments text-6xl"></i>
          </div>
          <h1 class="text-4xl font-bold mb-2">{{ siteName }}</h1>
          <p v-if="siteDescription" class="text-xl text-blue-100">{{ siteDescription }}</p>
        </div>

        <!-- Content Section -->
        <div class="p-8 md:p-12">
          <!-- Statistics Cards -->
          <div v-if="statistics.length > 0" class="mb-10">
            <h2 class="text-2xl font-bold mb-6 text-center">Our Platform Statistics</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div
                v-for="stat in statistics"
                :key="stat.label"
                class="p-6 bg-gradient-to-br from-blue-900/30 to-purple-900/30 border border-blue-500/30 rounded-xl text-center"
              >
                <i :class="['pi', stat.icon, 'text-4xl text-blue-400 mb-3']"></i>
                <p class="text-3xl font-bold mb-2">{{ stat.value.toLocaleString() }}</p>
                <p class="text-gray-300 text-sm">{{ stat.label }}</p>
              </div>
            </div>
          </div>

          <!-- Contact Information Grid -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
            <!-- Email -->
            <div
              v-if="contactEmail"
              class="flex items-start space-x-4 p-6 bg-gray-700/50 rounded-xl hover:bg-gray-700 transition-colors cursor-pointer"
              @click="handleEmailClick"
            >
              <div class="flex-shrink-0">
                <div class="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                  <i class="pi pi-envelope text-xl"></i>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="font-semibold text-lg mb-1">Email Support</h3>
                <p class="text-gray-300 text-sm mb-2">We'll respond within 24 hours</p>
                <a
                  :href="`mailto:${contactEmail}`"
                  class="text-blue-400 hover:text-blue-300 break-all"
                >
                  {{ contactEmail }}
                </a>
              </div>
            </div>

            <!-- Website -->
            <div
              v-if="settings?.frontend_url || settings?.external_link"
              class="flex items-start space-x-4 p-6 bg-gray-700/50 rounded-xl hover:bg-gray-700 transition-colors cursor-pointer"
              @click="handleVisitWebsite"
            >
              <div class="flex-shrink-0">
                <div class="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                  <i class="pi pi-globe text-xl"></i>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="font-semibold text-lg mb-1">Visit Our Website</h3>
                <p class="text-gray-300 text-sm mb-2">Learn more about our services</p>
                <a
                  :href="settings.frontend_url || settings.external_link"
                  target="_blank"
                  class="text-purple-400 hover:text-purple-300 break-all"
                >
                  {{ settings.frontend_url || settings.external_link }}
                </a>
              </div>
            </div>

            <!-- Address -->
            <div
              v-if="siteAddress"
              class="flex items-start space-x-4 p-6 bg-gray-700/50 rounded-xl hover:bg-gray-700 transition-colors"
            >
              <div class="flex-shrink-0">
                <div class="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
                  <i class="pi pi-map-marker text-xl"></i>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="font-semibold text-lg mb-1">Our Location</h3>
                <p class="text-gray-300 text-sm break-all">{{ siteAddress }}</p>
              </div>
            </div>

            <!-- Live Chat (Tawk.to) -->
            <div
              v-if="settings?.tawk_to"
              class="flex items-start space-x-4 p-6 bg-gray-700/50 rounded-xl hover:bg-gray-700 transition-colors"
            >
              <div class="flex-shrink-0">
                <div class="w-12 h-12 bg-orange-600 rounded-full flex items-center justify-center">
                  <i class="pi pi-comments text-xl"></i>
                </div>
              </div>
              <div class="flex-1">
                <h3 class="font-semibold text-lg mb-1">Live Chat</h3>
                <p class="text-gray-300 text-sm">Chat with our support team in real-time</p>
              </div>
            </div>
          </div>

          <!-- Announcement -->
          <div v-if="settings?.announcement && settings?.announcement_enabled" class="mb-10">
            <div class="p-6 bg-blue-900/20 border border-blue-500/50 rounded-xl">
              <div class="flex items-start">
                <i class="pi pi-info-circle text-blue-400 text-2xl mr-4 mt-1"></i>
                <div>
                  <h3 class="font-semibold text-lg mb-2">Announcement</h3>
                  <p class="text-gray-300">{{ settings.announcement }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Additional Platform Details -->
          <div class="border-t border-gray-700 pt-8">
            <h2 class="text-2xl font-bold mb-6 text-center">Platform Details</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div
                v-if="settings?.currency"
                class="flex justify-between p-4 bg-gray-700/30 rounded-lg"
              >
                <span class="text-gray-400">Base Currency:</span>
                <span class="font-semibold">{{ settings.currency }}</span>
              </div>
              <div
                v-if="settings?.kyc_enabled !== undefined"
                class="flex justify-between p-4 bg-gray-700/30 rounded-lg"
              >
                <span class="text-gray-400">KYC Verification:</span>
                <span class="font-semibold">{{ settings.kyc_enabled ? 'Enabled' : 'Disabled' }}</span>
              </div>
              <div
                v-if="settings?.trading_enabled !== undefined"
                class="flex justify-between p-4 bg-gray-700/30 rounded-lg"
              >
                <span class="text-gray-400">Trading:</span>
                <span class="font-semibold">{{ settings.trading_enabled ? 'Enabled' : 'Disabled' }}</span>
              </div>
              <div
                v-if="settings?.withdrawal_fee_value !== undefined"
                class="flex justify-between p-4 bg-gray-700/30 rounded-lg"
              >
                <span class="text-gray-400">Withdrawal Fee:</span>
                <span class="font-semibold">
                  {{ settings.withdrawal_fee_value }}{{ settings.withdrawal_fee_type === 'percentage' ? '%' : ` ${settings.currency}` }}
                </span>
              </div>
            </div>
          </div>

          <!-- Contact Info Footer -->
          <div v-if="contactEmail" class="mt-8 text-center text-gray-400 text-sm">
            <p>
              For any inquiries or support, please email us at
              <a :href="`mailto:${contactEmail}`" class="text-blue-400 hover:text-blue-300">
                {{ contactEmail }}
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.auth_page_bg {
  @apply bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900;
  background-image: url(../assets/img/bg/bg-sing-form.png);
}

/* Smooth fade-in animation */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.auth_page_bg > div {
  animation: fadeIn 0.6s ease-out;
}
</style>
