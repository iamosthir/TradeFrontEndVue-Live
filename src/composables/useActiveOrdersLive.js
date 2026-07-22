import { computed, onMounted, watch } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { fetchMultipleUSDRates } from '@/utils/currencyConverter'

/**
 * Live P/L for active orders, shared by the mobile Orders and Wallet pages.
 * Mirrors the calculation in LiveTrade/ActiveOrderHistory.vue: current price
 * comes from the WebSocket feed (bid for buy, ask for sell), converted to USD
 * with the cached currency rates. CFD/stock/commodity symbols have no
 * WebSocket feed, so their prices are fetched once over REST.
 */
export function useActiveOrdersLive() {
  const tradeDashboard = useTradeDashboardStore()

  const getCurrentPrice = (order) => {
    const symbol = `${order.base_c}${order.quote_c || ''}`
    const livePriceData = tradeDashboard.livePrice[symbol]
    if (!livePriceData) return 0
    // For buy orders use bid price (bp), for sell orders use ask price (ap)
    return order.type === 'buy' ? livePriceData.bp : livePriceData.ap
  }

  const enhancedActiveOrders = computed(() => {
    return tradeDashboard.activeOrders
      .map((order) => {
        const symbol = `${order.base_c}${order.quote_c || ''}`
        const currentPrice = getCurrentPrice(order)
        const usdRate = tradeDashboard.currencyRates[order.quote_c] || 1

        let pl = 0
        if (currentPrice && currentPrice !== 0) {
          if (order.type === 'buy') {
            pl = (currentPrice - order.unit_price) * order.base_amount * usdRate
          } else {
            pl = (order.unit_price - currentPrice) * order.base_amount * usdRate
          }
        }

        return { ...order, symbol, currentPrice, calculatedPL: pl, usdRate }
      })
      .sort((a, b) => b.id - a.id)
  })

  const totalActivePL = computed(() =>
    enhancedActiveOrders.value.reduce((sum, order) => sum + (order.calculatedPL || 0), 0),
  )

  // Fetch REST prices for orders whose market has no WebSocket feed
  async function fetchPricesForOrders() {
    const ordersNeedingPrices = tradeDashboard.activeOrders.filter((order) => {
      const market = (order.market || '').toLowerCase()
      return market.includes('cfd') || market.includes('stock') || market.includes('commd')
    })
    if (ordersNeedingPrices.length === 0) return

    const symbolsToFetch = new Map()
    ordersNeedingPrices.forEach((order) => {
      const symbol = `${order.base_c}${order.quote_c || ''}`
      const market = (order.market || '').toLowerCase()
      let marketParam = market
      if (market.includes('stock')) marketParam = 'stock'
      else if (market.includes('commd')) marketParam = 'commd'
      else if (market.includes('cfd')) marketParam = 'cfd'

      if (!symbolsToFetch.has(symbol)) {
        symbolsToFetch.set(symbol, { market: marketParam, base_curr: order.base_c })
      }
    })

    for (const [symbol, data] of symbolsToFetch) {
      try {
        const params = { market: data.market, base_curr: data.base_curr }
        const response = await window.API.get('/fetch-symbol-price', { params })
        if (response.data.success && response.data.data) {
          tradeDashboard.updateLivePrice({
            pair: symbol,
            ap: parseFloat(response.data.data.ask),
            bp: parseFloat(response.data.data.bid),
            isTemporary: true,
          })
        }
      } catch (error) {
        console.error(`Failed to fetch price for ${symbol}:`, error)
      }
    }
  }

  async function primeRatesAndPrices() {
    const uniqueCurrencies = [
      ...new Set(
        tradeDashboard.activeOrders
          .filter((order) => order.quote_c && order.quote_c !== 'USD')
          .map((order) => order.quote_c),
      ),
    ]
    if (uniqueCurrencies.length > 0) {
      await fetchMultipleUSDRates(uniqueCurrencies)
    }
    await fetchPricesForOrders()
  }

  onMounted(primeRatesAndPrices)

  // The dashboard loads in the background and orders can appear on refresh:
  // re-prime whenever the set of order ids changes so new symbols get rates
  // and REST prices (fetchMultipleUSDRates caches, so repeats are cheap).
  watch(
    () => tradeDashboard.activeOrders.map((order) => order.id).join(','),
    (ids, oldIds) => {
      if (ids && ids !== oldIds) primeRatesAndPrices()
    },
  )

  return { enhancedActiveOrders, totalActivePL }
}
