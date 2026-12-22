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
      v-if="!searchTerm && tabs.length"
      v-model="activeTab"
      :options="tabOptions"
      :label="t('trade.symbolMarket')"
    />

    <!-- 3. Table Header Section -->
    <div class="ss-head">{{ t('trade.symbolMarket') }}</div>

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
        <i v-if="selectedSymbol?.id === symbol.id" class="ph ph-check ss-check"></i>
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
watch(
  tabs,
  (newTabs) => {
    if (newTabs.length > 0 && !activeTab.value) {
      activeTab.value = newTabs[0]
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

  // Filter by display market (which groups XAU, XAG, XPF under Commd)
  return symbols.filter((symbol) => getDisplayMarket(symbol) === activeTab.value)
})

// Handle symbol selection
const handleSymbolClick = (symbol) => {
  dashboardStore.setSelectedSymbol(symbol)
}

// Helper to create symbol display name
const getSymbolName = (symbol) => {
  return `${symbol.base_curr}${symbol.quote_curr || ''}`
}

// Design v2: tabs for DsUTabs
const tabOptions = computed(() =>
  tabs.value.map((tab) => ({ value: tab, label: translateMarket(tab) })),
)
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
  padding: 12px var(--gutter) 4px;
  font-size: 12px;
  color: var(--text-3);
}
.ss-row {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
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
.ss-check {
  font-size: 18px;
  color: var(--accent-text);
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
.is-compact .ss-row {
  grid-template-columns: 28px minmax(0, 1fr) auto;
  gap: 8px;
  min-height: 50px;
  padding: 6px var(--gutter);
}
.is-compact .ss-sym {
  font-size: 14px;
}
.is-compact .ss-sub {
  font-size: 11.5px;
}
</style>
