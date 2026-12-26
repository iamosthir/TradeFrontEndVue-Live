<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import TradingViewChart from './partial/TradingViewChart.vue'
import SearchSymbol from './partial/SearchSymbol.vue'
import BuySellForm from './partial/BuySellForm.vue'
import OrderHistory from './partial/OrderHistory.vue'
import TradeDashboardSkeleton from './partial/TradeDashboardSkeleton.vue'
import AccountStatCard from './partial/AccountStatCard.vue'
import { useAuthStore } from '@/stores/auth'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'
import { translateMarket } from '@/utils/marketName'
import LivePriceCell from '@/components/common/LivePriceCell.vue'
import DsSheet from '@/components/v2/DsSheet.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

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

// Total of the bonuses an admin has credited. They arrive in /financial-logs
// (already loaded with the dashboard) as entries of type "Bonus", whether added
// on the admin panel or synced from the CRM. Signed amounts are summed, so a
// bonus entry booked as negative takes its amount back off.
const bonusTotal = computed(() =>
  (dashboardStore.financialLogs || []).reduce(
    (sum, entry) =>
      String(entry?.type || '')
        .trim()
        .toLowerCase() === 'bonus'
        ? sum + (parseFloat(entry.amount) || 0)
        : sum,
    0,
  ),
)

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
      // Bonus = every admin bonus credit (house money, not withdrawable)
      name: t('trade.bonus'),
      price: `$${bonusTotal.value.toFixed(2)}`,
      gradient: 'from-primary-500 to-primary-600',
      icon: 'pi pi-gift',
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
// Design v2: the same rule, returning the design-system up/down colours.
const plClass = computed(() => {
  if (hideBalances.value) return ''
  if (totalActivePL.value > 0) return 'ds-up'
  if (totalActivePL.value < 0) return 'ds-down'
  return ''
})

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Data, stats and live P/L above are unchanged;
// this block shapes them for the app (sheets) and website (terminal) layouts.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

// App chart (mockup): timeframe chips and candles / line, driving the
// TradingView widget's interval and style
const CHART_TIMEFRAMES = [
  { label: '1m', interval: '1' },
  { label: '5m', interval: '5' },
  { label: '15m', interval: '15' },
  { label: '1H', interval: '60' },
  { label: '4H', interval: '240' },
  { label: '1D', interval: 'D' },
]
const chartInterval = ref('15')
const chartType = ref('candles')
const chartStyle = computed(() => (chartType.value === 'candles' ? '1' : '2'))

// The selected symbol, as shown in the symbol picker and the price bar
const selectedSymbol = computed(() => dashboardStore.selectedSymbol)
const symbolLabel = computed(() => {
  const s = selectedSymbol.value
  if (!s) return '—'
  return `${s.base_curr || ''}${s.quote_curr ? '/' + s.quote_curr : ''}`
})
const marketLabel = computed(() =>
  selectedSymbol.value
    ? `${translateMarket(selectedSymbol.value.market)} ${t('trade.market')}`
    : '',
)
const symbolIconFailed = ref(false)
watch(
  () => selectedSymbol.value?.id,
  () => {
    symbolIconFailed.value = false
  },
)

// Live bid/ask for the selected symbol (same store the order form reads)
const quote = computed(() => {
  const s = selectedSymbol.value
  if (!s) return null
  return dashboardStore.livePrice?.[`${s.base_curr || ''}${s.quote_curr || ''}`] || null
})
const bid = computed(() => parseFloat(quote.value?.bp) || 0)
const ask = computed(() => parseFloat(quote.value?.ap) || 0)
const midPrice = computed(() => (bid.value && ask.value ? (bid.value + ask.value) / 2 : null))
const priceDecimals = (n) => {
  const a = Math.abs(n)
  if (a >= 1000) return 2
  if (a >= 100) return 3
  if (a >= 1) return 4
  return 5
}
const fmtPrice = (n) => (n ? n.toFixed(priceDecimals(n)) : '—')
const spread = computed(() =>
  bid.value && ask.value ? (ask.value - bid.value).toFixed(priceDecimals(ask.value)) : '—',
)
const leverage = computed(() => authStore.user?.leverage_amount || null)

// Open / closed for the selected symbol's market (same mapping as the order form)
const marketOpen = computed(() => {
  const m = (selectedSymbol.value?.market || '').toLowerCase()
  let key = null
  if (m.includes('crypto')) key = 'crypto'
  else if (m.includes('forex')) key = 'forex'
  else if (m.includes('cfd')) key = 'cfd'
  else if (m.includes('stock') || m.includes('comm') || m.includes('indices')) key = 'equity'
  if (!key || !dashboardStore.marketStatus) return false
  return dashboardStore.marketStatus[key] === 'open'
})

// Sheets: symbol search, order ticket (the old trading dialog), stats
const symbolSheetOpen = ref(false)
const ticketSide = ref('buy')
const openTicket = (side) => {
  ticketSide.value = side
  showTradingDialog.value = true
}
// Picking a symbol closes the symbol sheet
watch(
  () => selectedSymbol.value?.id,
  () => {
    symbolSheetOpen.value = false
  },
)

// Desktop account strip: Equity first and larger, the others in their usual
// order (same figures as statsCards, nothing recalculated)
const acctStats = computed(() => {
  const cards = statsCards.value
  const lead = cards[1] ? [{ ...cards[1], lead: true }] : []
  return [...lead, ...cards.filter((_, i) => i !== 1)]
})

// Icon cards: a bold Phosphor icon and a colour per figure. Keyed by each
// card's existing `icon` (the old design's PrimeIcons), so statsCards is untouched.
const STAT_LOOK = {
  'pi pi-chart-bar': { icon: 'ph-chart-line-up', hue: 'emerald' }, // Equity
  'pi pi-wallet': { icon: 'ph-wallet', hue: 'blue' }, // Balance
  'pi pi-gift': { icon: 'ph-gift', hue: 'amber' }, // Bonus
  'pi pi-money-bill': { icon: 'ph-coins', hue: 'cyan' }, // Free Margin
  'pi pi-chart-line': { icon: 'ph-pulse', hue: 'indigo' }, // Active P/L
  'pi pi-check-circle': { icon: 'ph-seal-check', hue: 'teal' }, // Closed P/L
  'pi pi-percentage': { icon: 'ph-lock-key', hue: 'rose' }, // Used Margin
  'pi pi-shield': { icon: 'ph-gauge', hue: 'violet' }, // Margin Level
}
const lookOf = (stat) => STAT_LOOK[stat.icon] || { icon: 'ph-chart-bar', hue: 'blue' }

// Stat card colours (statsCards keeps its own rule)
const toneOf = (priceColor) =>
  priceColor === 'text-green-400' ? 'ds-up' : priceColor === 'text-red-400' ? 'ds-down' : ''

const kycTitle = computed(() =>
  isUnderReview.value ? t('trade.accountUnderReview') : t('trade.accountVerificationRequired'),
)
const kycLink = computed(() =>
  isUnderReview.value ? t('trade.checkStatusHere') : t('trade.clickToVerify'),
)
</script>

<template>
  <!-- Show skeleton while loading -->
  <TradeDashboardSkeleton v-if="isLoading" />

  <!-- ======================== App layout ======================== -->
  <div v-else-if="!isDesktop" class="lt">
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
      <button
        type="button"
        class="ds-icon-btn"
        :aria-label="t('trade.searchSymbol')"
        @click="symbolSheetOpen = true"
      >
        <i class="ph ph-magnifying-glass"></i>
      </button>
    </Teleport>

    <!-- Verification Alert -->
    <div v-if="showKycAlert" class="ds-pad lt-kyc">
      <div class="ds-banner lt-banner" :class="{ 'ds-info': isUnderReview }" role="status">
        <i :class="['ph-fill', isUnderReview ? 'ph-clock' : 'ph-warning']"></i>
        <div>
          <div class="ds-banner-title">{{ kycTitle }}</div>
          <div class="ds-banner-text">
            {{ isUnderReview ? t('trade.applicationUnderway') : t('trade.accountNotVerified') }}
          </div>
          <RouterLink to="/user/kyc" class="ds-link-btn"
            >{{ kycLink }}<i class="ph ph-caret-right ds-flip-rtl"></i
          ></RouterLink>
        </div>
      </div>
    </div>

    <!-- Symbol and market status -->
    <div class="ds-pad lt-head">
      <button type="button" class="lt-picker ds-press" @click="symbolSheetOpen = true">
        <span class="ds-sym">
          <img
            v-if="selectedSymbol?.pair_icon && !symbolIconFailed"
            :src="selectedSymbol.pair_icon"
            alt=""
            @error="symbolIconFailed = true"
          />
          <span v-else class="ds-mono-mark">{{
            (selectedSymbol?.base_curr || '?').slice(0, 3)
          }}</span>
        </span>
        <span class="lt-picker-text">
          <span class="lt-picker-name ds-ltr"
            >{{ symbolLabel }}<i class="ph ph-caret-down"></i
          ></span>
          <span class="lt-picker-sub">{{ marketLabel }}</span>
        </span>
      </button>
      <span class="ds-pill" :class="marketOpen ? 'ds-pill-up' : 'ds-pill-down'">
        <span v-if="marketOpen" class="ds-live-dot"></span>
        <i v-else class="ph ph-lock-simple"></i>
        {{ marketOpen ? t('trade.live') : t('trade.marketClosed') }}
      </span>
    </div>

    <!-- Price -->
    <div class="ds-pad lt-price">
      <div class="lt-mid"><LivePriceCell :value="midPrice" /></div>
      <div class="lt-quotes">
        <span
          >{{ t('trade.bid') }} <b class="ds-ltr">{{ fmtPrice(bid) }}</b></span
        >
        <span
          >{{ t('trade.ask') }} <b class="ds-ltr">{{ fmtPrice(ask) }}</b></span
        >
        <span
          >{{ t('home.spread') }} <b class="ds-ltr">{{ spread }}</b></span
        >
      </div>
    </div>

    <!-- Trading Chart (mockup: timeframe chips and chart type, then the chart) -->
    <section class="lt-chart" :aria-label="t('trade.liveTradingChart')">
      <div class="lt-chart-tools">
        <div class="lt-tf-row" role="tablist" :aria-label="t('trade.timeframe')">
          <button
            v-for="tf in CHART_TIMEFRAMES"
            :key="tf.interval"
            type="button"
            role="tab"
            class="lt-tf"
            :class="{ 'is-active': chartInterval === tf.interval }"
            :aria-selected="chartInterval === tf.interval"
            @click="chartInterval = tf.interval"
          >
            {{ tf.label }}
          </button>
        </div>
        <div
          class="ds-seg lt-chart-type"
          :style="{ '--n': 2, '--i': chartType === 'candles' ? 0 : 1 }"
          role="tablist"
          :aria-label="t('trade.chartType')"
        >
          <span class="ds-seg-thumb" aria-hidden="true"></span>
          <button
            type="button"
            role="tab"
            class="ds-seg-btn"
            :class="{ 'is-active': chartType === 'candles' }"
            :aria-selected="chartType === 'candles'"
            :aria-label="t('trade.candles')"
            @click="chartType = 'candles'"
          >
            <i class="ph ph-chart-bar"></i>
          </button>
          <button
            type="button"
            role="tab"
            class="ds-seg-btn"
            :class="{ 'is-active': chartType === 'line' }"
            :aria-selected="chartType === 'line'"
            :aria-label="t('trade.line')"
            @click="chartType = 'line'"
          >
            <i class="ph ph-chart-line"></i>
          </button>
        </div>
      </div>
      <div class="lt-chart-frame">
        <TradingViewChart compact :interval="chartInterval" :chart-style="chartStyle" />
      </div>
    </section>

    <!-- Account -->
    <section class="ds-section">
      <div class="ds-section-head">
        <h2 class="ds-section-title">{{ t('trade.accountStats') }}</h2>
        <button type="button" class="ds-link-btn" @click="showStatsDialog = true">
          {{ t('trade.stats') }}<i class="ph ph-caret-right ds-flip-rtl"></i>
        </button>
      </div>
      <div class="ds-rail lt-acct-rail">
        <AccountStatCard
          :label="t('trade.balance')"
          :value="formatMoney(balance)"
          icon="ph-wallet"
          hue="blue"
        />
        <AccountStatCard
          :label="t('trade.bonus')"
          :value="formatMoney(bonusTotal)"
          icon="ph-gift"
          hue="amber"
        />
        <AccountStatCard
          :label="t('trade.profitLoss')"
          :value="signedMoney(totalActivePL)"
          :tone="plClass"
          icon="ph-pulse"
          hue="indigo"
        />
        <AccountStatCard
          :label="t('trade.freeMargin')"
          :value="formatMoney(freeMargin)"
          icon="ph-coins"
          hue="cyan"
        />
        <AccountStatCard
          :label="t('trade.usedMargin')"
          :value="formatMoney(usedMargin)"
          icon="ph-lock-key"
          hue="rose"
        />
      </div>
    </section>

    <!-- Plans -->
    <div class="ds-pad lt-links">
      <RouterLink :to="{ name: 'ai-technology' }" class="lt-link ds-card ds-press">
        <span class="lt-link-icon"><i class="ph ph-cpu"></i></span>
        <span class="lt-link-label">{{ t('trade.aiPlan') }}</span>
        <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
      </RouterLink>
      <RouterLink :to="{ name: 'packages' }" class="lt-link ds-card ds-press">
        <span class="lt-link-icon"><i class="ph ph-briefcase"></i></span>
        <span class="lt-link-label">{{ t('trade.investmentPlan') }}</span>
        <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
      </RouterLink>
    </div>

    <!-- Order History: kept mounted as before (it polls for auto-closed orders);
         hidden on phones, where the Orders tab covers it -->
    <section class="ds-pad lt-orders-app">
      <div class="ds-card lt-orders-card"><OrderHistory /></div>
    </section>

    <!-- Sell / Buy -->
    <div class="lt-bar">
      <button type="button" class="lt-trade-btn is-sell" @click="openTicket('sell')">
        <span class="lt-trade-k">{{ t('trade.sell') }}</span>
        <span class="lt-trade-v ds-ltr">
          <template v-if="marketOpen">{{ fmtPrice(bid) }}</template>
          <template v-else><i class="ph ph-lock-simple"></i>{{ t('trade.marketClosed') }}</template>
        </span>
      </button>
      <button type="button" class="lt-trade-btn is-buy" @click="openTicket('buy')">
        <span class="lt-trade-k">{{ t('trade.buy') }}</span>
        <span class="lt-trade-v ds-ltr">
          <template v-if="marketOpen">{{ fmtPrice(ask) }}</template>
          <template v-else><i class="ph ph-lock-simple"></i>{{ t('trade.marketClosed') }}</template>
        </span>
      </button>
    </div>

    <!-- Symbol search -->
    <DsSheet v-model:open="symbolSheetOpen" :title="t('home.markets')" large flush>
      <SearchSymbol />
    </DsSheet>

    <!-- Order ticket (the mobile trading dialog) -->
    <DsSheet v-model:open="showTradingDialog" :title="t('trade.placeOrder')" large>
      <BuySellForm :side="ticketSide" confirm-style="slide" />
    </DsSheet>

    <!-- Mobile Stats Dialog -->
    <DsSheet v-model:open="showStatsDialog" :title="t('trade.accountStats')">
      <div class="ds-grid-2 lt-stats-grid">
        <AccountStatCard
          v-for="stat in statsCards"
          :key="stat.name"
          :label="stat.name"
          :value="stat.price"
          :tone="toneOf(stat.priceColor)"
          :icon="lookOf(stat).icon"
          :hue="lookOf(stat).hue"
        />
      </div>
    </DsSheet>
  </div>

  <!-- ======================== Website layout ======================== -->
  <div v-else class="lt-desk">
    <!-- Account figures: first thing on the screen, pinned under the header -->
    <div class="lt-acct-bar">
      <section class="lt-acct" :aria-label="t('trade.accountStats')">
        <h2 class="sr-only">{{ t('trade.accountStats') }}</h2>
        <div class="lt-acct-list">
          <AccountStatCard
            v-for="stat in acctStats"
            :key="stat.name"
            :label="stat.name"
            :value="stat.price"
            :tone="toneOf(stat.priceColor)"
            :icon="lookOf(stat).icon"
            :hue="lookOf(stat).hue"
            :lead="stat.lead"
          />
        </div>
      </section>
    </div>

    <aside class="ds-card lt-markets">
      <div class="lt-panel-head">
        <h2 class="ds-h2">{{ t('home.markets') }}</h2>
      </div>
      <SearchSymbol compact />
    </aside>

    <section class="lt-center">
      <!-- Verification Alert -->
      <div
        v-if="showKycAlert"
        class="ds-banner lt-banner"
        :class="{ 'ds-info': isUnderReview }"
        role="status"
      >
        <i :class="['ph-fill', isUnderReview ? 'ph-clock' : 'ph-warning']"></i>
        <div class="lt-banner-line">
          <span class="ds-banner-title">{{ kycTitle }}</span>
          <span class="ds-banner-text">{{
            isUnderReview ? t('trade.applicationUnderway') : t('trade.accountNotVerified')
          }}</span>
          <RouterLink to="/user/kyc" class="ds-link-btn"
            >{{ kycLink }}<i class="ph ph-caret-right ds-flip-rtl"></i
          ></RouterLink>
        </div>
      </div>

      <!-- Symbol bar -->
      <div class="ds-card lt-symbar">
        <button type="button" class="lt-picker ds-press" @click="symbolSheetOpen = true">
          <span class="ds-sym">
            <img
              v-if="selectedSymbol?.pair_icon && !symbolIconFailed"
              :src="selectedSymbol.pair_icon"
              alt=""
              @error="symbolIconFailed = true"
            />
            <span v-else class="ds-mono-mark">{{
              (selectedSymbol?.base_curr || '?').slice(0, 3)
            }}</span>
          </span>
          <span class="lt-picker-text">
            <span class="lt-picker-name ds-ltr"
              >{{ symbolLabel }}<i class="ph ph-caret-down"></i
            ></span>
            <span class="lt-picker-sub">{{ marketLabel }}</span>
          </span>
        </button>
        <div class="lt-symbar-mid"><LivePriceCell :value="midPrice" /></div>
        <dl class="lt-symbar-stats">
          <div>
            <dt>{{ t('trade.bid') }}</dt>
            <dd class="ds-ltr">{{ fmtPrice(bid) }}</dd>
          </div>
          <div>
            <dt>{{ t('trade.ask') }}</dt>
            <dd class="ds-ltr">{{ fmtPrice(ask) }}</dd>
          </div>
          <div>
            <dt>{{ t('home.spread') }}</dt>
            <dd class="ds-ltr">{{ spread }}</dd>
          </div>
          <div v-if="leverage">
            <dt>{{ t('trade.leverage') }}</dt>
            <dd class="ds-ltr">1:{{ leverage }}</dd>
          </div>
        </dl>
        <span class="ds-pill" :class="marketOpen ? 'ds-pill-up' : 'ds-pill-down'">
          <span v-if="marketOpen" class="ds-live-dot"></span>
          <i v-else class="ph ph-lock-simple"></i>
          {{ marketOpen ? t('trade.live') : t('trade.marketClosed') }}
        </span>
      </div>

      <!-- Trading Chart -->
      <div class="ds-card lt-chart-card">
        <h2 class="sr-only">{{ t('trade.liveTradingChart') }}</h2>
        <TradingViewChart />
      </div>

      <!-- Order History -->
      <div class="ds-card lt-orders-card"><OrderHistory /></div>
    </section>

    <aside class="lt-right">
      <section class="ds-card lt-order">
        <div class="lt-panel-head">
          <h2 class="ds-h2">{{ t('trade.placeOrder') }}</h2>
        </div>
        <BuySellForm confirm-style="button" />
      </section>
    </aside>

    <!-- Symbol search (also opened from the symbol bar when the side panel is hidden) -->
    <DsSheet v-model:open="symbolSheetOpen" :title="t('home.markets')" large flush>
      <SearchSymbol />
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.lt {
  /* room for the Sell / Buy bar above the tab bar */
  padding-bottom: 84px;
}
.lt-kyc {
  margin-bottom: 14px;
}
.lt-banner {
  padding: 12px 14px;
}
.lt-banner .ds-link-btn {
  margin-top: 4px;
  font-size: 13.5px;
}
.lt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.lt-picker {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding-block: 4px;
  padding-inline: 4px 12px;
  margin-inline-start: -4px;
  border-radius: var(--r-pill);
  text-align: start;
  transition: background-color var(--d-fast) ease;
}
.lt-picker:active,
.lt-picker:hover {
  background: var(--fill);
}
.lt-picker-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.lt-picker-name {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 19px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.lt-picker-name i {
  font-size: 15px;
  color: var(--text-3);
}
.lt-picker-sub {
  font-size: 12.5px;
  color: var(--text-3);
}
.lt-price {
  margin-top: 14px;
}
.lt-mid {
  font-size: 36px;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.1;
}
.lt-quotes {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-3);
}
.lt-quotes b {
  font-weight: 550;
  color: var(--text-2);
}
.lt-chart {
  margin-top: 18px;
}
.lt-chart-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
  padding-inline: var(--gutter);
}
.lt-tf-row {
  display: flex;
  gap: 2px;
  min-width: 0;
  /* narrow phones: the row scrolls rather than running under the chart type */
  overflow-x: auto;
  scrollbar-width: none;
}
.lt-tf-row::-webkit-scrollbar {
  display: none;
}
@media (max-width: 360px) {
  .lt-tf-row .lt-tf {
    min-width: 32px;
    padding: 0 6px;
  }
  .lt-chart .lt-chart-tools {
    gap: 6px;
  }
  .lt-chart .ds-seg.lt-chart-type {
    width: 72px;
  }
}
.lt-tf {
  flex: none;
  height: 30px;
  min-width: 36px;
  padding: 0 8px;
  border-radius: var(--r-pill);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-3);
  transition:
    background-color var(--d-fast) ease,
    color var(--d-fast) ease,
    transform var(--d-press) var(--ease-out);
}
.lt-tf.is-active {
  background: var(--fill);
  color: var(--text);
}
.lt-tf:active {
  transform: scale(0.92);
}
.ds-seg.lt-chart-type {
  flex: none;
  width: 84px;
}
.lt-chart-type .ds-seg-btn {
  height: 28px;
  padding: 0;
  font-size: 16px;
}
.lt-chart-frame {
  margin: 0 8px;
  overflow: hidden;
  border-radius: var(--r-tile);
}
.lt-links {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 14px;
}
.lt-link {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  color: var(--text);
}
.lt-link-icon {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 18px;
}
.lt-link-label {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.25;
}
.lt-orders-app {
  display: none;
  margin-top: 22px;
}
@media (min-width: 768px) {
  .lt-orders-app {
    display: block;
  }
}
.lt-orders-card {
  padding: 12px 16px 4px;
  min-width: 0;
}
.lt-bar {
  position: fixed;
  z-index: 45;
  inset-inline: 12px;
  bottom: calc(var(--safe-bottom) + var(--tabbar-gap) + var(--tabbar-h) + 10px);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
@media (min-width: 560px) {
  .lt-bar {
    inset-inline: 0;
    width: min(520px, calc(100% - 24px));
    margin-inline: auto;
  }
}
.lt-trade-btn {
  height: 58px;
  border-radius: var(--r-pill);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  color: var(--on-trade);
  box-shadow: var(--shadow-float);
  transition: transform var(--d-press) var(--ease-out);
}
.lt-trade-btn.is-sell {
  background: var(--sell);
}
.lt-trade-btn.is-buy {
  background: var(--buy);
}
.lt-trade-btn:active {
  transform: scale(0.96);
}
.lt-trade-k {
  font-size: 13px;
  font-weight: 600;
  opacity: 0.9;
}
.lt-trade-v {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.lt-trade-v i {
  font-size: 14px;
}
.lt-stats-grid {
  gap: 10px;
  margin: 0;
}
.lt-acct-rail {
  margin: 0;
}
.lt-acct-rail > * {
  width: 168px;
}

/* ======================== Website layout ======================== */
.lt-desk {
  --gutter: 14px;
  --lt-acct-h: 96px; /* the account strip plus the gap under it */
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr) 344px;
  gap: 14px;
  align-items: start;
  padding: 14px 18px 28px;
}
.lt-markets {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: calc(100vh - var(--ds-shell-top) - 28px - var(--lt-acct-h));
  max-height: 980px;
  overflow: hidden;
}
/* Narrower screens: the markets panel folds into the symbol bar's picker */
@media (max-width: 1279px) {
  .lt-markets {
    display: none;
  }
  .lt-desk {
    grid-template-columns: minmax(0, 1fr) 330px;
  }
}
.lt-panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 16px 14px 10px;
}
.lt-center {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.lt-banner-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
}
.lt-banner-line .ds-banner-text {
  margin: 0;
}
.lt-banner-line .ds-link-btn {
  margin: 0;
}
.lt-symbar {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 10px 16px;
}
.lt-symbar .lt-picker {
  flex: none;
}
.lt-symbar-mid {
  font-size: 26px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.lt-symbar-stats {
  flex: 1;
  display: flex;
  gap: 22px;
  margin: 0;
  min-width: 0;
}
.lt-symbar-stats dt {
  font-size: 11.5px;
  color: var(--text-3);
}
.lt-symbar-stats dd {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  white-space: nowrap;
}
@media (max-width: 1439px) {
  .lt-symbar-stats > div:nth-child(4) {
    display: none;
  }
}
.lt-chart-card {
  padding: 8px;
}
.lt-right {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.lt-order {
  padding: 0 16px 16px;
}
.lt-order .lt-panel-head {
  padding-inline: 0;
}
.lt-order :deep(.bsf-opts),
.lt-order :deep(.bsf-sum) {
  background: var(--bg);
}
/* ---- Account strip ---- */
.lt-acct-bar {
  grid-column: 1 / -1;
  position: sticky;
  top: var(--ds-shell-top);
  z-index: 20;
  /* a page-coloured band, so rows scrolling underneath don't show above it */
  margin: -14px 0 0;
  padding-top: 14px;
  background: var(--bg);
}
.lt-acct {
  padding: 0;
}
.lt-acct-list {
  display: grid;
  grid-template-columns: minmax(0, 1.3fr) repeat(7, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}
/* Narrower screens: two rows of four, and the strip scrolls with the page
   (pinned, two rows would cover too much of a short screen) */
@media (max-width: 1199px) {
  .lt-acct-bar {
    position: static;
  }
  .lt-acct-list {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
