<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'
import { setExtraSubscriptions, clearExtraSubscriptions } from '@/utils/symbolPriceWebSocket'
import LivePriceCell from '@/components/common/LivePriceCell.vue'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const tradeDashboard = useTradeDashboardStore()
const { totalActivePL } = useActiveOrdersLive()

// This dashboard is mobile-only: on md+ viewports (where the bottom nav is
// hidden) keep the pre-existing behavior of landing on the trade page.
onMounted(() => {
  if (window.matchMedia('(min-width: 768px)').matches) {
    router.replace({ name: 'live.trade' })
  }
})

// Shares the masking preference with WalletView so the eye toggle is consistent
const hideBalances = ref(localStorage.getItem('hideWalletBalances') === '1')
const toggleBalances = () => {
  hideBalances.value = !hideBalances.value
  localStorage.setItem('hideWalletBalances', hideBalances.value ? '1' : '0')
}

// The backend has no profile photo field, so generate a unique, consistent
// illustrated avatar per user (Binance-style) and fall back to initials.
const avatarFailed = ref(false)
const avatarUrl = computed(() => {
  const seed = authStore.user?.email || authStore.getUserName || 'trader'
  return `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,ffd5dc,ffdfbf`
})

const userInitials = computed(() => {
  const user = authStore.user
  if (!user) return 'U'
  const first = (user.name || '').charAt(0)
  const last = (user.l_name || '').charAt(0)
  return `${first}${last}`.toUpperCase() || 'U'
})

const accountVerify = computed(() => authStore.user?.account_verify)
const isVerified = computed(() => accountVerify.value === 'Verified')
const isUnderReview = computed(() => accountVerify.value === 'Under Review')

// "Balance" = withdrawable (excludes non-withdrawable bonus/loan).
const balance = computed(
  () =>
    parseFloat(
      tradeDashboard.userData.withdrawable_balance ?? tradeDashboard.userData.user_balance,
    ) || 0,
)
// Full account total — drives Equity and the P/L percentage.
const totalBalance = computed(() => parseFloat(tradeDashboard.userData.user_balance) || 0)
// Same formula as the Live Trade stats cards and WalletView.
// Equity = balance + unrealised P/L of open trades. Realised P/L is already
// credited to the balance when a trade closes, so adding closed_pl here would
// count every closed trade twice.
const equity = computed(() => totalBalance.value + (Number(totalActivePL.value) || 0))

const activePLPercent = computed(() => {
  if (totalBalance.value <= 0) return null
  return ((totalActivePL.value / totalBalance.value) * 100).toFixed(2)
})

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

const openPositionsCount = computed(() => tradeDashboard.activeOrders.length)

// --- Markets section: category tabs + symbol list, like SearchSymbol.vue ---
const specialForexToCommd = ['XAU', 'XAG', 'XPF']
const getDisplayMarket = (symbol) => {
  if (symbol.market === 'Forex' && specialForexToCommd.includes(symbol.base_curr)) {
    return 'Commd'
  }
  return symbol.market
}

// Admin-curated favourites (is_favourite flag from /symbol-list) get their own
// tab, shown first and selected by default when any exist.
const FAVOURITES_TAB = '__favourites__'
const favouriteSymbols = computed(() =>
  (tradeDashboard.symbolList.symbols || []).filter((symbol) => symbol.is_favourite),
)

const marketTabs = computed(() => {
  const markets = [...new Set(tradeDashboard.symbolList.markets || [])]
  return favouriteSymbols.value.length ? [FAVOURITES_TAB, ...markets] : markets
})

const tabLabel = (tab) => (tab === FAVOURITES_TAB ? t('home.favourites') : tab)

const activeMarketTab = ref(null)

watch(
  marketTabs,
  (tabs) => {
    // Default to the first tab; also snap to Favourites once it first appears.
    if (!activeMarketTab.value && tabs.length > 0) {
      activeMarketTab.value = tabs[0]
    } else if (!tabs.includes(activeMarketTab.value)) {
      activeMarketTab.value = tabs[0] ?? null
    }
  },
  { immediate: true },
)

const marketSymbols = computed(() => {
  if (activeMarketTab.value === FAVOURITES_TAB) {
    return favouriteSymbols.value.slice(0, 12)
  }
  return (tradeDashboard.symbolList.symbols || [])
    .filter((symbol) => getDisplayMarket(symbol) === activeMarketTab.value)
    .slice(0, 12)
})

const symbolName = (symbol) =>
  `${symbol.base_curr}${symbol.quote_curr ? '/' + symbol.quote_curr : ''}`

const pairOf = (symbol) => `${symbol.base_curr}${symbol.quote_curr || ''}`

// Live bid/ask for a symbol from the WebSocket feed. Buy = ask (ap), Sell = bid (bp).
const livePriceFor = (symbol) => tradeDashboard.livePrice[pairOf(symbol)] || null

const marketParam = (market) => {
  const m = (market || '').toLowerCase()
  if (m.includes('crypto')) return 'crypto'
  if (m.includes('forex')) return 'forex'
  if (m.includes('stock')) return 'stock'
  if (m.includes('commd')) return 'commd'
  if (m.includes('cfd')) return 'cfd'
  return m
}

// Map a symbol's market to its open/closed status key (mirrors BuySellForm so
// the home list and the trade page agree). Stock/Commd/Indices → equity.
const marketStatusKeyFor = (market) => {
  const m = (market || '').toLowerCase()
  if (m.includes('crypto')) return 'crypto'
  if (m.includes('forex')) return 'forex'
  if (m.includes('cfd')) return 'cfd'
  if (m.includes('stock') || m.includes('commd') || m.includes('indices')) return 'equity'
  return null
}

// When a symbol's market is closed the API feeds 0 prices, so we show a "Market
// Closed" badge instead of a misleading 0.
const isSymbolMarketClosed = (symbol) => {
  const key = marketStatusKeyFor(symbol?.market)
  if (!key) return false
  const status = tradeDashboard.marketStatus?.[key]
  return status ? status !== 'open' : false
}

// Keep the WebSocket subscribed to exactly the symbols currently shown so their
// Buy/Sell prices stream live. Re-runs when the market tab or symbol list changes.
watch(
  marketSymbols,
  (symbols) => {
    const pairs = []
    const dataMap = {}
    symbols.forEach((symbol) => {
      const pair = pairOf(symbol)
      pairs.push(pair)
      dataMap[pair] = {
        market: marketParam(symbol.market),
        base_curr: symbol.base_curr,
        quote_curr: symbol.quote_curr || '',
      }
    })
    setExtraSubscriptions(pairs, dataMap)
  },
  { immediate: true },
)

onUnmounted(() => {
  clearExtraSubscriptions()
})

const openSymbol = (symbol) => {
  tradeDashboard.setSelectedSymbol(symbol)
  router.push('/live-trade')
}

const iconFallback = (event, symbol) => {
  event.target.src = 'https://placehold.co/32x32/4B5563/FFFFFF?text=' + (symbol.base_curr || '?')[0]
}
</script>

<template>
  <div class="min-h-screen bg-surface-900 text-white">
    <div class="max-w-md mx-auto px-4 pt-4 pb-8">
      <!-- Profile row -->
      <div class="flex items-start justify-between mb-6">
        <div class="flex items-center gap-3">
          <img
            v-if="!avatarFailed"
            :src="avatarUrl"
            :alt="authStore.getUserName"
            class="w-12 h-12 rounded-full bg-surface-800 object-cover"
            @error="avatarFailed = true"
          />
          <div
            v-else
            class="w-12 h-12 rounded-full bg-primary-600 text-on-primary flex items-center justify-center font-bold"
          >
            {{ userInitials }}
          </div>
          <div>
            <div class="font-semibold text-base leading-tight">{{ authStore.getUserName }}</div>
            <router-link
              v-if="!isVerified"
              :to="{ name: 'user.kyc' }"
              class="inline-flex items-center gap-1.5 mt-1.5 bg-surface-800 rounded-full ps-2 pe-1.5 py-1 text-[11px] transition-colors hover:bg-surface-700"
              :class="isUnderReview ? 'text-yellow-400' : 'text-primary-400'"
            >
              <i class="pi text-[10px]" :class="isUnderReview ? 'pi-clock' : 'pi-shield'"></i>
              {{ isUnderReview ? t('home.underReview') : t('home.verifyNow') }}
              <i class="pi pi-angle-right text-[9px] rtl:rotate-180"></i>
            </router-link>
            <span
              v-else
              class="inline-flex items-center gap-1.5 mt-1.5 bg-surface-800 rounded-full px-2 py-1 text-[11px] text-green-400"
            >
              <i class="pi pi-verified text-[10px]"></i>
              {{ t('home.verified') }}
            </span>
          </div>
        </div>
        <router-link
          :to="{ name: 'user.settings' }"
          class="w-9 h-9 flex items-center justify-center rounded-full text-surface-400 hover:text-white hover:bg-surface-800 transition-colors"
          :aria-label="t('common.settings')"
        >
          <i class="pi pi-pencil text-sm"></i>
        </router-link>
      </div>

      <!-- Skeleton while dashboard data loads -->
      <template v-if="!tradeDashboard.isInitialized">
        <div class="animate-pulse space-y-3 mb-6">
          <div class="h-3 w-24 bg-surface-800 rounded"></div>
          <div class="h-9 w-48 bg-surface-800 rounded"></div>
          <div class="h-3 w-32 bg-surface-800 rounded"></div>
        </div>
        <div class="h-11 bg-surface-800 rounded-xl animate-pulse mb-4"></div>
        <div class="grid grid-cols-3 gap-2 mb-6">
          <div v-for="n in 3" :key="n" class="h-10 bg-surface-800 rounded-lg animate-pulse"></div>
        </div>
        <div class="space-y-3">
          <div v-for="n in 4" :key="n" class="flex items-center gap-3 animate-pulse">
            <div class="w-8 h-8 rounded-full bg-surface-800"></div>
            <div class="h-3 w-28 bg-surface-800 rounded"></div>
          </div>
        </div>
      </template>

      <template v-else>
        <!-- Est. Total Value (flat, Binance-style) -->
        <div class="mb-5">
          <div class="flex items-center gap-2 text-xs text-surface-400">
            {{ t('home.estTotalValue') }}
            <button
              type="button"
              class="text-surface-400 hover:text-white transition-colors"
              :aria-label="t('wallet.toggleBalances')"
              @click="toggleBalances"
            >
              <i class="pi text-xs" :class="hideBalances ? 'pi-eye-slash' : 'pi-eye'"></i>
            </button>
          </div>
          <div class="text-[28px] font-bold tracking-tight leading-tight mt-1">
            {{ formatMoney(equity) }}
          </div>
          <div class="text-xs text-surface-500 mt-0.5">
            {{ t('trade.balance') }} ≈ {{ formatMoney(balance) }}
          </div>
          <div class="flex items-center gap-2 text-xs mt-2">
            <span class="text-surface-400">{{ t('trade.activePL') }}</span>
            <span dir="ltr" class="font-medium" :class="getPLClass(totalActivePL)">
              {{ signedMoney(totalActivePL)
              }}<template v-if="activePLPercent !== null && !hideBalances">
                ({{ activePLPercent }}%)</template
              >
            </span>
          </div>
        </div>

        <!-- Quick actions (Deposit stays primary) -->
        <div class="grid grid-cols-2 gap-2 mb-2">
          <router-link
            :to="{ name: 'user.deposit' }"
            class="flex items-center justify-center py-2.5 rounded-lg text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-on-primary transition-colors"
          >
            {{ t('user.deposit') }}
          </router-link>
          <router-link
            :to="{ name: 'ai-technology' }"
            class="flex items-center justify-center py-2.5 px-1 rounded-lg text-[13px] font-medium text-center leading-tight bg-surface-800 hover:bg-surface-700 text-surface-200 transition-colors"
          >
            {{ t('trade.aiPlan') }}
          </router-link>
        </div>

        <!-- Decorative sparkline (same convention as the LiveTrade stat cards) -->
        <svg
          class="w-full h-16 text-primary-500 mb-2"
          viewBox="0 0 320 64"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 52 L40 50 L70 46 L95 20 L115 14 L135 34 L160 50 L200 52 L230 48 L250 28 L268 24 L286 40 L320 50"
            stroke="currentColor"
            stroke-width="1.5"
            vector-effect="non-scaling-stroke"
          />
        </svg>

        <!-- Open positions strip -->
        <router-link
          v-if="openPositionsCount > 0"
          :to="{ name: 'orders' }"
          class="flex items-center justify-between bg-surface-800/60 rounded-xl px-4 py-3 mb-6 hover:bg-surface-700/60 transition-colors"
        >
          <span class="flex items-center gap-2 text-sm text-surface-300">
            <i class="pi pi-chart-line text-primary-400"></i>
            {{ t('home.openPositions') }}
            <span
              class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary-500/20 text-primary-400"
            >
              {{ openPositionsCount }}
            </span>
          </span>
          <span dir="ltr" class="text-sm font-bold" :class="getPLClass(totalActivePL)">
            {{ signedMoney(totalActivePL) }}
          </span>
        </router-link>

        <!-- Markets -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-base font-semibold">{{ t('home.markets') }}</h2>
            <router-link
              :to="{ name: 'live.trade' }"
              class="flex items-center gap-1 text-xs text-surface-400 hover:text-surface-200 transition-colors"
            >
              {{ t('home.more') }}
              <i class="pi pi-angle-right text-[10px] rtl:rotate-180"></i>
            </router-link>
          </div>

          <!-- Market category tabs -->
          <div
            v-if="marketTabs.length"
            class="flex gap-5 overflow-x-auto border-b border-surface-800 mb-1"
          >
            <button
              v-for="tab in marketTabs"
              :key="tab"
              type="button"
              class="relative pb-2 text-sm whitespace-nowrap transition-colors flex items-center gap-1"
              :class="
                activeMarketTab === tab
                  ? 'text-white font-medium'
                  : 'text-surface-500 hover:text-surface-300'
              "
              @click="activeMarketTab = tab"
            >
              <i
                v-if="tab === FAVOURITES_TAB"
                class="pi pi-star-fill text-[11px] text-yellow-400"
              ></i>
              {{ tabLabel(tab) }}
              <span
                v-if="activeMarketTab === tab"
                class="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary-500"
              ></span>
            </button>
          </div>

          <div v-if="marketSymbols.length === 0" class="text-center py-8 text-surface-500 text-sm">
            {{ t('trade.noSymbolsAvailable') }}
          </div>

          <template v-else>
            <!-- Column header -->
            <div class="flex items-center gap-3 px-1 pt-2.5 pb-1.5 text-[11px] text-surface-500">
              <span class="w-7 shrink-0"></span>
              <span class="flex-1 min-w-0">{{ t('home.pairs') }}</span>
              <span class="w-[84px] text-end shrink-0">{{ t('trade.buy') }}</span>
              <span class="w-[84px] text-end shrink-0">{{ t('trade.sell') }}</span>
            </div>

            <!-- Rows (scrollable, live buy/sell prices) -->
            <div class="max-h-80 overflow-y-auto">
              <button
                v-for="symbol in marketSymbols"
                :key="symbol.id"
                type="button"
                class="w-full flex items-center gap-3 px-1 py-2.5 border-b border-surface-800/50 last:border-0 hover:bg-surface-800/40 transition-colors"
                @click="openSymbol(symbol)"
              >
                <img
                  :src="symbol.pair_icon"
                  :alt="symbolName(symbol)"
                  class="w-7 h-7 rounded-full shrink-0"
                  @error="iconFallback($event, symbol)"
                />
                <span class="flex-1 min-w-0 text-start text-sm font-semibold truncate">
                  {{ symbolName(symbol) }}
                </span>
                <span
                  v-if="isSymbolMarketClosed(symbol)"
                  class="shrink-0 inline-flex items-center gap-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                >
                  <i class="pi pi-lock text-[8px]"></i>{{ t('trade.marketClosed') }}
                </span>
                <template v-else>
                  <span class="w-[84px] text-end text-[13px] shrink-0 overflow-hidden">
                    <LivePriceCell :value="livePriceFor(symbol)?.ap" />
                  </span>
                  <span class="w-[84px] text-end text-[13px] shrink-0 overflow-hidden">
                    <LivePriceCell :value="livePriceFor(symbol)?.bp" />
                  </span>
                </template>
              </button>
            </div>
          </template>
        </div>
      </template>
    </div>
  </div>
</template>
