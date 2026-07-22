/**
 * WebSocket service for real-time symbol price updates
 * Connects to wss://209-74-89-202.sslip.io/symbol-price
 * Stays connected until page refresh or user logout
 *
 * Features:
 * - Symbol subscription/unsubscription
 * - Auto-subscribe to selected symbol and active order symbols
 * - 5-second timeout with REST API fallback for forex/crypto
 */

import { useTradeDashboardStore } from '@/stores/tradeDashboard'

let ws = null
let reconnectTimeout = null
let isIntentionallyClosed = false

// Throttle configuration
const THROTTLE_INTERVAL = 200 // Update store max once every 200ms per symbol
const priceBuffer = new Map() // Temporary buffer for latest prices
const throttleTimers = new Map() // Track throttle timers per symbol

// Subscription tracking
const subscribedSymbols = new Set() // Track currently subscribed symbols

// Extra symbol subscriptions requested by views beyond the selected symbol and
// active orders (e.g. the live markets list on the mobile home page). Kept in a
// separate registry so updateSubscriptions() keeps them alive instead of reaping
// them during selected-symbol / active-order reconciliation.
let extraSymbols = []
let extraSymbolDataMap = {}

/**
 * Initialize WebSocket connection for symbol prices
 */
export function initSymbolPriceWebSocket() {
  // Don't reconnect if we intentionally closed it
  if (isIntentionallyClosed) {
    console.log('WebSocket was intentionally closed, not reconnecting')
    return
  }

  // If already connected, don't create a new connection
  if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
    console.log('WebSocket already connected or connecting')
    return
  }

  console.log('🔌 Connecting to symbol price WebSocket...')

  try {
    // live server
    ws = new WebSocket('wss://209-74-89-202.sslip.io/symbol-price')

    // test server
    // ws = new WebSocket('ws://127.0.0.1:3000/symbol-price')

    // Connection opened
    ws.onopen = () => {
      console.log('✅ WebSocket connected to symbol price feed')
      // Clear any pending reconnect
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout)
        reconnectTimeout = null
      }

      // A fresh socket has no server-side subscriptions, so reset our mirror
      // before re-subscribing. This also recovers subscriptions after an
      // unexpected drop + reconnect (otherwise the stale set would suppress the
      // re-subscribe messages and the feed would silently stay dead).
      subscribedSymbols.clear()

      // Auto-subscribe to selected symbol, active orders and any extra symbols
      updateSubscriptions()
    }

    // Listen for messages
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)

        if (!data.pair) {
          console.warn('⚠️ Received price data without pair identifier:', data)
          return
        }

        // Store the latest price in buffer
        priceBuffer.set(data.pair, data)

        // If no throttle timer exists for this symbol, create one
        if (!throttleTimers.has(data.pair)) {
          throttleTimers.set(
            data.pair,
            setTimeout(() => {
              // Get the latest buffered price for this symbol
              const latestPrice = priceBuffer.get(data.pair)

              if (latestPrice) {
                // Update the store with the latest price (not temporary)
                const store = useTradeDashboardStore()
                store.updateLivePrice({
                  ...latestPrice,
                  isTemporary: false,
                })
              }

              // Clear the throttle timer
              throttleTimers.delete(data.pair)
            }, THROTTLE_INTERVAL),
          )
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error)
        console.log('Raw message:', event.data)
      }
    }

    // Connection closed
    ws.onclose = (event) => {
      console.log('❌ WebSocket disconnected', {
        code: event.code,
        reason: event.reason,
        wasClean: event.wasClean,
      })

      // Try to reconnect after 3 seconds if not intentionally closed
      if (!isIntentionallyClosed) {
        console.log('🔄 Will attempt to reconnect in 3 seconds...')
        reconnectTimeout = setTimeout(() => {
          initSymbolPriceWebSocket()
        }, 3000)
      }
    }

    // Connection error
    ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error)
    }
  } catch (error) {
    console.error('❌ Failed to create WebSocket connection:', error)
    // Try to reconnect after 5 seconds
    if (!isIntentionallyClosed) {
      reconnectTimeout = setTimeout(() => {
        initSymbolPriceWebSocket()
      }, 5000)
    }
  }
}

/**
 * Close WebSocket connection
 * Call this on logout or when you want to stop receiving updates
 */
export function closeSymbolPriceWebSocket() {
  isIntentionallyClosed = true

  // Clear all throttle timers
  throttleTimers.forEach((timer) => clearTimeout(timer))
  throttleTimers.clear()
  priceBuffer.clear()

  // Clear subscribed symbols and any view-requested extra subscriptions
  subscribedSymbols.clear()
  extraSymbols = []
  extraSymbolDataMap = {}

  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout)
    reconnectTimeout = null
  }

  if (ws) {
    console.log('🔌 Closing symbol price WebSocket...')
    ws.close()
    ws = null
  }
}

/**
 * Get current WebSocket connection state
 */
export function getWebSocketState() {
  if (!ws) return 'CLOSED'

  switch (ws.readyState) {
    case WebSocket.CONNECTING:
      return 'CONNECTING'
    case WebSocket.OPEN:
      return 'OPEN'
    case WebSocket.CLOSING:
      return 'CLOSING'
    case WebSocket.CLOSED:
      return 'CLOSED'
    default:
      return 'UNKNOWN'
  }
}

/**
 * Send a message through the WebSocket
 * @param {object} message - Message to send
 */
export function sendWebSocketMessage(message) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message))
    console.log('📤 Sent message:', message)
  } else {
    console.warn('⚠️ WebSocket is not open, cannot send message')
  }
}

/**
 * Fetch price from REST API as fallback
 * @param {string} symbol - Symbol pair (e.g., "EURUSD")
 * @param {string} market - Market type (e.g., "forex", "crypto", "stock", "commd", "cfd")
 * @param {string} baseCurr - Base currency
 * @param {string} quoteCurr - Quote currency (optional for stock/commd/cfd)
 */
async function fetchPriceFromRestAPI(symbol, market, baseCurr, quoteCurr) {
  try {
    const marketLower = market.toLowerCase()

    // Determine if this market supports REST API fallback
    const supportedMarkets = ['forex', 'crypto', 'stock', 'commd', 'cfd']
    const isSupported = supportedMarkets.some((m) => marketLower.includes(m))

    if (!isSupported) {
      console.log(`⏭️ Skipping REST API fallback for ${symbol} (market: ${market})`)
      return
    }

    console.log(`🌐 Fetching price from REST API for ${symbol} (${market})...`)

    // Build request params based on market type
    const params = {
      market: marketLower,
      base_curr: baseCurr,
    }

    // Only add quote_curr for forex and crypto
    if (marketLower.includes('forex') || marketLower.includes('crypto')) {
      params.quote_curr = quoteCurr
    }

    const response = await window.API.get('/fetch-symbol-price', { params })

    const data = response.data
    if (data.success && data.data && data.data.ask && data.data.bid) {
      const store = useTradeDashboardStore()
      const priceData = {
        pair: symbol,
        ap: parseFloat(data.data.ask), // Ask price
        bp: parseFloat(data.data.bid), // Bid price
        isTemporary: true, // Mark as temporary REST API price
      }

      // Update store with temporary price
      store.updateLivePrice(priceData)
      console.log(`✅ REST API price fetched for ${symbol}:`, priceData)
    } else {
      console.warn(`⚠️ REST API returned invalid data for ${symbol}:`, data)
    }
  } catch (error) {
    console.error(`❌ Failed to fetch REST API price for ${symbol}:`, error)
  }
}

/**
 * Subscribe to specific symbols
 * @param {Array<string>} symbols - Array of symbol pairs to subscribe
 * @param {Object} symbolData - Map of symbol -> {market, base_curr, quote_curr} for REST API fallback
 */
export function subscribeToSymbols(symbols, symbolData = {}) {
  if (!symbols || symbols.length === 0) return

  // Filter out already subscribed symbols
  const newSymbols = symbols.filter((symbol) => !subscribedSymbols.has(symbol))

  if (newSymbols.length === 0) {
    console.log('All symbols already subscribed')
    return
  }

  // Send subscribe message
  sendWebSocketMessage({
    action: 'subscribe',
    symbols: newSymbols,
  })

  // Add to subscribed set and fetch immediate prices
  const store = useTradeDashboardStore()
  newSymbols.forEach((symbol) => {
    subscribedSymbols.add(symbol)

    // Immediately fetch price from REST API for instant display — but only when
    // we don't already have a price for this symbol. This keeps a reconnect
    // (which re-subscribes every symbol) from re-fetching the entire list; the
    // WS feed refreshes already-known prices on its own once the subscribe
    // frame lands.
    const data = symbolData[symbol]
    if (data && !store.livePrice[symbol]) {
      fetchPriceFromRestAPI(symbol, data.market, data.base_curr, data.quote_curr)
    }
  })

  console.log('📥 Subscribed to symbols:', newSymbols)
}

/**
 * Unsubscribe from specific symbols
 * @param {Array<string>} symbols - Array of symbol pairs to unsubscribe
 */
export function unsubscribeFromSymbols(symbols) {
  if (!symbols || symbols.length === 0) return

  // Filter only subscribed symbols
  const subscribedToRemove = symbols.filter((symbol) => subscribedSymbols.has(symbol))

  if (subscribedToRemove.length === 0) {
    console.log('No subscribed symbols to unsubscribe')
    return
  }

  // Send unsubscribe message
  sendWebSocketMessage({
    action: 'unsubscribe',
    symbols: subscribedToRemove,
  })

  // Remove from subscribed set
  subscribedToRemove.forEach((symbol) => {
    subscribedSymbols.delete(symbol)
  })

  console.log('📤 Unsubscribed from symbols:', subscribedToRemove)
}

/**
 * Update subscriptions based on selected symbol and active orders
 * Call this when selected symbol changes or active orders update
 */
export function updateSubscriptions() {
  const store = useTradeDashboardStore()

  // Gather symbols to subscribe
  const symbolsToSubscribe = new Set()
  const symbolDataMap = {}

  // Add selected symbol
  if (store.selectedSymbol) {
    const baseCurr = store.selectedSymbol.base_curr || ''
    const quoteCurr = store.selectedSymbol.quote_curr || ''
    const selectedPair = `${baseCurr}${quoteCurr}`

    symbolsToSubscribe.add(selectedPair)
    symbolDataMap[selectedPair] = {
      market: store.selectedSymbol.market,
      base_curr: baseCurr,
      quote_curr: quoteCurr,
    }
  }

  // Add symbols from active orders
  if (store.activeOrders && Array.isArray(store.activeOrders)) {
    store.activeOrders.forEach((order) => {
      // Active orders use base_c and quote_c (not base_curr and quote_curr)
      if (order.base_c) {
        const baseCurr = order.base_c || ''
        const quoteCurr = order.quote_c || '' // Use empty string if null/undefined
        const orderPair = `${baseCurr}${quoteCurr}`
        symbolsToSubscribe.add(orderPair)

        // Map market names to API format
        let marketName = order.market || ''
        const marketLower = marketName.toLowerCase()

        if (marketLower.includes('crypto')) {
          marketName = 'crypto'
        } else if (marketLower.includes('forex')) {
          marketName = 'forex'
        } else if (marketLower.includes('stock')) {
          marketName = 'stock'
        } else if (marketLower.includes('commd')) {
          marketName = 'commd'
        } else if (marketLower.includes('cfd')) {
          marketName = 'cfd'
        }

        symbolDataMap[orderPair] = {
          market: marketName,
          base_curr: baseCurr,
          quote_curr: quoteCurr,
        }
      }
    })
  }

  // Add extra symbols requested by views (e.g. the mobile home markets list).
  // These are kept alive across reconciliations so they aren't reaped when the
  // selected symbol or active orders change.
  extraSymbols.forEach((pair) => {
    if (!pair) return
    symbolsToSubscribe.add(pair)
    if (extraSymbolDataMap[pair] && !symbolDataMap[pair]) {
      symbolDataMap[pair] = extraSymbolDataMap[pair]
    }
  })

  // Determine which symbols to unsubscribe
  const currentlySubscribed = Array.from(subscribedSymbols)
  const symbolsToUnsubscribe = currentlySubscribed.filter(
    (symbol) => !symbolsToSubscribe.has(symbol),
  )

  // Unsubscribe from symbols no longer needed
  if (symbolsToUnsubscribe.length > 0) {
    unsubscribeFromSymbols(symbolsToUnsubscribe)
  }

  // Subscribe to new symbols
  const symbolsArray = Array.from(symbolsToSubscribe)
  if (symbolsArray.length > 0) {
    subscribeToSymbols(symbolsArray, symbolDataMap)
  }
}

/**
 * Register a set of "extra" symbols to keep subscribed on top of the selected
 * symbol and active orders. Used by views like the mobile home markets list.
 * Replaces the previous extra set and reconciles immediately.
 * @param {Array<string>} symbols - Symbol pairs (e.g. "AUDCAD")
 * @param {Object} symbolData - Map of pair -> {market, base_curr, quote_curr}
 */
export function setExtraSubscriptions(symbols = [], symbolData = {}) {
  extraSymbols = Array.isArray(symbols) ? symbols.filter(Boolean) : []
  extraSymbolDataMap = symbolData || {}
  updateSubscriptions()
}

/**
 * Clear all view-requested extra subscriptions and reconcile (unsubscribing any
 * that are no longer needed by the selected symbol or active orders).
 */
export function clearExtraSubscriptions() {
  if (extraSymbols.length === 0) return
  extraSymbols = []
  extraSymbolDataMap = {}
  updateSubscriptions()
}

/**
 * Get list of currently subscribed symbols
 * @returns {Array<string>}
 */
export function getSubscribedSymbols() {
  return Array.from(subscribedSymbols)
}
