<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'

const { t } = useI18n()
const tradeDashboard = useTradeDashboardStore()
const { totalActivePL } = useActiveOrdersLive()

// Binance-style balance masking, persisted across sessions
const hideBalances = ref(localStorage.getItem('hideWalletBalances') === '1')
const toggleBalances = () => {
  hideBalances.value = !hideBalances.value
  localStorage.setItem('hideWalletBalances', hideBalances.value ? '1' : '0')
}

// "Balance" = withdrawable (excludes non-withdrawable bonus/loan).
const balance = computed(
  () =>
    parseFloat(
      tradeDashboard.userData.withdrawable_balance ?? tradeDashboard.userData.user_balance,
    ) || 0,
)
// Full account total — drives Equity and margin level.
const totalBalance = computed(() => parseFloat(tradeDashboard.userData.user_balance) || 0)
const usedMargin = computed(() => parseFloat(tradeDashboard.userData.used_margin) || 0)
const freeMargin = computed(() => parseFloat(tradeDashboard.userData.free_margin) || 0)
const closedPL = computed(() => parseFloat(tradeDashboard.userData.closed_pl) || 0)
// Same formulas as the Live Trade stats cards (LiveTradeView.vue) so both
// pages show identical numbers for the same account.
// Equity = balance + excluded ledger entries + active AI principal + unrealised P/L of open
// trades. Realised P/L is already credited to the balance when a trade closes,
// so adding closed_pl here would count every closed trade twice.
const equityAdjustment = computed(
  () => parseFloat(tradeDashboard.userData.equity_adjustment) || 0,
)
const equity = computed(
  () => totalBalance.value + equityAdjustment.value + (Number(totalActivePL.value) || 0),
)
const marginLevel = computed(() =>
  usedMargin.value > 0 ? ((totalBalance.value / usedMargin.value) * 100).toFixed(2) + '%' : '-',
)

const formatMoney = (value) => {
  if (hideBalances.value) return '****'
  const num = parseFloat(value) || 0
  return '$' + num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const signedMoney = (value) => {
  if (hideBalances.value) return '****'
  const num = parseFloat(value) || 0
  const formatted = Math.abs(num).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (num > 0) return `+$${formatted}`
  if (num < 0) return `-$${formatted}`
  return `$${formatted}`
}

const getPLClass = (pl) => {
  if (hideBalances.value) return 'text-surface-300'
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'text-green-400'
  if (plValue < 0) return 'text-red-400'
  return 'text-surface-300'
}
</script>

<template>
  <div class="min-h-screen bg-surface-900 text-white">
    <div class="max-w-md mx-auto px-4 pt-5 pb-8 space-y-4">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-bold">{{ t('wallet.title') }}</h1>
        <button
          type="button"
          class="w-9 h-9 flex items-center justify-center rounded-full text-surface-400 hover:text-white hover:bg-surface-800 transition-colors"
          :aria-label="t('wallet.toggleBalances')"
          @click="toggleBalances"
        >
          <i class="pi" :class="hideBalances ? 'pi-eye-slash' : 'pi-eye'"></i>
        </button>
      </div>

      <!-- Skeleton while dashboard data loads -->
      <template v-if="!tradeDashboard.isInitialized">
        <div class="bg-surface-800 rounded-2xl p-5 animate-pulse space-y-3">
          <div class="h-3 w-24 bg-surface-700 rounded"></div>
          <div class="h-8 w-40 bg-surface-700 rounded"></div>
          <div class="h-3 w-32 bg-surface-700/60 rounded"></div>
        </div>
        <div class="h-12 bg-surface-800 rounded-xl animate-pulse"></div>
        <div class="bg-surface-800 rounded-2xl p-5 animate-pulse space-y-4">
          <div v-for="n in 5" :key="n" class="flex justify-between">
            <div class="h-3 w-24 bg-surface-700 rounded"></div>
            <div class="h-3 w-16 bg-surface-700 rounded"></div>
          </div>
        </div>
      </template>

      <template v-else>
        <!-- Total balance card -->
        <div
          class="rounded-2xl p-5 bg-gradient-to-br from-primary-900/50 via-surface-800 to-surface-800 border border-surface-700/60"
        >
          <div class="text-xs text-surface-400 mb-1">{{ t('wallet.totalBalance') }}</div>
          <div class="text-3xl font-bold tracking-tight mb-2">{{ formatMoney(balance) }}</div>
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-surface-400">
            <span>{{ t('trade.equity') }}</span>
            <span class="text-surface-200 font-medium">{{ formatMoney(equity) }}</span>
            <span class="text-surface-600">·</span>
            <span>{{ t('trade.activePL') }}</span>
            <span dir="ltr" class="font-medium" :class="getPLClass(totalActivePL)">
              {{ signedMoney(totalActivePL) }}
            </span>
          </div>
        </div>

        <!-- Primary action -->
        <router-link
          :to="{ name: 'user.deposit' }"
          class="flex items-center justify-center gap-2 w-full bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold py-3.5 rounded-xl transition-colors"
        >
          <i class="pi pi-arrow-circle-down"></i>
          {{ t('userDeposit.depositNow') }}
        </router-link>

        <!-- Account overview -->
        <div class="bg-surface-800 rounded-2xl p-5">
          <h2 class="text-sm font-semibold text-surface-300 mb-4">{{ t('wallet.overview') }}</h2>
          <div class="space-y-3.5 text-sm">
            <div class="flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.balance') }}</span>
              <span class="font-medium">{{ formatMoney(balance) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.equity') }}</span>
              <span class="font-medium">{{ formatMoney(equity) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.freeMargin') }}</span>
              <span class="font-medium">{{ formatMoney(freeMargin) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.usedMargin') }}</span>
              <span class="font-medium">{{ formatMoney(usedMargin) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.marginLevel') }}</span>
              <span class="font-medium">{{ hideBalances ? '****' : marginLevel }}</span>
            </div>
            <div class="border-t border-surface-700/60 pt-3.5 flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.activePL') }}</span>
              <span dir="ltr" class="font-medium" :class="getPLClass(totalActivePL)">
                {{ signedMoney(totalActivePL) }}
              </span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-surface-400">{{ t('trade.closedPL') }}</span>
              <span dir="ltr" class="font-medium" :class="getPLClass(closedPL)">
                {{ signedMoney(closedPL) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Quick links -->
        <div class="bg-surface-800 rounded-2xl overflow-hidden">
          <router-link
            :to="{ name: 'user.transactions' }"
            class="flex items-center justify-between px-5 py-4 hover:bg-surface-700/50 transition-colors"
          >
            <span class="flex items-center gap-3 text-sm">
              <i class="pi pi-history text-primary-400"></i>
              {{ t('user.transactions') }}
            </span>
            <i class="pi pi-angle-right text-surface-500 rtl:rotate-180"></i>
          </router-link>
        </div>

        <!-- Withdraw entry -->
        <div class="text-center pt-2">
          <router-link
            :to="{ name: 'user.withdraw' }"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-primary-500/10 text-primary-400 border border-primary-500/30 hover:bg-primary-500/20 transition-colors"
          >
            <i class="pi pi-arrow-circle-up text-sm"></i>
            {{ t('wallet.withdrawFunds') }}
          </router-link>
        </div>
      </template>
    </div>
  </div>
</template>
