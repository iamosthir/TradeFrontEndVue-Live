import { useTradeDashboardStore } from '@/stores/tradeDashboard'

/**
 * Fetch USD conversion rate for a given currency
 * @param {string} fromCurrency - The currency to convert from (e.g., 'GBP', 'EUR')
 * @returns {Promise<number>} - The conversion rate to USD
 */
export async function fetchUSDRate(fromCurrency) {
  const store = useTradeDashboardStore()

  // If currency is USD, return 1
  if (fromCurrency === 'USD') {
    return 1
  }

  // Check if we already have this rate cached
  if (store.currencyRates[fromCurrency]) {
    return store.currencyRates[fromCurrency]
  }

  try {
    const response = await fetch(
      `https://api.fastforex.io/fetch-one?from=${fromCurrency}&to=USD&api_key=17da7cd326-a633b3de97-t4c2e3`,
    )
    const data = await response.json()

    if (data.result && data.result.USD) {
      const rate = data.result.USD
      // Cache the rate in the store
      store.setCurrencyRate(fromCurrency, rate)
      return rate
    } else {
      console.warn(`Failed to fetch USD rate for ${fromCurrency}, using default 1`)
      store.setCurrencyRate(fromCurrency, 1)
      return 1
    }
  } catch (error) {
    console.error(`Error fetching USD rate for ${fromCurrency}:`, error)
    // Default to 1 if API fails
    store.setCurrencyRate(fromCurrency, 1)
    return 1
  }
}

/**
 * Fetch USD rates for multiple currencies at once
 * @param {string[]} currencies - Array of currency codes
 * @returns {Promise<void>}
 */
export async function fetchMultipleUSDRates(currencies) {
  // Filter out USD and already cached currencies
  const store = useTradeDashboardStore()
  const currenciesToFetch = currencies.filter(
    (curr) => curr !== 'USD' && !store.currencyRates[curr],
  )

  if (currenciesToFetch.length === 0) {
    return
  }

  // Fetch all rates in parallel
  const promises = currenciesToFetch.map((currency) => fetchUSDRate(currency))
  await Promise.all(promises)
}

/**
 * Get USD rate for a currency (from cache or fetch if not available)
 * @param {string} currency - Currency code
 * @returns {Promise<number>} - USD rate
 */
export async function getUSDRate(currency) {
  const store = useTradeDashboardStore()

  if (currency === 'USD') {
    return 1
  }

  // Return from cache if available
  if (store.currencyRates[currency]) {
    return store.currencyRates[currency]
  }

  // Otherwise fetch it
  return await fetchUSDRate(currency)
}
