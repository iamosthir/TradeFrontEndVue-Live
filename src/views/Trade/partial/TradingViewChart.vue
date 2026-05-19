<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'

const dashboardStore = useTradeDashboardStore()
const widget = ref(null)

const selectedSymbol = computed(() => dashboardStore.selectedSymbol)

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
    theme: 'dark',
    toolbar_bg: '#374151',
    overrides: {
      'paneProperties.background': '#374151',
      'paneProperties.vertGridProperties.color': '#4b5563',
      'paneProperties.horzGridProperties.color': '#4b5563',
      'scalesProperties.textColor': '#d1d5db',
    },
  })
}

watch(chartSymbol, (newSymbol) => {
  if (newSymbol) {
    initChart(newSymbol)
  }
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
