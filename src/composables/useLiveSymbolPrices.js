import { watch, onUnmounted } from 'vue'
import { setExtraSubscriptions, clearExtraSubscriptions } from '@/utils/symbolPriceWebSocket'

// Keeps the price feed subscribed to the symbols a list is showing, so their
// Buy / Sell prices stream live (the Home markets list does the same).
// Several lists can be open at once (Live Trade's side panel and its symbol
// sheet), so each one registers its rows here and the union is sent on.
const owners = new Map()
let nextId = 0
let timer = null

const marketParam = (market) => {
  const m = (market || '').toLowerCase()
  if (m.includes('crypto')) return 'crypto'
  if (m.includes('forex')) return 'forex'
  if (m.includes('stock')) return 'stock'
  if (m.includes('commd')) return 'commd'
  if (m.includes('cfd')) return 'cfd'
  return m
}

const pairOf = (symbol) => `${symbol.base_curr}${symbol.quote_curr || ''}`

const sync = () => {
  const pairs = []
  const dataMap = {}
  owners.forEach((symbols) => {
    symbols.forEach((symbol) => {
      const pair = pairOf(symbol)
      if (dataMap[pair]) return
      pairs.push(pair)
      dataMap[pair] = {
        market: marketParam(symbol.market),
        base_curr: symbol.base_curr,
        quote_curr: symbol.quote_curr || '',
      }
    })
  })
  if (pairs.length) setExtraSubscriptions(pairs, dataMap)
  else clearExtraSubscriptions()
}

/**
 * @param {import('vue').Ref<Array>} symbolsRef rows on screen
 * @param {number} limit at most this many rows are subscribed (the top of the list)
 */
export function useLiveSymbolPrices(symbolsRef, limit = 40) {
  const id = ++nextId
  let first = true
  watch(
    symbolsRef,
    (symbols) => {
      owners.set(id, (symbols || []).slice(0, limit))
      // The first set goes out at once; later ones (typing a search, switching
      // tabs quickly) wait a moment so a burst sends one update.
      clearTimeout(timer)
      if (first) {
        first = false
        sync()
      } else {
        timer = setTimeout(sync, 250)
      }
    },
    { immediate: true },
  )
  onUnmounted(() => {
    owners.delete(id)
    clearTimeout(timer)
    sync()
  })
}
