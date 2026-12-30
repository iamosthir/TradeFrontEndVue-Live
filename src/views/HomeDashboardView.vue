<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'
import { setExtraSubscriptions, clearExtraSubscriptions } from '@/utils/symbolPriceWebSocket'
import { translateMarket } from '@/utils/marketName'
import LivePriceCell from '@/components/common/LivePriceCell.vue'
import AccountTypeTag from '@/components/common/AccountTypeTag.vue'
import DsUTabs from '@/components/v2/DsUTabs.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

const { t } = useI18n()
const router = useRouter()
const authStore = useAuthStore()
const tradeDashboard = useTradeDashboardStore()
const { totalActivePL, enhancedActiveOrders } = useActiveOrdersLive()

// This dashboard is mobile-only: on viewports where the bottom nav is hidden
// (1024px and up since design v2) keep the pre-existing behavior of landing on
// the trade page.
onMounted(() => {
  if (window.matchMedia('(min-width: 1024px)').matches) {
    router.replace({ name: 'live.trade' })
  }
})

// Shares the masking preference with WalletView so the eye toggle is consistent
const hideBalances = ref(localStorage.getItem('hideWalletBalances') === '1')
const toggleBalances = () => {
  hideBalances.value = !hideBalances.value
  localStorage.setItem('hideWalletBalances', hideBalances.value ? '1' : '0')
}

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
// Equity = balance + excluded ledger entries + active AI principal + unrealised P/L of open
// trades. Realised P/L is already credited to the balance when a trade closes,
// so adding closed_pl here would count every closed trade twice.
const equityAdjustment = computed(() => parseFloat(tradeDashboard.userData.equity_adjustment) || 0)
const equity = computed(
  () => totalBalance.value + equityAdjustment.value + (Number(totalActivePL.value) || 0),
)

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

// Design v2: the same rule, returning the design-system up/down colours.
const getPLClass = (pl) => {
  if (hideBalances.value) return 'ds-t-2'
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'ds-up'
  if (plValue < 0) return 'ds-down'
  return 'ds-t-2'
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

const tabLabel = (tab) => (tab === FAVOURITES_TAB ? t('home.favourites') : translateMarket(tab))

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
  if (m.includes('stock') || m.includes('comm') || m.includes('indices')) return 'equity'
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

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Data, live prices and subscriptions above are
// unchanged; this block only shapes them for the two layouts.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

const initials = computed(() => {
  const u = authStore.user || {}
  const letters = `${(u.name || '').trim().charAt(0)}${(u.l_name || '').trim().charAt(0)}`
  return (letters || authStore.getUserName.charAt(0) || '?').toUpperCase()
})
// The account ID users know (and can sign in with), not the database row id
const userId = computed(() => authStore.user?.account_id ?? '')
const firstName = computed(() => authStore.user?.name || authStore.getUserName)
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return t('home.greetingMorning')
  if (hour < 18) return t('home.greetingAfternoon')
  return t('home.greetingEvening')
})

// Big balance: cents set smaller, as in the mockup.
const splitCents = (text) => {
  const match = /^(.*?)([.,]\d{2})$/.exec(text)
  return match ? [match[1], match[2]] : [text, '']
}
const equityParts = computed(() => splitCents(formatMoney(equity.value)))

const freeMargin = computed(() => parseFloat(tradeDashboard.userData.free_margin) || 0)
const closedPL = computed(() => parseFloat(tradeDashboard.userData.closed_pl) || 0)

const quickActions = computed(() => [
  {
    key: 'deposit',
    icon: 'ph-arrow-down',
    label: t('user.deposit'),
    to: { name: 'user.deposit' },
    primary: true,
  },
  {
    key: 'withdraw',
    icon: 'ph-arrow-up',
    label: t('user.withdraw'),
    to: { name: 'user.withdraw' },
  },
  { key: 'ai', icon: 'ph-cpu', label: t('trade.aiPlan'), to: { name: 'ai-technology' } },
  {
    key: 'history',
    icon: 'ph-clock-counter-clockwise',
    label: t('user.transactions'),
    to: { name: 'user.transactions' },
  },
])

// Phone quick row: Withdraw makes way for Support, placed last (the website
// balance card keeps Withdraw). Wallet, Orders, Plans and Trade are already in the tab bar.
const mobileQuickActions = computed(() => [
  ...quickActions.value.filter((q) => q.key !== 'withdraw'),
  { key: 'support', icon: 'ph-headset', label: t('common.support'), to: { name: 'support' } },
])

// Market tabs for DsUTabs, and the slide direction when switching
const marketTabOptions = computed(() =>
  marketTabs.value.map((tab) => ({
    value: tab,
    label: tabLabel(tab),
    icon: tab === FAVOURITES_TAB ? 'ph-fill ph-star' : '',
  })),
)
const tabTransition = ref('ds-slide-next')
watch(activeMarketTab, (next, prev) => {
  const tabs = marketTabs.value
  tabTransition.value = tabs.indexOf(next) >= tabs.indexOf(prev) ? 'ds-slide-next' : 'ds-slide-prev'
})

// Spread column (website layout): ask minus bid, same decimals as the price cells
const priceDecimals = (n) => {
  const a = Math.abs(n)
  if (a >= 1000) return 2
  if (a >= 100) return 3
  if (a >= 1) return 4
  return 5
}
const spreadFor = (symbol) => {
  const price = livePriceFor(symbol)
  const ask = parseFloat(price?.ap)
  const bid = parseFloat(price?.bp)
  if (isNaN(ask) || isNaN(bid)) return '—'
  return (ask - bid).toFixed(priceDecimals(ask))
}

// Open positions card (website layout)
const positions = computed(() => (enhancedActiveOrders.value || []).slice(0, 5))
const orderName = (order) => `${order.base_c}${order.quote_c ? '/' + order.quote_c : ''}`
const orderMonogram = (order) => (order.base_c || '?').slice(0, 3)
const failedIcons = ref({})
</script>

<template>
  <!-- ======================== App layout ======================== -->
  <div v-if="!isDesktop" class="hm">
    <Teleport defer to="#ds-topbar-actions">
      <button
        type="button"
        class="ds-icon-btn"
        :aria-label="t('wallet.toggleBalances')"
        :aria-pressed="hideBalances"
        @click="toggleBalances"
      >
        <i :class="['ph', hideBalances ? 'ph-eye-slash' : 'ph-eye']"></i>
      </button>
    </Teleport>

    <!-- Profile row -->
    <div class="hm-id ds-pad">
      <RouterLink :to="{ name: 'user.settings' }" class="hm-id-link">
        <span class="ds-avatar">{{ initials }}</span>
        <span class="hm-id-main">
          <span class="hm-name">
            <span class="hm-name-text">{{ authStore.getUserName }}</span>
          </span>
          <span v-if="userId || authStore.clientType" class="hm-id-sub">
            <span v-if="userId" class="ds-ltr">ID {{ userId }}</span>
            <AccountTypeTag :type="authStore.clientType" />
          </span>
        </span>
      </RouterLink>
      <span v-if="isVerified" class="ds-pill ds-pill-up ds-pill-sm">
        <i class="ph-fill ph-seal-check"></i>{{ t('home.verified') }}
      </span>
      <RouterLink
        v-else
        :to="{ name: 'user.fast-kyc' }"
        class="ds-pill ds-pill-sm ds-press"
        :class="isUnderReview ? 'ds-pill-warn' : 'ds-pill-accent'"
      >
        <i :class="['ph', isUnderReview ? 'ph-clock' : 'ph-shield-check']"></i>
        {{ isUnderReview ? t('home.underReview') : t('home.verifyNow') }}
        <i class="ph ph-caret-right ds-flip-rtl"></i>
      </RouterLink>
    </div>

    <!-- Skeleton while dashboard data loads -->
    <template v-if="!tradeDashboard.isInitialized">
      <div class="hm-hero ds-pad" aria-hidden="true">
        <div class="ds-skel" style="width: 110px; height: 12px"></div>
        <div
          class="ds-skel"
          style="width: 210px; height: 40px; margin-top: 12px; border-radius: 12px"
        ></div>
        <div class="ds-skel" style="width: 170px; height: 12px; margin-top: 12px"></div>
      </div>
      <div class="hm-quick ds-pad" aria-hidden="true">
        <div v-for="n in 4" :key="n" class="hm-quick-item">
          <span class="ds-skel ds-round" style="width: 54px; height: 54px"></span>
          <span class="ds-skel" style="width: 44px; height: 10px"></span>
        </div>
      </div>
      <div class="ds-section" aria-hidden="true">
        <div class="ds-pad hm-skel-tabs">
          <div v-for="n in 4" :key="n" class="ds-skel" style="width: 60px; height: 12px"></div>
        </div>
        <div v-for="n in 5" :key="'r' + n" class="hm-mkt-row">
          <span class="ds-skel ds-round" style="width: 36px; height: 36px"></span>
          <span class="ds-skel" style="width: 110px; height: 12px"></span>
          <span></span>
          <span class="ds-skel" style="width: 64px; height: 12px; justify-self: end"></span>
        </div>
      </div>
    </template>

    <template v-else>
      <!-- Est. Total Value -->
      <section class="hm-hero ds-pad">
        <div class="hm-hero-label">{{ t('home.estTotalValue') }}</div>
        <div class="hm-hero-value ds-rise" style="--i: 0">
          <Transition name="ds-money-swap">
            <span :key="hideBalances" class="ds-money" :class="{ 'is-masked': hideBalances }"
              >{{ equityParts[0]
              }}<span v-if="equityParts[1]" class="ds-cents">{{ equityParts[1] }}</span></span
            >
          </Transition>
        </div>
        <div class="hm-hero-sub ds-rise" style="--i: 1">
          {{ t('trade.balance') }} ≈
          <span class="ds-money hm-strong">{{ formatMoney(balance) }}</span>
        </div>
        <div class="hm-hero-pl ds-rise" style="--i: 2">
          <span class="ds-t-3">{{ t('trade.activePL') }}</span>
          <span class="ds-ltr" :class="getPLClass(totalActivePL)"
            >{{ signedMoney(totalActivePL)
            }}<template v-if="activePLPercent !== null && !hideBalances">
              ({{ activePLPercent }}%)</template
            ></span
          >
        </div>
      </section>

      <!-- Quick actions (Deposit stays primary) -->
      <nav class="hm-quick ds-pad" :aria-label="t('common.finance')">
        <RouterLink
          v-for="(q, i) in mobileQuickActions"
          :key="q.key"
          :to="q.to"
          class="hm-quick-item ds-rise"
          :style="{ '--i': i + 2 }"
        >
          <span class="hm-quick-icon" :class="{ 'is-primary': q.primary }"
            ><i :class="['ph', q.icon]"></i
          ></span>
          <span class="hm-quick-label">{{ q.label }}</span>
        </RouterLink>
      </nav>

      <!-- Open positions strip -->
      <div v-if="openPositionsCount > 0" class="ds-pad ds-rise" style="--i: 6">
        <RouterLink :to="{ name: 'orders' }" class="hm-strip ds-card ds-press">
          <span class="hm-strip-icon"><i class="ph ph-chart-line-up"></i></span>
          <span class="hm-strip-main">
            <span class="hm-strip-title">{{ t('home.openPositions') }}</span>
            <span class="hm-strip-sub">{{ t('orders.tabOpen') }} · {{ openPositionsCount }}</span>
          </span>
          <span class="hm-strip-val ds-ltr" :class="getPLClass(totalActivePL)">{{
            signedMoney(totalActivePL)
          }}</span>
          <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
        </RouterLink>
      </div>

      <!-- Markets -->
      <section class="ds-section ds-rise" style="--i: 7">
        <div class="ds-section-head">
          <h2 class="ds-section-title">{{ t('home.markets') }}</h2>
          <RouterLink :to="{ name: 'live.trade' }" class="ds-link-btn"
            >{{ t('home.more') }}<i class="ph ph-caret-right ds-flip-rtl"></i
          ></RouterLink>
        </div>

        <DsUTabs
          v-if="marketTabs.length"
          v-model="activeMarketTab"
          :options="marketTabOptions"
          :label="t('home.markets')"
        />

        <div class="hm-mkt-head">
          <span>{{ t('home.pairs') }}</span
          ><span>{{ t('trade.buy') }}</span
          ><span>{{ t('trade.sell') }}</span>
        </div>
        <div class="ds-swap-area">
          <Transition :name="tabTransition">
            <div :key="activeMarketTab || 'none'">
              <button
                v-for="symbol in marketSymbols"
                :key="symbol.id"
                type="button"
                class="hm-mkt-row ds-press-row"
                @click="openSymbol(symbol)"
              >
                <span class="ds-sym">
                  <img :src="symbol.pair_icon" alt="" @error="iconFallback($event, symbol)" />
                </span>
                <span class="hm-mkt-name">
                  <span class="hm-mkt-sym">{{ symbolName(symbol) }}</span>
                  <span class="hm-mkt-sub">{{ translateMarket(getDisplayMarket(symbol)) }}</span>
                </span>
                <span
                  v-if="isSymbolMarketClosed(symbol)"
                  class="ds-pill ds-pill-down ds-pill-sm hm-closed"
                  ><i class="ph ph-lock-simple"></i>{{ t('trade.marketClosed') }}</span
                >
                <template v-else>
                  <span class="hm-mkt-px"><LivePriceCell :value="livePriceFor(symbol)?.ap" /></span>
                  <span class="hm-mkt-px"><LivePriceCell :value="livePriceFor(symbol)?.bp" /></span>
                </template>
              </button>
              <div v-if="marketSymbols.length === 0" class="ds-empty">
                <div class="ds-empty-icon"><i class="ph ph-magnifying-glass"></i></div>
                <div class="ds-empty-title">{{ t('trade.noSymbolsAvailable') }}</div>
              </div>
            </div>
          </Transition>
        </div>
      </section>
    </template>
  </div>

  <!-- ======================== Website layout ======================== -->
  <div v-else class="ds-page hm-desk">
    <header class="ds-page-head">
      <div>
        <h1 class="ds-h1">{{ greeting }}, {{ firstName }}</h1>
        <p v-if="userId" class="ds-sub">
          <span class="ds-ltr">ID {{ userId }}</span>
        </p>
      </div>
      <div class="ds-page-actions">
        <AccountTypeTag :type="authStore.clientType" />
        <span v-if="isVerified" class="ds-pill ds-pill-up">
          <i class="ph-fill ph-seal-check"></i>{{ t('home.verified') }}
        </span>
        <RouterLink
          v-else
          :to="{ name: 'user.fast-kyc' }"
          class="ds-pill ds-press"
          :class="isUnderReview ? 'ds-pill-warn' : 'ds-pill-accent'"
        >
          <i :class="['ph', isUnderReview ? 'ph-clock' : 'ph-shield-check']"></i>
          {{ isUnderReview ? t('home.underReview') : t('home.verifyNow') }}
        </RouterLink>
      </div>
    </header>

    <div class="ds-cols">
      <div class="ds-span-8 ds-col">
        <!-- Balance -->
        <section class="ds-card hm-balance">
          <template v-if="!tradeDashboard.isInitialized">
            <div class="ds-skel" style="width: 120px; height: 12px"></div>
            <div
              class="ds-skel"
              style="width: 260px; height: 46px; margin-top: 14px; border-radius: 12px"
            ></div>
            <div class="ds-skel" style="width: 360px; height: 12px; margin-top: 22px"></div>
          </template>
          <template v-else>
            <div class="hm-hero-label hm-label-row">
              {{ t('home.estTotalValue') }}
              <button
                type="button"
                class="ds-icon-btn ds-sm"
                :aria-label="t('wallet.toggleBalances')"
                :aria-pressed="hideBalances"
                @click="toggleBalances"
              >
                <i :class="['ph', hideBalances ? 'ph-eye-slash' : 'ph-eye']"></i>
              </button>
            </div>
            <div class="hm-bal-value">
              <Transition name="ds-money-swap">
                <span :key="hideBalances" class="ds-money" :class="{ 'is-masked': hideBalances }"
                  >{{ equityParts[0]
                  }}<span v-if="equityParts[1]" class="ds-cents">{{ equityParts[1] }}</span></span
                >
              </Transition>
            </div>
            <div class="hm-bal-stats">
              <div>
                <span>{{ t('trade.balance') }}</span>
                <span class="ds-money">{{ formatMoney(balance) }}</span>
              </div>
              <div>
                <span>{{ t('trade.activePL') }}</span>
                <span class="hm-pl">
                  <span class="ds-ltr" :class="getPLClass(totalActivePL)">{{
                    signedMoney(totalActivePL)
                  }}</span>
                  <small
                    v-if="activePLPercent !== null && !hideBalances"
                    class="ds-ltr"
                    :class="getPLClass(totalActivePL)"
                    >{{ activePLPercent }}%</small
                  >
                </span>
              </div>
              <div>
                <span>{{ t('trade.freeMargin') }}</span>
                <span class="ds-money">{{ formatMoney(freeMargin) }}</span>
              </div>
              <div>
                <span>{{ t('trade.closedPL') }}</span>
                <span class="ds-ltr" :class="getPLClass(closedPL)">{{
                  signedMoney(closedPL)
                }}</span>
              </div>
            </div>
          </template>
          <div class="hm-bal-actions">
            <RouterLink
              v-for="q in quickActions"
              :key="q.key"
              :to="q.to"
              class="ds-btn"
              :class="
                q.primary
                  ? 'ds-btn-primary'
                  : q.key === 'history'
                    ? 'ds-btn-ghost'
                    : 'ds-btn-secondary'
              "
            >
              <i :class="['ph', q.icon]"></i><span class="ds-btn-label">{{ q.label }}</span>
            </RouterLink>
          </div>
        </section>

        <!-- Markets -->
        <section class="ds-card ds-panel">
          <div class="ds-panel-head">
            <h2 class="ds-h2">{{ t('home.markets') }}</h2>
            <RouterLink :to="{ name: 'live.trade' }" class="ds-link-btn"
              >{{ t('home.more') }}<i class="ph ph-caret-right ds-flip-rtl"></i
            ></RouterLink>
          </div>
          <DsUTabs
            v-if="marketTabs.length"
            v-model="activeMarketTab"
            :options="marketTabOptions"
            :label="t('home.markets')"
          />
          <table class="ds-table">
            <thead>
              <tr>
                <th>{{ t('home.pairs') }}</th>
                <th class="ds-num">{{ t('trade.buy') }}</th>
                <th class="ds-num">{{ t('trade.sell') }}</th>
                <th class="ds-num">{{ t('home.spread') }}</th>
                <th class="ds-act">
                  <span class="sr-only">{{ t('bottomNav.trade') }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="symbol in marketSymbols"
                :key="symbol.id"
                class="is-link"
                @click="openSymbol(symbol)"
              >
                <td>
                  <span class="ds-sym-cell">
                    <span class="ds-sym ds-sm">
                      <img :src="symbol.pair_icon" alt="" @error="iconFallback($event, symbol)" />
                    </span>
                    <span>
                      <b>{{ symbolName(symbol) }}</b>
                      <small>{{ translateMarket(getDisplayMarket(symbol)) }}</small>
                    </span>
                  </span>
                </td>
                <td v-if="isSymbolMarketClosed(symbol)" colspan="3" class="ds-num">
                  <span class="ds-pill ds-pill-down ds-pill-sm"
                    ><i class="ph ph-lock-simple"></i>{{ t('trade.marketClosed') }}</span
                  >
                </td>
                <template v-else>
                  <td class="ds-num"><LivePriceCell :value="livePriceFor(symbol)?.ap" /></td>
                  <td class="ds-num"><LivePriceCell :value="livePriceFor(symbol)?.bp" /></td>
                  <td class="ds-num ds-t-3 ds-ltr">{{ spreadFor(symbol) }}</td>
                </template>
                <td class="ds-act">
                  <button
                    type="button"
                    class="ds-btn ds-btn-tint ds-btn-sm"
                    @click.stop="openSymbol(symbol)"
                  >
                    {{ t('bottomNav.trade') }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="marketSymbols.length === 0" class="ds-empty">
            <div class="ds-empty-icon"><i class="ph ph-magnifying-glass"></i></div>
            <div class="ds-empty-title">{{ t('trade.noSymbolsAvailable') }}</div>
          </div>
        </section>
      </div>

      <div class="ds-span-4 ds-col">
        <!-- Open positions -->
        <section class="ds-card ds-panel">
          <div class="ds-panel-head">
            <h2 class="ds-h2">
              {{ t('home.openPositions') }}
              <span v-if="openPositionsCount" class="ds-seg-count">{{ openPositionsCount }}</span>
            </h2>
            <span class="hm-strong ds-ltr" :class="getPLClass(totalActivePL)">{{
              signedMoney(totalActivePL)
            }}</span>
          </div>
          <div v-if="positions.length" class="ds-list">
            <RouterLink
              v-for="order in positions"
              :key="order.id"
              :to="{ name: 'orders' }"
              class="ds-list-row"
            >
              <span class="ds-sym ds-sm">
                <img
                  v-if="order.symbol?.pair_icon && !failedIcons[order.id]"
                  :src="order.symbol.pair_icon"
                  alt=""
                  @error="failedIcons[order.id] = true"
                />
                <span v-else class="ds-mono-mark">{{ orderMonogram(order) }}</span>
              </span>
              <span class="ds-list-main">
                <b>{{ orderName(order) }}</b>
                <small>
                  <span class="ds-side-tag" :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'">{{
                    order.type === 'buy' ? t('trade.buy') : t('trade.sell')
                  }}</span>
                  <span class="ds-ltr">{{ parseFloat(order.base_amount) }}</span>
                  {{ t('trade.lots') }}
                </small>
              </span>
              <span class="hm-strong ds-ltr" :class="getPLClass(order.calculatedPL)">{{
                signedMoney(order.calculatedPL)
              }}</span>
            </RouterLink>
          </div>
          <p v-else class="hm-muted">{{ t('orders.noActiveOrders') }}</p>
        </section>

        <!-- Verification -->
        <section v-if="!isVerified" class="ds-card ds-panel hm-kyc">
          <span class="hm-kyc-icon"
            ><i :class="['ph', isUnderReview ? 'ph-clock' : 'ph-shield-warning']"></i
          ></span>
          <h2 class="ds-h2">{{ t('trade.accountVerificationRequired') }}</h2>
          <p class="hm-muted">
            {{ isUnderReview ? t('trade.applicationUnderway') : t('trade.accountNotVerified') }}
          </p>
          <RouterLink
            v-if="!isUnderReview"
            :to="{ name: 'user.fast-kyc' }"
            class="ds-btn ds-btn-primary ds-btn-sm"
            >{{ t('home.verifyNow') }}<i class="ph ph-arrow-right ds-flip-rtl"></i
          ></RouterLink>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.hm {
  padding-bottom: 16px;
}
.hm-id {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 4px;
  padding-bottom: 6px;
}
.hm-id-link {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--text);
}
.hm-id-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.hm-name {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 16px;
  font-weight: 620;
  letter-spacing: -0.01em;
}
.hm-name-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hm-id-sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin-top: 2px;
  font-size: 12.5px;
  color: var(--text-3);
}

.hm-hero {
  padding-top: 18px;
  padding-bottom: 6px;
}
.hm-hero-label {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-2);
}
.hm-hero-value {
  position: relative;
  margin-top: 4px;
  font-size: 42px;
  line-height: 1.08;
  font-weight: 650;
  letter-spacing: -0.035em;
}
.hm-hero-value .ds-cents,
.hm-bal-value .ds-cents {
  font-size: 0.62em;
  letter-spacing: -0.02em;
  font-weight: 600;
}
.hm-hero-sub {
  margin-top: 6px;
  font-size: 14px;
  color: var(--text-2);
}
.hm-strong {
  color: var(--text);
  font-weight: 600;
}
.hm-strong.ds-up {
  color: var(--up);
}
.hm-strong.ds-down {
  color: var(--down);
}
.hm-hero-pl {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 4px;
  font-size: 14px;
  font-weight: 550;
}

.hm-quick {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-top: 22px;
}
.hm-quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: inherit;
}
.hm-quick-icon {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 22px;
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
  color: var(--text);
  transition: transform var(--d-press) var(--ease-out);
}
.hm-quick-icon.is-primary {
  background: var(--accent);
  border-color: transparent;
  color: var(--on-accent);
}
.hm-quick-item:active .hm-quick-icon {
  transform: scale(0.9);
}
.hm-quick-label {
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-2);
  text-align: center;
  line-height: 1.2;
}

.hm-strip {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-top: 22px;
  padding: 12px 14px;
  color: var(--text);
}
.hm-strip-icon {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 20px;
}
.hm-strip-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.hm-strip-title {
  font-weight: 600;
  font-size: 15px;
}
.hm-strip-sub {
  font-size: 12.5px;
  color: var(--text-3);
}
.hm-strip-val {
  font-weight: 650;
  font-size: 15.5px;
}

.hm-skel-tabs {
  display: flex;
  gap: 18px;
  margin-bottom: 8px;
}
.hm-mkt-head {
  display: grid;
  grid-template-columns: 1fr 92px 92px;
  gap: 8px;
  padding: 12px var(--gutter) 4px;
  font-size: 12px;
  color: var(--text-3);
}
.hm-mkt-head span:not(:first-child) {
  text-align: end;
}
.hm-mkt-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) 92px 92px;
  align-items: center;
  gap: 8px 12px;
  width: 100%;
  min-height: 60px;
  padding: 8px var(--gutter);
  text-align: start;
  transition: background-color var(--d-fast) ease;
}
.hm-closed {
  grid-column: 3 / span 2;
  justify-self: end;
}
.hm-mkt-name {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.hm-mkt-sym {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.hm-mkt-sub {
  font-size: 12px;
  color: var(--text-3);
}
.hm-mkt-px {
  text-align: end;
  font-size: 14px;
  font-weight: 550;
  white-space: nowrap;
  overflow: hidden;
}

/* ======================== Website layout ======================== */
.hm-balance {
  padding: 26px 28px;
  background:
    radial-gradient(120% 130% at 100% 0%, var(--accent-soft), transparent 58%), var(--bg-raised);
}
[dir='rtl'] .hm-balance {
  background:
    radial-gradient(120% 130% at 0% 0%, var(--accent-soft), transparent 58%), var(--bg-raised);
}
.hm-label-row {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-block: -6px;
}
.hm-bal-value {
  position: relative;
  margin-top: 6px;
  font-size: 54px;
  font-weight: 650;
  letter-spacing: -0.04em;
  line-height: 1.05;
}
.hm-bal-value .ds-cents {
  font-size: 0.55em;
}
.hm-bal-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
}
.hm-bal-stats > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-size: 16px;
  font-weight: 620;
}
.hm-bal-stats > div > span:first-child {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-3);
}
.hm-pl {
  display: flex;
  align-items: baseline;
  gap: 6px;
}
.hm-pl small {
  font-size: 12.5px;
  font-weight: 600;
}
.hm-bal-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 24px;
}
.hm-desk .ds-utabs {
  margin-bottom: 4px;
}
.hm-muted {
  font-size: 13.5px;
  color: var(--text-2);
}
.hm-kyc {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.hm-kyc-icon {
  width: 44px;
  height: 44px;
  margin-bottom: 4px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--warn-soft);
  color: var(--warn);
  font-size: 22px;
}
.hm-kyc .ds-btn {
  margin-top: 6px;
}
</style>
