<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useThemeStore } from '@/stores/theme'

const dashboardStore = useTradeDashboardStore()
const themeStore = useThemeStore()
const widget = ref(null)

const selectedSymbol = computed(() => dashboardStore.selectedSymbol)

// TradingView is an iframe widget, so CSS can't restyle it — it has to be
// re-initialized with light/dark colors whenever the color theme flips.
const isLight = computed(() => !!themeStore.currentTheme.isLight)

const chartSymbol = computed(() => {
  if (!selectedSymbol.value) return 'BTCUSD'

  const base = selectedSymbol.value.base_curr || 'BTC'
  const quote = selectedSymbol.value.quote_curr || ''
  return `${base}${quote}`
})

const initChart = (symbol) => {
  if (widget.value) {
    widget.value.remove()
    widget.value = null
  }

  // Determine height based on screen size
  const isMobile = window.innerWidth < 768
  const chartHeight = isMobile ? 450 : 700

  const light = isLight.value
  const chartColors = light
    ? {
        toolbar_bg: '#ffffff',
        background: '#ffffff',
        grid: '#e2e8f0',
        text: '#334155',
      }
    : {
        toolbar_bg: '#374151',
        background: '#374151',
        grid: '#4b5563',
        text: '#d1d5db',
      }

  // eslint-disable-next-line no-undef
  widget.value = new TradingView.widget({
    width: '100%',
    height: chartHeight,
    symbol: symbol,
    interval: 'D',
    timezone: 'Etc/UTC',
    style: '9',
    locale: 'en',
    enable_publishing: false,
    allow_symbol_change: true,
    container_id: 'chartContainer',
    details: true,
    theme: light ? 'light' : 'dark',
    toolbar_bg: chartColors.toolbar_bg,
    overrides: {
      'paneProperties.background': chartColors.background,
      'paneProperties.vertGridProperties.color': chartColors.grid,
      'paneProperties.horzGridProperties.color': chartColors.grid,
      'scalesProperties.textColor': chartColors.text,
    },
  })
}

watch(chartSymbol, (newSymbol) => {
  if (newSymbol) {
    initChart(newSymbol)
  }
})

// Rebuild the chart when the user switches between light and dark themes.
watch(isLight, () => {
  initChart(chartSymbol.value)
})

onMounted(() => {
  initChart(chartSymbol.value)
})

onBeforeUnmount(() => {
  if (widget.value) {
    widget.value.remove()
    widget.value = null
  }
})
</script>

<template>
  <div id="chartContainer" class="chart-container w-100 p-1 md:p-0"></div>
</template>

<style scoped>
.chart-container {
  min-height: 450px;
}

@media (min-width: 768px) {
  .chart-container {
    min-height: 700px;
  }
}
</style>
