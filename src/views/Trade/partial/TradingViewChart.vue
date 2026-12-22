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

// Resolve a design token to #rrggbb. TradingView runs in an iframe and only
// takes plain colours, while the tokens are color-mix() expressions.
const themeColor = (token, fallback) => {
  try {
    const probe = document.createElement('span')
    probe.style.cssText = `position:absolute;visibility:hidden;color:var(${token})`
    document.body.appendChild(probe)
    const value = getComputedStyle(probe).color
    probe.remove()
    const srgb = value.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/)
    const rgb = value.match(/rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/)
    const channels = srgb
      ? srgb.slice(1, 4).map((c) => Math.round(parseFloat(c) * 255))
      : rgb
        ? rgb.slice(1, 4).map(Number)
        : null
    if (!channels) return fallback
    return '#' + channels.map((c) => c.toString(16).padStart(2, '0')).join('')
  } catch {
    return fallback
  }
}

const initChart = (symbol) => {
  if (widget.value) {
    widget.value.remove()
    widget.value = null
  }

  // Determine height based on screen size
  const isMobile = window.innerWidth < 768
  const chartHeight = isMobile ? 450 : 700

  const light = isLight.value
  // Design v2: the chart takes the page's own colours, so it sits on the card
  // in every theme (falls back to the previous colours if a token can't be read).
  const chartColors = {
    toolbar_bg: themeColor('--bg-raised', light ? '#ffffff' : '#374151'),
    background: themeColor('--bg-raised', light ? '#ffffff' : '#374151'),
    grid: themeColor('--fill', light ? '#e2e8f0' : '#4b5563'),
    text: themeColor('--text-2', light ? '#334155' : '#d1d5db'),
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

// Rebuild the chart when the user switches theme (light/dark, and since design v2
// between dark themes too, because each has its own background tint).
watch(
  () => themeStore.current,
  () => {
    initChart(chartSymbol.value)
  },
)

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
  <div id="chartContainer" class="chart-container"></div>
</template>

<style scoped>
.chart-container {
  width: 100%;
  min-height: 450px;
  border-radius: var(--r-tile);
  overflow: hidden;
}

@media (min-width: 768px) {
  .chart-container {
    min-height: 700px;
  }
}
</style>
