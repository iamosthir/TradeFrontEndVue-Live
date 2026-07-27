<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import { useToast } from 'primevue/usetoast'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()
const { t, locale } = useI18n()

const packages = ref([])
const loading = ref(false)
const joinDialogVisible = ref(false)
const selectedPackage = ref(null)
const investmentAmount = ref(null)
const submitting = ref(false)

// User's plan applications, keyed by plan id (investment type only)
const mySubscriptions = ref([])

const fetchMySubscriptions = async () => {
  if (!authStore.isLoggedIn) return
  try {
    const resp = await window.API.post('/my-plan-subscriptions', {})
    const rows = resp.data?.data
    mySubscriptions.value = Array.isArray(rows) ? rows : []
  } catch (error) {
    console.error('Error fetching plan subscriptions:', error)
  }
}

const subscriptionFor = (pkg) => {
  // The latest application wins (list is sorted newest first by the API)
  return (
    mySubscriptions.value.find(
      (s) => s.plan_type === 'investment' && Number(s.plan_id) === Number(pkg.id),
    ) || null
  )
}

// Fetch packages from API
const fetchPackages = async () => {
  loading.value = true
  try {
    const resp = await window.API.post('/get-package-list', {})
    const data = resp.data

    if (Array.isArray(data)) {
      packages.value = data
    } else {
      toast.add({
        severity: 'error',
        summary: t('packages.error'),
        detail: t('packages.failedToLoad'),
        life: 3000,
      })
    }
  } catch (error) {
    console.error('Error fetching packages:', error)
    toast.add({
      severity: 'error',
      summary: t('packages.error'),
      detail: t('packages.failedToLoadRetry'),
      life: 3000,
    })
  } finally {
    loading.value = false
  }
}

// Format price display
const formatPrice = (price) => {
  if (!price) return '0'
  return price.toString().replace(/,/g, '')
}

// Get package color based on type or name
const getPackageColor = (pkg, index) => {
  const nameLower = pkg.name?.toLowerCase() || ''
  if (nameLower.includes('gold') || nameLower.includes('premium')) return 'yellow'
  if (nameLower.includes('silver') || nameLower.includes('professional')) return 'purple'
  if (nameLower.includes('bronze') || nameLower.includes('basic')) return 'blue'

  const colors = ['blue', 'purple', 'green', 'yellow', 'pink']
  return colors[index % colors.length]
}

// Check if package is popular (can be based on type or custom logic)
const isPopular = (pkg) => {
  return pkg.type === 'Main' || pkg.name?.toLowerCase().includes('silver')
}

// Handle Join Now button click
const handleJoinNow = (pkg) => {
  if (!authStore.isLoggedIn) {
    toast.add({
      severity: 'info',
      summary: t('packages.loginRequired'),
      detail: t('packages.loginToJoin'),
      life: 3000,
    })
    router.push({ name: 'login' })
    return
  }

  if (subscriptionFor(pkg)?.status === 'Pending') {
    toast.add({
      severity: 'info',
      summary: t('packages.applicationPending'),
      detail: t('packages.applicationPendingDetail'),
      life: 4000,
    })
    return
  }

  selectedPackage.value = pkg
  investmentAmount.value = parseFloat(formatPrice(pkg.min_price))
  joinDialogVisible.value = true
}

// Handle join package submission — creates a pending application the admin must approve
const submitJoinPackage = async () => {
  if (!investmentAmount.value) {
    toast.add({
      severity: 'error',
      summary: t('packages.validationError'),
      detail: t('packages.enterInvestmentAmount'),
      life: 3000,
    })
    return
  }

  const minPrice = parseFloat(formatPrice(selectedPackage.value.min_price))
  if (minPrice && investmentAmount.value < minPrice) {
    toast.add({
      severity: 'error',
      summary: t('packages.invalidAmount'),
      detail: t('packages.minimumIs', { amount: minPrice }),
      life: 3000,
    })
    return
  }

  const maxPrice = parseFloat(formatPrice(selectedPackage.value.max_price))
  if (maxPrice && investmentAmount.value > maxPrice) {
    toast.add({
      severity: 'error',
      summary: t('packages.invalidAmount'),
      detail: t('packages.maximumIs', { amount: maxPrice }),
      life: 3000,
    })
    return
  }

  submitting.value = true
  try {
    await window.API.post('/apply-plan', {
      plan_type: 'investment',
      plan_id: selectedPackage.value.id,
      amount: investmentAmount.value,
    })

    toast.add({
      severity: 'success',
      summary: t('packages.success'),
      detail: t('packages.applySuccess'),
      life: 5000,
    })

    joinDialogVisible.value = false
    investmentAmount.value = null
    selectedPackage.value = null
    await fetchMySubscriptions()
  } catch (error) {
    const message = error?.response?.data?.message || t('packages.applyFailed')
    toast.add({
      severity: 'error',
      summary: t('packages.error'),
      detail: message,
      life: 4000,
    })
  } finally {
    submitting.value = false
  }
}

// Build features list from package data
const getPackageFeatures = (pkg) => {
  const features = []

  if (pkg.min_price) {
    features.push(t('packages.features.minInvestment', { amount: formatPrice(pkg.min_price) }))
  }

  if (pkg.max_price) {
    features.push(t('packages.features.maxInvestment', { amount: pkg.max_price }))
  }

  if (pkg.expected_return) {
    features.push(t('packages.features.expectedReturn', { amount: pkg.expected_return }))
  }

  if (pkg.increment_interval && pkg.increment_amount) {
    features.push(
      t('packages.features.increment', {
        amount: pkg.increment_amount,
        type: pkg.increment_type || '',
        interval: pkg.increment_interval,
      }),
    )
  }

  if (pkg.expiration) {
    features.push(t('packages.features.duration', { duration: pkg.expiration }))
  }

  if (pkg.w_limit) {
    features.push(t('packages.features.withdrawalLimit', { amount: pkg.w_limit }))
  }

  if (pkg.gift) {
    features.push(t('packages.features.giftBonus', { amount: pkg.gift }))
  }

  if (pkg.daily_trade_limit) {
    features.push(t('packages.features.dailyTradeLimit', { limit: pkg.daily_trade_limit }))
  }

  if (pkg.total_trade_limit) {
    features.push(t('packages.features.totalTradeLimit', { limit: pkg.total_trade_limit }))
  }

  // Custom checkpoints defined per-plan in the admin panel. Prefer the current
  // language's translations (features_translations[locale]); fall back to the
  // base `features` list (English) when a language has no translation.
  const parseList = (val) => {
    if (typeof val === 'string') {
      try {
        val = JSON.parse(val)
      } catch {
        return []
      }
    }
    return Array.isArray(val) ? val : []
  }

  let translations = pkg.features_translations
  if (typeof translations === 'string') {
    try {
      translations = JSON.parse(translations)
    } catch {
      translations = null
    }
  }
  const localized =
    translations && typeof translations === 'object' ? parseList(translations[locale.value]) : []
  const custom = localized.length ? localized : parseList(pkg.features)

  custom.forEach((feature) => {
    if (feature) features.push(feature)
  })

  return features
}

onMounted(() => {
  fetchPackages()
  fetchMySubscriptions()
})
</script>

<template>
  <div
    class="min-h-screen bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900 text-white p-4 md:p-8"
  >
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-12 pt-8">
        <h1 class="text-4xl md:text-5xl font-bold mb-4">{{ t('packages.title') }}</h1>
        <p class="text-xl text-surface-400 max-w-2xl mx-auto">
          {{ t('packages.subtitle') }}
        </p>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="text-center py-12">
        <i class="pi pi-spin pi-spinner text-5xl text-blue-500 mb-4"></i>
        <p class="text-surface-400 text-lg">{{ t('packages.loading') }}</p>
      </div>

      <!-- No Packages -->
      <div
        v-else-if="packages.length === 0"
        class="text-center py-12 bg-surface-800/40 rounded-2xl border border-surface-700"
      >
        <i class="pi pi-inbox text-5xl text-surface-500 mb-4"></i>
        <p class="text-surface-400 text-lg">{{ t('packages.noPackages') }}</p>
      </div>

      <!-- Package Cards -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
        <div v-for="(pkg, index) in packages" :key="pkg.id" class="relative group">
          <!-- Popular Badge -->
          <div
            v-if="isPopular(pkg)"
            class="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10"
          >
            <span
              class="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-1 rounded-full text-sm font-semibold shadow-lg"
            >
              {{ t('packages.mostPopular') }}
            </span>
          </div>

          <!-- Card -->
          <div
            class="h-full bg-surface-800/40 backdrop-blur-lg border border-surface-700 rounded-2xl p-8 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:border-surface-600 relative overflow-hidden"
            :class="{
              'ring-2 ring-purple-500 ring-offset-2 ring-offset-surface-900': isPopular(pkg),
            }"
          >
            <!-- Glass effect overlay on hover -->
            <div
              class="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-10 transition-opacity duration-300"
              :class="{
                'from-blue-500 to-cyan-500': getPackageColor(pkg, index) === 'blue',
                'from-purple-500 to-pink-500': getPackageColor(pkg, index) === 'purple',
                'from-green-500 to-emerald-500': getPackageColor(pkg, index) === 'green',
                'from-yellow-500 to-orange-500': getPackageColor(pkg, index) === 'yellow',
                'from-pink-500 to-rose-500': getPackageColor(pkg, index) === 'pink',
              }"
            ></div>

            <!-- Content -->
            <div class="relative z-10">
              <!-- Package Logo (full URL resolved by the API from ADMIN_URL) -->
              <div v-if="pkg.plan_logo_url" class="mb-4">
                <img :src="pkg.plan_logo_url" :alt="pkg.name" class="h-16 w-auto mx-auto" />
              </div>

              <!-- Application status -->
              <div v-if="subscriptionFor(pkg)" class="mb-3">
                <span
                  class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  :class="{
                    'bg-amber-500/15 text-amber-300 border border-amber-500/40':
                      subscriptionFor(pkg).status === 'Pending',
                    'bg-green-500/15 text-green-300 border border-green-500/40':
                      subscriptionFor(pkg).status === 'Approved',
                    'bg-rose-500/15 text-rose-300 border border-rose-500/40':
                      subscriptionFor(pkg).status === 'Rejected',
                  }"
                >
                  <i
                    class="pi text-[10px]"
                    :class="{
                      'pi-clock': subscriptionFor(pkg).status === 'Pending',
                      'pi-check-circle': subscriptionFor(pkg).status === 'Approved',
                      'pi-times-circle': subscriptionFor(pkg).status === 'Rejected',
                    }"
                  ></i>
                  {{ t(`packages.status.${subscriptionFor(pkg).status.toLowerCase()}`) }}
                </span>
              </div>

              <!-- Package Name -->
              <h3 class="text-2xl font-bold mb-2">{{ pkg.name }}</h3>
              <p v-if="pkg.type" class="text-surface-400 text-sm mb-6 h-12">
                {{ t('packages.packageType', { type: pkg.type }) }}
              </p>

              <!-- Price -->
              <div class="mb-8">
                <div class="flex items-baseline justify-center">
                  <span class="text-5xl font-bold">${{ formatPrice(pkg.price) }}</span>
                </div>
                <p class="text-surface-400 text-sm text-center mt-2">
                  {{ t('packages.startingInvestment') }}
                </p>
              </div>

              <!-- Features List -->
              <ul class="space-y-3 mb-8 min-h-[200px]">
                <li
                  v-for="(feature, idx) in getPackageFeatures(pkg)"
                  :key="idx"
                  class="flex items-start text-sm"
                >
                  <i class="pi pi-check-circle text-green-400 mr-3 mt-1 flex-shrink-0"></i>
                  <span class="text-surface-300">{{ feature }}</span>
                </li>
              </ul>

              <!-- Join Now Button -->
              <Button
                :label="
                  subscriptionFor(pkg)?.status === 'Pending'
                    ? t('packages.applicationPending')
                    : subscriptionFor(pkg)?.status === 'Approved'
                      ? t('packages.status.approved')
                      : t('packages.joinNow')
                "
                :icon="
                  subscriptionFor(pkg)?.status === 'Pending'
                    ? 'pi pi-clock'
                    : subscriptionFor(pkg)?.status === 'Approved'
                      ? 'pi pi-check'
                      : 'pi pi-arrow-right'
                "
                :disabled="subscriptionFor(pkg)?.status === 'Pending'"
                @click="handleJoinNow(pkg)"
                class="w-full font-semibold py-3 transition-all duration-300"
                :class="{
                  'bg-blue-600 hover:bg-blue-700 border-blue-600':
                    getPackageColor(pkg, index) === 'blue',
                  'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 border-0':
                    getPackageColor(pkg, index) === 'purple',
                  'bg-green-600 hover:bg-green-700 border-green-600':
                    getPackageColor(pkg, index) === 'green',
                  'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 border-0':
                    getPackageColor(pkg, index) === 'yellow',
                  'bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 border-0':
                    getPackageColor(pkg, index) === 'pink',
                }"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Contact Support -->
      <div class="text-center mt-12">
        <p class="text-surface-400 mb-4">{{ t('packages.helpText') }}</p>
        <Button
          :label="t('packages.contactSupport')"
          icon="pi pi-envelope"
          class="bg-surface-700 hover:bg-surface-600 border-surface-600"
          @click="router.push({ name: 'support' })"
        />
      </div>
    </div>

    <!-- Join Package Dialog -->
    <Dialog
      v-model:visible="joinDialogVisible"
      modal
      :header="t('packages.dialog.title', { name: selectedPackage?.name })"
      :style="{ width: '500px' }"
      :pt="{
        root: { class: 'bg-surface-800 border border-surface-700 rounded-lg shadow-2xl' },
        header: { class: 'bg-surface-900 text-white border-b border-surface-700 px-6 py-4' },
        content: { class: 'bg-surface-800 text-white px-6 py-6' },
        footer: { class: 'bg-surface-900 border-t border-surface-700 px-6 py-4' },
      }"
    >
      <div class="space-y-6">
        <!-- Package Info -->
        <div class="p-4 bg-blue-900/20 border border-blue-500/50 rounded-lg">
          <div class="flex justify-between items-center mb-2">
            <span class="text-surface-400 text-sm">{{ t('packages.dialog.package') }}</span>
            <span class="font-semibold">{{ selectedPackage?.name }}</span>
          </div>
          <div class="flex justify-between items-center mb-2">
            <span class="text-surface-400 text-sm">{{ t('packages.dialog.minInvestment') }}</span>
            <span class="font-semibold">${{ formatPrice(selectedPackage?.min_price) }}</span>
          </div>
          <div v-if="selectedPackage?.max_price" class="flex justify-between items-center mb-2">
            <span class="text-surface-400 text-sm">{{ t('packages.dialog.maxInvestment') }}</span>
            <span class="font-semibold">{{ selectedPackage?.max_price }}</span>
          </div>
          <div v-if="selectedPackage?.expiration" class="flex justify-between items-center">
            <span class="text-surface-400 text-sm">{{ t('packages.dialog.duration') }}</span>
            <span class="font-semibold">{{ selectedPackage?.expiration }}</span>
          </div>
        </div>

        <!-- Investment Amount Input -->
        <div>
          <label for="investment" class="block text-sm font-medium mb-2 text-surface-300">
            {{ t('packages.dialog.investmentAmount') }}
          </label>
          <InputNumber
            id="investment"
            v-model="investmentAmount"
            mode="currency"
            currency="USD"
            locale="en-US"
            :min="parseFloat(formatPrice(selectedPackage?.min_price))"
            :placeholder="t('packages.dialog.enterAmount')"
            class="w-full"
            :pt="{
              root: { class: 'w-full' },
              input: {
                class:
                  'w-full bg-surface-700 border-surface-600 text-white placeholder-surface-400 px-4 py-3 rounded-lg',
              },
            }"
          />
          <p class="text-xs text-surface-400 mt-1">
            {{ t('packages.dialog.minimum', { amount: formatPrice(selectedPackage?.min_price) }) }}
          </p>
        </div>

        <!-- Info Message -->
        <div class="p-4 bg-yellow-900/20 border border-yellow-500/50 rounded-lg">
          <div class="flex items-start">
            <i class="pi pi-info-circle text-yellow-400 mr-2 mt-0.5"></i>
            <p class="text-sm text-yellow-200">
              {{ t('packages.dialog.termsInfo') }}
            </p>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-3">
          <Button
            :label="t('common.cancel')"
            icon="pi pi-times"
            @click="joinDialogVisible = false"
            class="bg-surface-700 hover:bg-surface-600 border-surface-600"
          />
          <Button
            :label="t('packages.dialog.joinPackage')"
            :icon="submitting ? 'pi pi-spin pi-spinner' : 'pi pi-check'"
            :disabled="submitting"
            @click="submitJoinPackage"
            class="bg-green-600 hover:bg-green-700 border-green-600"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
/* Additional hover effects */
.group:hover .backdrop-blur-lg {
  backdrop-filter: blur(20px);
}

/* Smooth animations */
@keyframes float {
  0%,
  100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
}

.group:hover {
  animation: float 3s ease-in-out infinite;
}
</style>
