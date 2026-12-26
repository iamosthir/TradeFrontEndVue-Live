<template>
  <div class="ss" :class="{ 'is-compact': compact }">
    <!-- 1. Search Input Section -->
    <div class="ss-search">
      <div class="ds-input-wrap">
        <i class="ph ph-magnifying-glass"></i>
        <input
          v-model="searchTerm"
          type="search"
          class="ds-input"
          :placeholder="t('trade.searchSymbol')"
          :aria-label="t('trade.searchSymbol')"
          autocomplete="off"
        />
        <button
          v-if="searchTerm"
          type="button"
          class="ds-icon-btn ds-sm"
          :aria-label="t('common.cancel')"
          @click="searchTerm = ''"
        >
          <i class="ph ph-x"></i>
        </button>
      </div>
    </div>

    <!-- 2. Market tabs (hidden while searching: search covers every market) -->
    <DsUTabs
      v-if="!searchTerm && allTabs.length"
      v-model="activeTab"
      :options="tabOptions"
      :label="t('trade.symbolMarket')"
    />

    <!-- 3. Table Header Section -->
    <div class="ss-head">
      <span>{{ t('trade.symbolMarket') }}</span
      ><span>{{ t('trade.buy') }}</span
      ><span>{{ t('trade.sell') }}</span>
    </div>

    <!-- 4. Symbol rows ('filteredList' reacts to the search term and the tab) -->
    <div class="ss-rows">
      <button
        v-for="symbol in filteredList"
        :key="symbol.id"
        type="button"
        class="ss-row ds-press-row"
        :class="{ 'is-selected': selectedSymbol?.id === symbol.id }"
        :aria-pressed="selectedSymbol?.id === symbol.id"
        @click="handleSymbolClick(symbol)"
      >
        <span class="ds-sym" :class="{ 'ds-sm': compact }">
          <img
            :src="symbol.pair_icon"
            alt=""
            @error="
              $event.target.src =
                'https://placehold.co/32x32/4B5563/FFFFFF?text=' + symbol.base_curr[0]
            "
          />
        </span>
        <span class="ss-name">
          <span class="ss-sym">{{ getSymbolName(symbol) }}</span>
          <span class="ss-sub">{{ translateMarket(symbol.market) }}</span>
        </span>
        <span v-if="isSymbolMarketClosed(symbol)" class="ds-pill ds-pill-down ds-pill-sm ss-closed"
          ><i class="ph ph-lock-simple"></i>{{ t('trade.marketClosed') }}</span
        >
        <template v-else>
          <span class="ss-px"><LivePriceCell :value="livePriceFor(symbol)?.ap" /></span>
          <span class="ss-px ss-px-sell"><LivePriceCell :value="livePriceFor(symbol)?.bp" /></span>
        </template>
      </button>

      <!-- Message if no results found -->
      <div v-if="filteredList.length === 0" class="ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-magnifying-glass"></i></div>
        <div class="ds-empty-title">
          <template v-if="searchTerm">
            {{ t('trade.noResultsFound') }} “{{ searchTerm }}”
          </template>
          <template v-else>{{ t('trade.noSymbolsAvailable') }}</template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { translateMarket } from '@/utils/marketName'
import DsUTabs from '@/components/v2/DsUTabs.vue'
import LivePriceCell from '@/components/common/LivePriceCell.vue'
import { useLiveSymbolPrices } from '@/composables/useLiveSymbolPrices'

// Design v2: `compact` is the narrow list in the website trade screen's side panel.
defineProps({
  compact: { type: Boolean, default: false },
})

// Store
const dashboardStore = useTradeDashboardStore()
const { t } = useI18n()

// --- STATE ---
const searchTerm = ref('')
const activeTab = ref(null)

// Special base currencies that should appear under Commd tab but remain as Forex
const specialForexToCommd = ['XAU', 'XAG', 'XPF']

// Helper function to get display market (used for tab grouping)
const getDisplayMarket = (symbol) => {
  // If Forex and has special base currency, show under Commd tab
  if (symbol.market === 'Forex' && specialForexToCommd.includes(symbol.base_curr)) {
    return 'Commd'
  }
  return symbol.market
}

// --- COMPUTED ---

// Dynamic tabs based on markets from API
const tabs = computed(() => {
  const markets = dashboardStore.symbolList.markets || []
  // Return unique markets as separate tabs
  return [...new Set(markets)]
})

// Watch tabs and set default active tab when data loads
// Admin-curated favourites (is_favourite from /symbol-list) get their own tab,
// shown first and selected by default when any exist (same as the Home list).
const FAVOURITES_TAB = '__favourites__'
const favouriteSymbols = computed(() =>
  (dashboardStore.symbolList.symbols || []).filter((symbol) => symbol.is_favourite),
)
const allTabs = computed(() =>
  favouriteSymbols.value.length ? [FAVOURITES_TAB, ...tabs.value] : tabs.value,
)

watch(
  allTabs,
  (newTabs) => {
    if (newTabs.length > 0 && !activeTab.value) {
      activeTab.value = newTabs[0]
    } else if (activeTab.value && !newTabs.includes(activeTab.value)) {
      activeTab.value = newTabs[0] ?? null
    }
  },
  { immediate: true },
)

// Get the selected symbol from store
const selectedSymbol = computed(() => dashboardStore.selectedSymbol)

// Filtered list that reacts to changes in 'searchTerm' and 'activeTab'
const filteredList = computed(() => {
  const symbols = dashboardStore.symbolList.symbols || []

  // If searching, show results from all markets without categorization
  if (searchTerm.value) {
    const lowerCaseSearch = searchTerm.value.toLowerCase()
    return symbols.filter(
      (symbol) =>
        symbol.base_curr?.toLowerCase().includes(lowerCaseSearch) ||
        symbol.quote_curr?.toLowerCase().includes(lowerCaseSearch) ||
        `${symbol.base_curr}${symbol.quote_curr}`.toLowerCase().includes(lowerCaseSearch),
    )
  }

  // Otherwise, filter by active tab
  if (!activeTab.value) return symbols
  if (activeTab.value === FAVOURITES_TAB) return favouriteSymbols.value

  // Filter by display market (which groups XAU, XAG, XPF under Commd)
  return symbols.filter((symbol) => getDisplayMarket(symbol) === activeTab.value)
})

// Handle symbol selection
const handleSymbolClick = (symbol) => {
  dashboardStore.setSelectedSymbol(symbol)
}

// Helper to create symbol display name
// Design v2: shown as BASE/QUOTE like the mockup (search doesn't use this)
const getSymbolName = (symbol) => {
  return `${symbol.base_curr}${symbol.quote_curr ? '/' + symbol.quote_curr : ''}`
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only: live Buy / Sell prices and the Market Closed
// badge, read the same way as the Home markets list.
// ---------------------------------------------------------------------------
const tabOptions = computed(() =>
  allTabs.value.map((tab) =>
    tab === FAVOURITES_TAB
      ? { value: tab, label: t('home.favourites'), icon: 'ph-fill ph-star' }
      : { value: tab, label: translateMarket(tab) },
  ),
)

// Buy = ask (ap), Sell = bid (bp), from the WebSocket feed
const livePriceFor = (symbol) =>
  dashboardStore.livePrice[`${symbol.base_curr}${symbol.quote_curr || ''}`] || null

// A symbol's market -> its open / closed key (as BuySellForm and Home map it)
const marketStatusKeyFor = (market) => {
  const m = (market || '').toLowerCase()
  if (m.includes('crypto')) return 'crypto'
  if (m.includes('forex')) return 'forex'
  if (m.includes('cfd')) return 'cfd'
  if (m.includes('stock') || m.includes('comm') || m.includes('indices')) return 'equity'
  return null
}
// A closed market feeds 0 prices, so show the badge instead of a misleading 0
const isSymbolMarketClosed = (symbol) => {
  const key = marketStatusKeyFor(symbol?.market)
  if (!key) return false
  const status = dashboardStore.marketStatus?.[key]
  return status ? status !== 'open' : false
}

// Stream prices for the rows on screen while this list is open
useLiveSymbolPrices(filteredList)
</script>

<style scoped>
.ss {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.ss-search {
  padding: 0 var(--gutter) 12px;
}
.ss-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 92px 92px;
  gap: 8px;
  padding: 12px var(--gutter) 4px;
  font-size: 12px;
  color: var(--text-3);
}
.ss-head span:not(:first-child) {
  text-align: end;
  /* lines up with the digits inside the price box */
  padding-inline-end: 6px;
}
.ss-row {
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
.ss-row.is-selected {
  background: var(--accent-softer);
}
.ss-name {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.ss-sym {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ss-sub {
  font-size: 12px;
  color: var(--text-3);
}
.ss-closed {
  grid-column: 3 / span 2;
  justify-self: end;
}
.ss-px {
  text-align: end;
  font-size: 14px;
  font-weight: 550;
  white-space: nowrap;
  overflow: hidden;
}
/* The mockup's tick: a soft green / red box behind the price, then it fades */
.ss-px :deep(.live-price) {
  padding: 2px 6px;
  border-radius: 7px;
  transition:
    color 600ms ease,
    background-color 900ms ease;
}
.ss-px :deep(.live-price.is-up) {
  color: var(--text);
  background-color: var(--flash-up);
  transition-duration: 60ms;
}
.ss-px :deep(.live-price.is-down) {
  color: var(--text);
  background-color: var(--flash-down);
  transition-duration: 60ms;
}
.ss-px-sell :deep(.live-price) {
  color: var(--text-2);
}

/* Narrow side panel (website trade screen): the list scrolls inside it */
.ss.is-compact {
  flex: 1;
}
.is-compact .ss-search {
  padding-bottom: 10px;
}
.is-compact .ss-search .ds-input-wrap {
  min-height: 42px;
}
.is-compact .ss-search .ds-input {
  height: 40px;
  font-size: 14px;
}
.is-compact :deep(.ds-utabs) {
  gap: 16px;
}
.is-compact :deep(.ds-utab) {
  font-size: 13.5px;
  padding-block: 8px 9px;
}
.is-compact .ss-rows {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
}
.is-compact .ss-head {
  grid-template-columns: minmax(0, 1fr) 70px 70px;
  padding: 10px var(--gutter) 4px;
}
.is-compact .ss-row {
  grid-template-columns: 28px minmax(0, 1fr) 70px 70px;
  gap: 6px 8px;
  min-height: 50px;
  padding: 6px var(--gutter);
}
.is-compact .ss-px {
  font-size: 12.5px;
}
.is-compact .ss-sym {
  font-size: 14px;
}
.is-compact .ss-sub {
  font-size: 11.5px;
}
</style>
