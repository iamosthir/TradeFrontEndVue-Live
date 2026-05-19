import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { initSymbolPriceWebSocket } from './symbolPriceWebSocket'

/**
 * Fetch user data (balance, margins, P/L)
 */
async function fetchUserData() {
  try {
    const resp = await window.API.get('/user-data')
    return resp.data
  } catch (error) {
    console.error('Error fetching user data:', error)
    return { success: false, data: null }
  }
}

/**
 * Fetch active orders
 */
async function fetchActiveOrders() {
  try {
    const resp = await window.API.post('/active-orders', {})
    return resp.data
  } catch (error) {
    console.error('Error fetching active orders:', error)
    return { success: false, data: [] }
  }
}

/**
 * Fetch pending orders
 */
async function fetchPendingOrders() {
  try {
    const resp = await window.API.post('/pending-orders', {})
    return resp.data
  } catch (error) {
    console.error('Error fetching pending orders:', error)
    return { success: false, data: [] }
  }
}

/**
 * Fetch closed orders
 */
async function fetchClosedOrders() {
  try {
    const resp = await window.API.post('/closed-orders', {})
    return resp.data
  } catch (error) {
    console.error('Error fetching closed orders:', error)
    return { success: false, data: [] }
  }
}

/**
 * Fetch market status
 */
async function fetchMarketStatus() {
  try {
    console.log('Calling /market-status API...')
    const resp = await window.API.post('/market-status', {})
    console.log('Market status API response:', resp.data)
    return resp.data
  } catch (error) {
    console.error('Error fetching market status:', error)
    return { success: false, data: null }
  }
}

/**
 * Fetch symbol list
 */
async function fetchSymbolList() {
  try {
    console.log('Calling /symbol-list API...')
    const resp = await window.API.post('/symbol-list', {})
    console.log('Symbol list API response:', resp.data)
    return resp.data
  } catch (error) {
    console.error('Error fetching symbol list:', error)
    return { success: false, data: null }
  }
}

/**
 * Fetch financial logs
 */
async function fetchFinancialLogs() {
  try {
    const resp = await window.API.post('/financial-logs', {})
    return resp.data
  } catch (error) {
    console.error('Error fetching financial logs:', error)
    return { success: false, data: [] }
  }
}

/**
 * Fetch account summary (deposits and withdrawals)
 */
async function fetchAccountSummary() {
  try {
    const resp = await window.API.post('/account-summary', {})
    return resp.data
  } catch (error) {
    console.error('Error fetching account summary:', error)
    return { success: false, deposits: [], withdrawals: [] }
  }
}

/**
 * Initializes trade dashboard data by fetching from API endpoints
 * This function is called once when user is authenticated
 * Subsequent route changes will not trigger re-initialization
 */
export async function initiateTradeDashboard() {
  const store = useTradeDashboardStore()

  // If already initialized, skip
  if (store.isInitialized) {
    console.log('Trade dashboard already initialized, skipping...')
    return
  }

  console.log('Initializing trade dashboard data...')

  // Initialize WebSocket connection for real-time price updates
  initSymbolPriceWebSocket()

  try {
    // Fetch all data in parallel for better performance
    const [
      userDataRes,
      activeOrdersRes,
      pendingOrdersRes,
      closedOrdersRes,
      marketStatusRes,
      symbolListRes,
      financialLogsRes,
      accountSummaryRes,
    ] = await Promise.all([
      fetchUserData(),
      fetchActiveOrders(),
      fetchPendingOrders(),
      fetchClosedOrders(),
      fetchMarketStatus(),
      fetchSymbolList(),
      fetchFinancialLogs(),
      fetchAccountSummary(),
    ])

    // Update store with fetched data
    if (userDataRes.success) {
      store.setUserData(userDataRes.data)
      console.log('User data loaded:', userDataRes.data)
    }

    if (activeOrdersRes.success) {
      store.setActiveOrders(activeOrdersRes.data)
      console.log('Active orders loaded:', activeOrdersRes.data.length, 'orders')
    }

    if (pendingOrdersRes.success) {
      store.setPendingOrders(pendingOrdersRes.data)
      console.log('Pending orders loaded:', pendingOrdersRes.data.length, 'orders')
    }

    if (closedOrdersRes.success) {
      store.setClosedOrders(closedOrdersRes.data)
      console.log('Closed orders loaded:', closedOrdersRes.data.length, 'orders')
    }

    if (marketStatusRes.success) {
      // CFD follows equity status
      const statusData = {
        ...marketStatusRes.data,
        cfd: marketStatusRes.data.equity || 'closed',
      }
      store.setMarketStatus(statusData)
      console.log('Market status loaded:', statusData)
    } else if (marketStatusRes.equity || marketStatusRes.forex || marketStatusRes.crypto) {
      // Handle direct response without success wrapper
      // CFD follows equity status
      const statusData = {
        ...marketStatusRes,
        cfd: marketStatusRes.equity || 'closed',
      }
      store.setMarketStatus(statusData)
      console.log('Market status loaded:', statusData)
    }

    // Symbol list response structure is different - it returns data directly
    if (symbolListRes.success) {
      store.setSymbolList(symbolListRes.data)
      console.log(
        'Symbol list loaded:',
        symbolListRes.data.markets?.length,
        'markets,',
        symbolListRes.data.symbols?.length,
        'symbols',
      )
    } else if (symbolListRes.markets && symbolListRes.symbols) {
      // Handle direct response without success wrapper
      store.setSymbolList({
        markets: symbolListRes.markets,
        symbols: symbolListRes.symbols,
      })
      console.log(
        'Symbol list loaded:',
        symbolListRes.markets?.length,
        'markets,',
        symbolListRes.symbols?.length,
        'symbols',
      )
    } else {
      console.warn('Symbol list fetch failed:', symbolListRes)
    }

    if (financialLogsRes.success) {
      store.setFinancialLogs(financialLogsRes.data)
      console.log('Financial logs loaded:', financialLogsRes.data.length, 'logs')
    }

    if (accountSummaryRes.success) {
      store.setAccountSummary(accountSummaryRes)
      console.log(
        'Account summary loaded:',
        accountSummaryRes.deposits?.length,
        'deposits,',
        accountSummaryRes.withdrawals?.length,
        'withdrawals',
      )
    } else if (accountSummaryRes.deposits && accountSummaryRes.withdrawals) {
      // Handle direct response without success wrapper
      store.setAccountSummary(accountSummaryRes)
      console.log(
        'Account summary loaded:',
        accountSummaryRes.deposits?.length,
        'deposits,',
        accountSummaryRes.withdrawals?.length,
        'withdrawals',
      )
    }

    // Mark as initialized
    store.setInitialized(true)
    console.log('Trade dashboard initialization complete')
  } catch (error) {
    console.error('Error initializing trade dashboard:', error)
  }
}

/**
 * Manually refresh user data
 * Can be called by user action to update balance/margin info
 */
export async function refreshUserData() {
  const store = useTradeDashboardStore()
  store.setLoadingState('userData', true)

  try {
    const resp = await fetchUserData()
    if (resp.success) {
      store.setUserData(resp.data)
    }
    return resp
  } finally {
    store.setLoadingState('userData', false)
  }
}

/**
 * Manually refresh active orders
 */
export async function refreshActiveOrders() {
  const store = useTradeDashboardStore()
  store.setLoadingState('activeOrders', true)

  try {
    const resp = await fetchActiveOrders()
    if (resp.success) {
      store.setActiveOrders(resp.data)
    }
    return resp
  } finally {
    store.setLoadingState('activeOrders', false)
  }
}

/**
 * Manually refresh pending orders
 */
export async function refreshPendingOrders() {
  const store = useTradeDashboardStore()
  store.setLoadingState('pendingOrders', true)

  try {
    const resp = await fetchPendingOrders()
    if (resp.success) {
      store.setPendingOrders(resp.data)
    }
    return resp
  } finally {
    store.setLoadingState('pendingOrders', false)
  }
}

/**
 * Manually refresh closed orders
 */
export async function refreshClosedOrders() {
  const store = useTradeDashboardStore()
  store.setLoadingState('closedOrders', true)

  try {
    const resp = await fetchClosedOrders()
    if (resp.success) {
      store.setClosedOrders(resp.data)
    }
    return resp
  } finally {
    store.setLoadingState('closedOrders', false)
  }
}

/**
 * Manually refresh market status
 */
export async function refreshMarketStatus() {
  const store = useTradeDashboardStore()
  store.setLoadingState('marketStatus', true)

  try {
    const resp = await fetchMarketStatus()
    if (resp.success) {
      // CFD follows equity status
      const statusData = {
        ...resp.data,
        cfd: resp.data.equity || 'closed',
      }
      store.setMarketStatus(statusData)
    } else if (resp.equity || resp.forex || resp.crypto) {
      // Handle direct response without success wrapper
      // CFD follows equity status
      const statusData = {
        ...resp,
        cfd: resp.equity || 'closed',
      }
      store.setMarketStatus(statusData)
    }
    return resp
  } finally {
    store.setLoadingState('marketStatus', false)
  }
}

/**
 * Manually refresh symbol list
 */
export async function refreshSymbolList() {
  const store = useTradeDashboardStore()
  store.setLoadingState('symbolList', true)

  try {
    const resp = await fetchSymbolList()
    console.log('Symbol list refresh response:', resp)

    if (resp.success) {
      store.setSymbolList(resp.data)
    } else if (resp.markets && resp.symbols) {
      // Handle direct response without success wrapper
      store.setSymbolList({
        markets: resp.markets,
        symbols: resp.symbols,
      })
    }
    return resp
  } finally {
    store.setLoadingState('symbolList', false)
  }
}

/**
 * Manually refresh financial logs
 */
export async function refreshFinancialLogs() {
  const store = useTradeDashboardStore()
  store.setLoadingState('financialLogs', true)

  try {
    const resp = await fetchFinancialLogs()
    if (resp.success) {
      store.setFinancialLogs(resp.data)
    }
    return resp
  } finally {
    store.setLoadingState('financialLogs', false)
  }
}

/**
 * Manually refresh account summary
 */
export async function refreshAccountSummary() {
  const store = useTradeDashboardStore()
  store.setLoadingState('accountSummary', true)

  try {
    const resp = await fetchAccountSummary()
    if (resp.success) {
      store.setAccountSummary(resp)
    } else if (resp.deposits && resp.withdrawals) {
      // Handle direct response without success wrapper
      store.setAccountSummary(resp)
    }
    return resp
  } finally {
    store.setLoadingState('accountSummary', false)
  }
}

/**
 * Refresh all trading data (orders, summary, statements)
 * This is useful for the refresh button to reload all data
 */
export async function refreshAllTradingData() {
  console.log('Refreshing all trading data...')

  try {
    // Refresh orders, account summary, and financial logs in parallel
    await Promise.all([
      refreshUserData(),
      refreshActiveOrders(),
      refreshPendingOrders(),
      refreshClosedOrders(),
      refreshFinancialLogs(),
      refreshAccountSummary(),
    ])

    console.log('All trading data refreshed successfully')
    return { success: true }
  } catch (error) {
    console.error('Error refreshing trading data:', error)
    return { success: false, error }
  }
}

/**
 * Check if user is logged in by checking auth token
 */
export function isUserLoggedIn() {
  const authToken = localStorage.getItem('authToken') || sessionStorage.getItem('authToken')
  const isLoggedIn = !!authToken
  console.log('Checking if user is logged in:', isLoggedIn)
  return isLoggedIn
}
