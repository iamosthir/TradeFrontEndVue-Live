<script setup>
import { computed, ref } from 'vue'
import Message from 'primevue/message'
import Dialog from 'primevue/dialog'
import { useI18n } from 'vue-i18n'
import TradingViewChart from './partial/TradingViewChart.vue'
import SearchSymbol from './partial/SearchSymbol.vue'
import BuySellForm from './partial/BuySellForm.vue'
import OrderHistory from './partial/OrderHistory.vue'
import TradeDashboardSkeleton from './partial/TradeDashboardSkeleton.vue'
import { useAuthStore } from '@/stores/auth'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'

// Stores
const authStore = useAuthStore()
const dashboardStore = useTradeDashboardStore()
const { t } = useI18n()

// Self-contained live P/L (a pure computed over active orders + live prices),
// so the mobile balance card stays live regardless of what else is mounted.
const { totalActivePL } = useActiveOrdersLive()

// Dialog state for mobile stats
const showStatsDialog = ref(false)

// Dialog state for mobile trading (search & buy/sell)
const showTradingDialog = ref(false)

// Loading state - shows skeleton while data is being fetched
const isLoading = computed(() => {
  const loading = !dashboardStore.isInitialized
  console.log('Trade dashboard loading:', loading, 'isInitialized:', dashboardStore.isInitialized)
  return loading
})

// KYC verification computed properties
const accountVerify = computed(() => authStore.user?.account_verify)
const showKycAlert = computed(() => accountVerify.value !== 'Verified')
const isUnderReview = computed(() => accountVerify.value === 'Under Review')

// Account statistics cards data with dynamic values
const statsCards = computed(() => {
  const userData = dashboardStore.userData
  const activePL = dashboardStore.totalActivePL
  const closedPL = userData.closed_pl || 0

  return [
    {
      // Balance = withdrawable (excludes non-withdrawable bonus/loan). Equity
      // below keeps the full total.
      name: t('trade.balance'),
      price: `$${Number(userData.withdrawable_balance ?? userData.user_balance ?? 0).toFixed(2)}`,
      gradient: 'from-primary-500 to-primary-600',
      icon: 'pi pi-wallet',
    },
    {
      name: t('trade.equity'),
      // Equity = balance + excluded ledger entries + active AI principal + unrealised P/L of
      // open trades. Realised P/L is already credited to the balance when a
      // trade closes, so adding closedPL here would count every closed trade
      // twice.
      price: `$${(Number(userData.user_balance || 0) + Number(userData.equity_adjustment || 0) + Number(activePL || 0)).toFixed(2)}`,
      gradient: 'from-yellow-500 to-orange-500',
      icon: 'pi pi-chart-bar',
    },
    {
      name: t('trade.freeMargin'),
      price: `$${userData.free_margin.toFixed(2)}`,
      gradient: 'from-surface-500 to-surface-600',
      icon: 'pi pi-money-bill',
    },
    {
      name: t('trade.activePL'),
      price: `$${activePL.toFixed(2)}`,
      gradient: 'from-primary-500 to-primary-600',
      icon: 'pi pi-chart-line',
      priceColor: activePL > 0 ? 'text-green-400' : activePL < 0 ? 'text-red-400' : 'text-white',
    },
    {
      name: t('trade.closedPL'),
      price: `$${closedPL.toFixed(2)}`,
      gradient: 'from-primary-500 to-primary-600',
      icon: 'pi pi-check-circle',
      priceColor: closedPL > 0 ? 'text-green-400' : closedPL < 0 ? 'text-red-400' : 'text-white',
    },
    {
      name: t('trade.usedMargin'),
      price: `$${userData.used_margin.toFixed(2)}`,
      gradient: 'from-primary-500 to-rose-500',
      icon: 'pi pi-percentage',
    },
    {
      name: t('trade.marginLevel'),
      price:
        userData.used_margin > 0
          ? `${((userData.user_balance / userData.used_margin) * 100).toFixed(1)}%`
          : '0%',
      gradient: 'from-primary-500 to-primary-500',
      icon: 'pi pi-shield',
    },
  ]
})

// --- Compact mobile balance section (mirrors the home page balance card) ---
// Shares the balance-masking preference with the Home and Wallet pages.
const hideBalances = ref(localStorage.getItem('hideWalletBalances') === '1')
const toggleBalances = () => {
  hideBalances.value = !hideBalances.value
  localStorage.setItem('hideWalletBalances', hideBalances.value ? '1' : '0')
}

// Displayed "Balance" is the withdrawable amount (excludes bonus/loan).
const balance = computed(
  () =>
    parseFloat(
      dashboardStore.userData.withdrawable_balance ?? dashboardStore.userData.user_balance,
    ) || 0,
)
const freeMargin = computed(() => parseFloat(dashboardStore.userData.free_margin) || 0)
const usedMargin = computed(() => parseFloat(dashboardStore.userData.used_margin) || 0)

const formatMoney = (value) => {
  if (hideBalances.value) return '****'
  const num = parseFloat(value) || 0
  return '$' + num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
const signedMoney = (value) => {
  if (hideBalances.value) return '****'
  const num = parseFloat(value) || 0
  const f = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (num > 0) return `+$${f}`
  if (num < 0) return `-$${f}`
  return `$${f}`
}
const plClass = computed(() => {
  if (hideBalances.value) return 'text-surface-200'
  if (totalActivePL.value > 0) return 'text-green-400'
  if (totalActivePL.value < 0) return 'text-red-400'
  return 'text-surface-200'
})
</script>

<template>
  <!-- Show skeleton while loading -->
  <TradeDashboardSkeleton v-if="isLoading" />

  <!-- Show actual content when loaded -->
  <div
    v-else
    class="min-h-screen bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900 p-4 md:p-6 overflow-x-hidden"
  >
    <div class="max-w-[1800px] mx-auto w-full">
      <!-- Verification Alert -->
      <Message
        v-if="showKycAlert"
        :severity="isUnderReview ? 'info' : 'warn'"
        :class="['mb-6 border-l-4', isUnderReview ? 'border-primary-500' : 'border-yellow-500']"
        :closable="false"
      >
        <div class="flex items-center">
          <i
            :class="[
              'text-2xl mr-3',
              isUnderReview ? 'pi pi-info-circle' : 'pi pi-exclamation-triangle',
            ]"
          ></i>
          <div>
            <p class="font-semibold text-lg">
              {{
                isUnderReview
                  ? $t('trade.accountUnderReview')
                  : $t('trade.accountVerificationRequired')
              }}
            </p>
            <p class="text-sm mt-1">
              <template v-if="isUnderReview">
                {{ $t('trade.applicationUnderway') }}
                <router-link
                  to="/user/kyc"
                  :class="[
                    'font-semibold underline ml-1',
                    isUnderReview ? 'hover:text-primary-300' : 'hover:text-yellow-300',
                  ]"
                >
                  {{ $t('trade.checkStatusHere') }}
                </router-link>
              </template>
              <template v-else>
                {{ $t('trade.accountNotVerified') }}
                <router-link
                  to="/user/kyc"
                  class="font-semibold underline hover:text-yellow-300 ml-1"
                >
                  {{ $t('trade.clickToVerify') }}
                </router-link>
              </template>
            </p>
          </div>
        </div>
      </Message>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
        <!-- Main Trading Area (Left Side) -->
        <div class="lg:col-span-9 space-y-6 min-w-0">
          <!-- Mobile Only Actions -->
          <div class="lg:hidden space-y-3">
            <!-- Balance summary (mirrors the home page balance section) -->
            <div
              class="rounded-2xl p-4 bg-gradient-to-br from-primary-900/50 via-surface-800 to-surface-800 border border-surface-700/60"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs text-surface-400">{{ $t('trade.balance') }}</span>
                <button
                  type="button"
                  class="text-surface-400 hover:text-white transition-colors"
                  :aria-label="$t('wallet.toggleBalances')"
                  @click="toggleBalances"
                >
                  <i class="pi text-xs" :class="hideBalances ? 'pi-eye-slash' : 'pi-eye'"></i>
                </button>
              </div>
              <div class="text-2xl font-bold tracking-tight mt-1">
                <span dir="ltr">{{ formatMoney(balance) }}</span>
              </div>
              <div class="grid grid-cols-3 gap-2 mt-3">
                <div>
                  <div class="text-[10px] text-surface-500 mb-0.5">
                    {{ $t('trade.profitLoss') }}
                  </div>
                  <div class="text-sm font-semibold" :class="plClass">
                    <span dir="ltr">{{ signedMoney(totalActivePL) }}</span>
                  </div>
                </div>
                <div>
                  <div class="text-[10px] text-surface-500 mb-0.5">
                    {{ $t('trade.freeMargin') }}
                  </div>
                  <div class="text-sm font-semibold text-surface-100">
                    <span dir="ltr">{{ formatMoney(freeMargin) }}</span>
                  </div>
                </div>
                <div>
                  <div class="text-[10px] text-surface-500 mb-0.5">
                    {{ $t('trade.usedMargin') }}
                  </div>
                  <div class="text-sm font-semibold text-surface-100">
                    <span dir="ltr">{{ formatMoney(usedMargin) }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Search Symbol: primary trading action -->
            <button
              @click="showTradingDialog = true"
              class="w-full bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 text-on-primary font-semibold py-3.5 px-6 rounded-xl shadow-lg transition-all duration-300 flex items-center justify-center gap-2 hover:shadow-primary-500/50"
            >
              <i class="pi pi-search text-lg"></i>
              <span>{{ $t('trade.searchSymbol') || 'Search Symbol...' }}</span>
            </button>

            <!-- Secondary quick actions -->
            <div class="grid grid-cols-3 gap-3">
              <button
                @click="showStatsDialog = true"
                class="flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl bg-surface-800/70 border border-surface-700 hover:bg-surface-700/70 hover:border-surface-600 transition-colors"
              >
                <i class="pi pi-chart-bar text-lg text-primary-400"></i>
                <span class="text-xs font-medium text-surface-200">{{ $t('trade.stats') }}</span>
              </button>
              <router-link
                :to="{ name: 'ai-technology' }"
                class="flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl bg-surface-800/70 border border-surface-700 hover:bg-surface-700/70 hover:border-surface-600 transition-colors"
              >
                <i class="pi pi-microchip-ai text-lg text-purple-400"></i>
                <span class="text-xs font-medium text-surface-200 text-center leading-tight">
                  {{ $t('trade.aiPlan') }}
                </span>
              </router-link>
              <router-link
                :to="{ name: 'packages' }"
                class="flex flex-col items-center justify-center gap-1.5 py-3 rounded-xl bg-surface-800/70 border border-surface-700 hover:bg-surface-700/70 hover:border-surface-600 transition-colors"
              >
                <i class="pi pi-briefcase text-lg text-yellow-400"></i>
                <span class="text-xs font-medium text-surface-200 text-center leading-tight">
                  {{ $t('trade.investmentPlan') }}
                </span>
              </router-link>
            </div>
          </div>

          <!-- Account Statistics Cards (Hidden on Mobile) -->
          <div class="hidden lg:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              v-for="(stat, index) in statsCards"
              :key="stat.name"
              class="group relative bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-5 hover:border-surface-600 transition-all duration-300 hover:scale-105 overflow-hidden"
              :style="{ animationDelay: `${index * 50}ms` }"
            >
              <!-- Gradient Background on Hover -->
              <div
                class="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300 bg-gradient-to-br"
                :class="stat.gradient"
              ></div>

              <!-- Content -->
              <div class="relative z-10">
                <div class="flex items-center justify-between mb-3">
                  <span class="text-surface-400 text-sm font-medium">{{ stat.name }}</span>
                  <div
                    class="w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center transform group-hover:rotate-12 transition-transform"
                    :class="stat.gradient"
                  >
                    <i :class="[stat.icon, 'text-white text-lg']"></i>
                  </div>
                </div>

                <div class="space-y-2">
                  <div class="text-2xl font-bold" :class="stat.priceColor || 'text-white'">
                    {{ stat.price }}
                  </div>
                </div>

                <!-- Mini Sparkline SVG -->
                <svg
                  class="absolute bottom-3 right-3 w-20 h-8 text-surface-600 group-hover:text-surface-500 transition-colors opacity-30"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 100 40"
                  stroke-width="2"
                >
                  <path
                    d="M 0 30 L 10 25 L 20 30 L 30 20 L 40 15 L 50 25 L 60 20 L 70 10 L 80 15 L 90 25 L 100 20"
                  ></path>
                </svg>
              </div>
            </div>
          </div>

          <!-- Trading Chart -->
          <div
            class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-1 md:p-6 shadow-xl"
          >
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-xl font-bold text-white flex items-center">
                <i class="pi pi-chart-line mr-2 text-primary-400"></i>
                {{ $t('trade.liveTradingChart') }}
              </h2>
            </div>
            <div class="bg-surface-800 rounded-xl overflow-hidden">
              <TradingViewChart />
            </div>
          </div>

          <!-- Order History (hidden on phones — the bottom-nav Orders page covers it there) -->
          <div
            class="hidden md:block bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-1 md:p-6 shadow-xl"
          >
            <OrderHistory />
          </div>
        </div>

        <!-- Right Sidebar (Trading Panel) - Hidden on Mobile -->
        <div class="hidden lg:block lg:col-span-3 space-y-6 min-w-0">
          <!-- Search Symbol -->
          <div
            class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-1 md:p-6 shadow-xl"
          >
            <SearchSymbol />
          </div>

          <!-- Buy/Sell Form -->
          <div
            class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-1 md:p-6 shadow-xl sticky top-6"
          >
            <BuySellForm />
          </div>
        </div>
      </div>
    </div>

    <!-- Mobile Stats Dialog -->
    <Dialog
      v-model:visible="showStatsDialog"
      modal
      :closable="true"
      :showHeader="true"
      :dismissableMask="true"
      class="w-full h-full m-0"
      :contentStyle="{
        padding: '0',
        height: '100%',
        background:
          'linear-gradient(to bottom right, rgb(17, 24, 39), rgb(31, 41, 55), rgb(17, 24, 39))',
      }"
      :style="{
        width: '100vw',
        height: '100vh',
        maxHeight: '100vh',
        margin: 0,
      }"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <i class="pi pi-chart-bar text-primary-400 text-xl"></i>
          <span class="text-xl font-bold text-white">{{
            $t('trade.accountStats') || 'Account Statistics'
          }}</span>
        </div>
      </template>

      <div class="h-full overflow-y-auto p-4 pb-6">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            v-for="(stat, index) in statsCards"
            :key="stat.name"
            class="group relative bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-5 hover:border-surface-600 transition-all duration-300 hover:scale-105 overflow-hidden"
            :style="{ animationDelay: `${index * 50}ms` }"
          >
            <!-- Gradient Background on Hover -->
            <div
              class="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300 bg-gradient-to-br"
              :class="stat.gradient"
            ></div>

            <!-- Content -->
            <div class="relative z-10">
              <div class="flex items-center justify-between mb-3">
                <span class="text-surface-400 text-sm font-medium">{{ stat.name }}</span>
                <div
                  class="w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center transform group-hover:rotate-12 transition-transform"
                  :class="stat.gradient"
                >
                  <i :class="[stat.icon, 'text-white text-lg']"></i>
                </div>
              </div>

              <div class="space-y-2">
                <div class="text-2xl font-bold" :class="stat.priceColor || 'text-white'">
                  {{ stat.price }}
                </div>
              </div>

              <!-- Mini Sparkline SVG -->
              <svg
                class="absolute bottom-3 right-3 w-20 h-8 text-surface-600 group-hover:text-surface-500 transition-colors opacity-30"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 100 40"
                stroke-width="2"
              >
                <path
                  d="M 0 30 L 10 25 L 20 30 L 30 20 L 40 15 L 50 25 L 60 20 L 70 10 L 80 15 L 90 25 L 100 20"
                ></path>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </Dialog>

    <!-- Mobile Trading Dialog (Search Symbol & Buy/Sell) -->
    <Dialog
      v-model:visible="showTradingDialog"
      modal
      :closable="true"
      :showHeader="true"
      :dismissableMask="true"
      class="w-full h-full m-0"
      :contentStyle="{
        padding: '0',
        height: '100%',
        background:
          'linear-gradient(to bottom right, rgb(17, 24, 39), rgb(31, 41, 55), rgb(17, 24, 39))',
      }"
      :style="{
        width: '100vw',
        height: '100vh',
        maxHeight: '100vh',
        margin: 0,
      }"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <i class="pi pi-search text-primary-400 text-xl"></i>
          <span class="text-xl font-bold text-white">{{ $t('trade.trading') || 'Trading' }}</span>
        </div>
      </template>

      <div class="h-full overflow-y-auto p-2 md:p-4 pb-6 space-y-4 md:space-y-6">
        <!-- Search Symbol -->
        <div
          class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-2 md:p-6 shadow-xl"
        >
          <SearchSymbol />
        </div>

        <!-- Buy/Sell Form -->
        <div
          class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-2 md:p-6 shadow-xl"
        >
          <BuySellForm />
        </div>
      </div>
    </Dialog>
  </div>
</template>

<style src="../../css/trade.css" scoped></style>
