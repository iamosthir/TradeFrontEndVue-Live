import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { updateSubscriptions } from '@/utils/symbolPriceWebSocket'

export const useTradeDashboardStore = defineStore('tradeDashboard', () => {
  // User data from /user-data
  // user_balance = full account balance (drives equity + trading margin);
  // withdrawable_balance = user_balance minus locked (non-withdrawable bonus/loan).
  const userData = ref({
    user_balance: 0,
    locked_balance: 0,
    withdrawable_balance: 0,
    used_margin: 0,
    free_margin: 0,
    closed_pl: 0,
    // Excluded ledger entries and active AI principal; part of equity only.
    equity_adjustment: 0,
  })

  // Active orders from /active-orders
  const activeOrders = ref([])

  // Pending orders from /pending-orders
  const pendingOrders = ref([])

  // Closed orders from /closed-orders
  const closedOrders = ref([])

  // Market status from /market-status
  const marketStatus = ref({
    equity: 'closed',
    forex: 'closed',
    crypto: 'closed',
    cfd: 'closed',
  })

  // Symbol list from /symbol-list
  const symbolList = ref({
    markets: [],
    symbols: [],
  })

  // Selected symbol for trading
  const selectedSymbol = ref({
    id: 1316,
    market: 'Cryptocurrency',
    base_curr: 'BTC',
    quote_curr: 'USD',
    pair_icon: 'https://trader.fica-inquiry.com/cloud/uploads/BTCUSD (1).png',
    number_of_unit: 1,
  })

  // Live prices from WebSocket - stores real-time price updates
  // Format: { BTCGBP: {...}, BTCUSD: {...}, ... }
  // Using shallowRef for better performance with frequent updates
  const livePrice = shallowRef({})

  // Financial logs from /financial-logs
  const financialLogs = ref([])

  // Account summary from /account-summary
  const accountSummary = ref({
    deposits: [],
    withdrawals: [],
  })

  // Track if data has been initialized
  const isInitialized = ref(false)

  // Track loading states for individual refreshes
  const loadingStates = ref({
    userData: false,
    activeOrders: false,
    pendingOrders: false,
    closedOrders: false,
    marketStatus: false,
    symbolList: false,
    financialLogs: false,
    accountSummary: false,
  })

  // Currency rates cache - stores conversion rates to USD
  // Format: { GBP: 1.27, EUR: 1.09, ... }
  const currencyRates = ref({})

  // Total active P/L - real-time calculated from all active orders
  const totalActivePL = ref(0)

  // Actions to update individual data
  const setUserData = (data) => {
    userData.value = data
  }

  const setActiveOrders = (data) => {
    activeOrders.value = data
    // Update WebSocket subscriptions when active orders change
    updateSubscriptions()
  }

  const setPendingOrders = (data) => {
    pendingOrders.value = data
  }

  const setClosedOrders = (data) => {
    closedOrders.value = data
  }

  const setMarketStatus = (data) => {
    marketStatus.value = data
  }

  const setSymbolList = (data) => {
    symbolList.value = data
  }

  const setSelectedSymbol = (symbol) => {
    selectedSymbol.value = symbol
    // Update WebSocket subscriptions when symbol changes
    updateSubscriptions()
  }

  const updateLivePrice = (priceData) => {
    // Update or add price for the symbol pair
    // priceData.pair is the key (e.g., "BTCGBP", "BTCUSD")
    if (priceData.pair) {
      // Create a new object to trigger reactivity with shallowRef
      livePrice.value = {
        ...livePrice.value,
        [priceData.pair]: priceData,
      }
    }
  }

  const setInitialized = (value) => {
    isInitialized.value = value
  }

  const setLoadingState = (key, value) => {
    loadingStates.value[key] = value
  }

  const setFinancialLogs = (data) => {
    financialLogs.value = data
  }

  const setAccountSummary = (data) => {
    accountSummary.value = data
  }

  const setCurrencyRate = (currency, rate) => {
    currencyRates.value[currency] = rate
  }

  const setTotalActivePL = (value) => {
    totalActivePL.value = value
  }

  // Reset all data (useful for logout)
  const resetStore = () => {
    userData.value = {
      user_balance: 0,
      locked_balance: 0,
      withdrawable_balance: 0,
      used_margin: 0,
      free_margin: 0,
      closed_pl: 0,
      equity_adjustment: 0,
    }
    activeOrders.value = []
    pendingOrders.value = []
    closedOrders.value = []
    marketStatus.value = {
      equity: 'closed',
      forex: 'closed',
      crypto: 'closed',
      cfd: 'closed',
    }
    symbolList.value = {
      markets: [],
      symbols: [],
    }
    selectedSymbol.value = null
    livePrice.value = {}
    financialLogs.value = []
    accountSummary.value = {
      deposits: [],
      withdrawals: [],
    }
    isInitialized.value = false
    loadingStates.value = {
      userData: false,
      activeOrders: false,
      pendingOrders: false,
      closedOrders: false,
      marketStatus: false,
      symbolList: false,
      financialLogs: false,
      accountSummary: false,
    }
    currencyRates.value = {}
    totalActivePL.value = 0
  }

  return {
    // State
    userData,
    activeOrders,
    pendingOrders,
    closedOrders,
    marketStatus,
    symbolList,
    selectedSymbol,
    livePrice,
    financialLogs,
    accountSummary,
    isInitialized,
    loadingStates,
    currencyRates,
    totalActivePL,
    // Actions
    setUserData,
    setActiveOrders,
    setPendingOrders,
    setClosedOrders,
    setMarketStatus,
    setSymbolList,
    setSelectedSymbol,
    updateLivePrice,
    setFinancialLogs,
    setAccountSummary,
    setInitialized,
    setLoadingState,
    setCurrencyRate,
    setTotalActivePL,
    resetStore,
  }
})
