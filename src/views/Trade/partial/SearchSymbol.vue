<template>
  <!-- Main component container with dark theme -->
  <div class="bg-surface-800 text-white rounded-lg p-1 md:p-4 shadow-lg w-full">
    <!-- 1. Search Input Section -->
    <div class="relative mb-4">
      <!-- Search Icon -->
      <div class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
        <svg
          class="w-5 h-5 text-surface-400"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="2"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
      <!-- Input Field -->
      <input
        type="text"
        v-model="searchTerm"
        :placeholder="t('trade.searchSymbol')"
        class="w-full bg-surface-800 border border-surface-700 text-white rounded-lg py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />
    </div>

    <!-- 2. Tabs Section with Swiper -->
    <div class="border-b border-surface-700 mb-4 overflow-hidden relative group">
      <!-- Previous Button (Desktop Only) -->
      <button
        class="swiper-button-prev-custom hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 items-center justify-center bg-surface-700/90 hover:bg-surface-600 rounded-full transition-all opacity-0 group-hover:opacity-100"
      >
        <i class="pi pi-chevron-left text-white text-xs"></i>
      </button>

      <!-- Next Button (Desktop Only) -->
      <button
        class="swiper-button-next-custom hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 items-center justify-center bg-surface-700/90 hover:bg-surface-600 rounded-full transition-all opacity-0 group-hover:opacity-100"
      >
        <i class="pi pi-chevron-right text-white text-xs"></i>
      </button>

      <Swiper
        :modules="modules"
        :slides-per-view="3"
        :space-between="8"
        :free-mode="{
          enabled: true,
          sticky: false,
          momentum: true,
          momentumRatio: 0.5,
        }"
        :mousewheel="{
          enabled: true,
          forceToAxis: true,
        }"
        :navigation="{
          prevEl: '.swiper-button-prev-custom',
          nextEl: '.swiper-button-next-custom',
        }"
        :grabCursor="true"
        :slidesOffsetBefore="0"
        :slidesOffsetAfter="0"
        :breakpoints="{
          640: {
            slidesPerView: 4,
            spaceBetween: 8,
          },
          768: {
            slidesPerView: 5,
            spaceBetween: 8,
          },
          1024: {
            slidesPerView: 3,
            spaceBetween: 8,
          },
        }"
        class="!pb-0 tabs-swiper"
      >
        <SwiperSlide v-for="tab in tabs" :key="tab" class="!w-auto">
          <button
            @click="activeTab = tab"
            :class="[
              'py-2 px-4 text-sm font-medium transition-colors whitespace-nowrap w-full',
              activeTab === tab
                ? 'border-b-2 border-primary-500 text-white'
                : 'text-surface-400 hover:text-surface-200',
            ]"
          >
            {{ translateMarket(tab) }}
          </button>
        </SwiperSlide>
      </Swiper>
    </div>

    <!-- 3. Table Header Section (Modified) -->
    <div class="flex justify-between text-xs text-surface-400 mb-3 px-2">
      <span class="w-full flex items-center cursor-pointer hover:text-white">
        {{ t('trade.symbolMarket') }}
        <svg
          class="w-3 h-3 ml-1"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="3"
          stroke="currentColor"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </span>
      <!-- Removed Price and 24h headers -->
    </div>

    <!-- 4. Scrollable Table Body (Modified) -->
    <div class="overflow-y-auto max-h-96 pr-2 custom-scrollbar">
      <!-- We loop over the 'filteredList' which is reactive to the search term -->
      <div
        v-for="symbol in filteredList"
        :key="symbol.id"
        class="flex items-center p-2 rounded-lg cursor-pointer"
        @click="handleSymbolClick(symbol)"
        :class="[selectedSymbol?.id === symbol.id ? 'bg-primary-600 text-on-primary' : 'hover:bg-surface-800']"
      >
        <!-- Symbol Name & Pair -->
        <div class="w-full flex items-center">
          <!-- Symbol Icon -->
          <img
            :src="symbol.pair_icon"
            :alt="getSymbolName(symbol)"
            class="w-8 h-8 mr-3 rounded-full"
            @error="
              $event.target.src =
                'https://placehold.co/32x32/4B5563/FFFFFF?text=' + symbol.base_curr[0]
            "
          />
          <div>
            <div class="font-semibold">{{ getSymbolName(symbol) }}</div>
            <div
              class="text-xs"
              :class="[selectedSymbol?.id === symbol.id ? 'text-surface-200' : 'text-surface-400']"
            >
              {{ translateMarket(symbol.market) }}
            </div>
          </div>
        </div>
        <!-- Removed Price, Change, and Sparkline -->
      </div>

      <!-- Message if no results found -->
      <div v-if="filteredList.length === 0" class="text-center text-surface-500 p-4">
        <template v-if="searchTerm"> {{ t('trade.noResultsFound') }} "{{ searchTerm }}" </template>
        <template v-else> {{ t('trade.noSymbolsAvailable') }} </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { translateMarket } from '@/utils/marketName'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { FreeMode, Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/free-mode'
import 'swiper/css/navigation'

// Store
const dashboardStore = useTradeDashboardStore()
const { t } = useI18n()

// Swiper modules
const modules = [FreeMode, Navigation]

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
</script>

<style scoped>
/* Custom scrollbar to match the dark theme */
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #4b5563; /* surface-600 */
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #6b7280; /* surface-500 */
}

/* Hide scrollbar for tabs on mobile while keeping scroll functionality */
.scrollbar-hide {
  -ms-overflow-style: none; /* IE and Edge */
  scrollbar-width: none; /* Firefox */
}
.scrollbar-hide::-webkit-scrollbar {
  display: none; /* Chrome, Safari and Opera */
}

/* Swiper container styling */
.tabs-swiper {
  overflow: hidden !important;
  width: 100%;
}

.tabs-swiper :deep(.swiper-wrapper) {
  display: flex;
  align-items: flex-end;
}

.tabs-swiper :deep(.swiper-slide) {
  height: auto;
}

/* Navigation button styling */
.swiper-button-prev-custom,
.swiper-button-next-custom {
  transition: all 0.3s ease;
}

.swiper-button-prev-custom.swiper-button-disabled,
.swiper-button-next-custom.swiper-button-disabled {
  opacity: 0 !important;
  pointer-events: none;
}
</style>
