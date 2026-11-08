<script setup>
import { computed, watch, onMounted, onUnmounted, ref } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import moment from 'moment'
import { fetchMultipleUSDRates } from '@/utils/currencyConverter'
import { refreshUserData } from '@/utils/initiateTradeDashboard'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Button from 'primevue/button'

const tradeDashboard = useTradeDashboardStore()
const authStore = useAuthStore()
const { t } = useI18n()
const toast = useToast()

// Polling interval reference
let pollingInterval = null
const POLLING_INTERVAL = 5000 // 5 seconds

const activeOrders = computed(() => tradeDashboard.activeOrders)

// Fetch prices from REST API for CFD, Stock, and Commd orders
async function fetchPricesForOrders() {
  const ordersNeedingPrices = activeOrders.value.filter((order) => {
    const market = (order.market || '').toLowerCase()
    return market.includes('cfd') || market.includes('stock') || market.includes('commd')
  })

  if (ordersNeedingPrices.length === 0) return

  // Fetch prices for unique symbols
  const symbolsToFetch = new Map()
  ordersNeedingPrices.forEach((order) => {
    const symbol = `${order.base_c}${order.quote_c || ''}`
    const market = (order.market || '').toLowerCase()
    let marketParam = market

    // Map market names
    if (market.includes('stock')) marketParam = 'stock'
    else if (market.includes('commd')) marketParam = 'commd'
    else if (market.includes('cfd')) marketParam = 'cfd'

    if (!symbolsToFetch.has(symbol)) {
      symbolsToFetch.set(symbol, {
        market: marketParam,
        base_curr: order.base_c,
        quote_curr: order.quote_c || '',
      })
    }
  })

  // Fetch each symbol price
  for (const [symbol, data] of symbolsToFetch) {
    try {
      const params = {
        market: data.market,
        base_curr: data.base_curr,
      }

      // Stock, Commd, CFD don't need quote_curr
      const response = await window.API.get('/fetch-symbol-price', { params })

      if (response.data.success && response.data.data) {
        const priceData = {
          pair: symbol,
          ap: parseFloat(response.data.data.ask),
          bp: parseFloat(response.data.data.bid),
          isTemporary: true,
        }
        tradeDashboard.updateLivePrice(priceData)
      }
    } catch (error) {
      console.error(`Failed to fetch price for ${symbol}:`, error)
    }
  }
}

// Poll active orders to detect server-side closes (SL/TP triggers)
const pollActiveOrders = async () => {
  try {
    const resp = await window.API.post('/active-orders', {})
    if (resp.data.success) {
      const currentOrderIds = new Set(activeOrders.value.map((order) => order.id))
      const newOrders = resp.data.data
      const newOrderIds = new Set(newOrders.map((order) => order.id))

      // Check if any orders were removed (closed by SL/TP)
      const removedOrderIds = [...currentOrderIds].filter((id) => !newOrderIds.has(id))

      // Always apply the fresh rows. An admin editing open price or lots leaves
      // the id set untouched, so keying the update off ids alone silently threw
      // the edit away and left P/L computed from a stale unit_price.
      tradeDashboard.setActiveOrders(newOrders)

      if (removedOrderIds.length > 0) {
        // Also refresh closed orders to show newly closed orders
        const closedOrdersResp = await window.API.post('/closed-orders', {})
        if (closedOrdersResp.data.success) {
          tradeDashboard.setClosedOrders(closedOrdersResp.data.data)
        }

        // Refresh user data (balance, equity, margins)
        await refreshUserData()

        // Show notification
        toast.add({
          severity: 'info',
          summary: t('trade.orderClosed'),
          detail: t('trade.ordersAutoClosed', { count: removedOrderIds.length }),
          life: 5000,
        })
      }
    }
  } catch (error) {
    console.error('Error polling active orders:', error)
  }
}

// Fetch USD rates and prices when component mounts
onMounted(async () => {
  const uniqueCurrencies = [
    ...new Set(
      activeOrders.value.filter((order) => order.quote_c !== 'USD').map((order) => order.quote_c),
    ),
  ]
  if (uniqueCurrencies.length > 0) {
    await fetchMultipleUSDRates(uniqueCurrencies)
  }

  // Fetch prices for CFD, Stock, and Commd orders
  await fetchPricesForOrders()

  // Start polling for order status changes every 5 seconds
  pollingInterval = setInterval(pollActiveOrders, POLLING_INTERVAL)
})

// Clean up polling on component unmount
onUnmounted(() => {
  if (pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
  }
})

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return moment(dateString).format('D MMM YY, HH:mm')
}

const getStatusClass = (status) => {
  switch (status) {
    case 'open':
      return 'bg-green-500/20 text-green-400'
    case 'pending':
      return 'bg-yellow-500/20 text-yellow-400'
    case 'closed':
      return 'bg-surface-500/20 text-surface-400'
    default:
      return 'bg-surface-600 text-surface-300'
  }
}

const getPLClass = (pl) => {
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'text-green-400'
  if (plValue < 0) return 'text-red-400'
  return 'text-surface-400'
}

// Get current price for an order from live price data
const getCurrentPrice = (order) => {
  const symbol = `${order.base_c}${order.quote_c || ''}`
  const livePriceData = tradeDashboard.livePrice[symbol]

  if (!livePriceData) {
    return 0
  }

  // For buy orders, get bid price (bp), for sell orders get ask price (ap)
  return order.type === 'buy' ? livePriceData.bp : livePriceData.ap
}

// Enhanced orders with live P/L calculations
const enhancedOrders = computed(() => {
  return activeOrders.value
    .map((order) => {
      const symbol = `${order.base_c}${order.quote_c || ''}`
      const currentPrice = getCurrentPrice(order)

      // Get USD rate from cache (synchronous)
      let usdRate = tradeDashboard.currencyRates[order.quote_c] || 1

      let pl = 0
      if (currentPrice && currentPrice !== 0) {
        if (order.type === 'buy') {
          pl = (currentPrice - order.unit_price) * order.base_amount * usdRate
        } else {
          pl = (order.unit_price - currentPrice) * order.base_amount * usdRate
        }
      }

      // The DB stores open/close prices multiplied by the volume (base_amount).
      // Show the ACTUAL per-unit price instead — i.e. divide the stored value by
      // base_amount (this matches the live current price, which is per-unit).
      const baseAmt = parseFloat(order.base_amount) || 0
      const openPriceUnit =
        baseAmt > 0
          ? parseFloat(order.buying_price) / baseAmt
          : parseFloat(order.buying_price) || 0
      const closedTotal = parseFloat(order.closed_amount) || 0
      const closePriceUnit = baseAmt > 0 ? closedTotal / baseAmt : closedTotal

      return {
        ...order,
        symbol,
        currentPrice,
        calculatedPL: pl,
        usdRate,
        openPriceUnit,
        closePriceUnit,
      }
    })
    .sort((a, b) => b.id - a.id) // Sort by ID descending - newest first
})

// Watch for changes in orders or prices and update total P/L
watch(
  enhancedOrders,
  (orders) => {
    const total = orders.reduce((sum, order) => sum + (order.calculatedPL || 0), 0)
    tradeDashboard.setTotalActivePL(total)
  },
  { deep: true, immediate: true },
)

// Dialog states for editing TP/SL
const showEditTPDialog = ref(false)
const showEditSLDialog = ref(false)
const editingOrder = ref(null)
const editTPValue = ref(0)
const editSLValue = ref(0)
const isUpdatingTP = ref(false)
const isUpdatingSL = ref(false)

// Open Take Profit edit dialog
const openEditTP = (order) => {
  editingOrder.value = order
  editTPValue.value = order.profit_rate || 0
  showEditTPDialog.value = true
}

// Open Stop Loss edit dialog
const openEditSL = (order) => {
  editingOrder.value = order
  editSLValue.value = order.loss_rate || 0
  showEditSLDialog.value = true
}

// Update Take Profit
const updateTakeProfit = async () => {
  if (!editingOrder.value) return

  isUpdatingTP.value = true

  try {
    const resp = await window.API.post('/update-take-profit', {
      orderId: editingOrder.value.id,
      tp: editTPValue.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('trade.updateFailed'),
        detail: data.msg || 'Failed to update take profit',
        life: 3000,
      })
    } else {
      toast.add({
        severity: 'success',
        summary: t('trade.updateSuccess'),
        detail: t('trade.takeProfitUpdated'),
        life: 3000,
      })

      // Refresh active orders
      const activeOrdersResp = await window.API.post('/active-orders', {})
      if (activeOrdersResp.data.success) {
        tradeDashboard.setActiveOrders(activeOrdersResp.data.data)
      }

      showEditTPDialog.value = false
    }
  } catch (error) {
    console.error('Error updating take profit:', error)
    toast.add({
      severity: 'error',
      summary: t('trade.updateFailed'),
      detail: error.response?.data?.msg || 'An error occurred',
      life: 3000,
    })
  } finally {
    isUpdatingTP.value = false
  }
}

// Update Stop Loss
const updateStopLoss = async () => {
  if (!editingOrder.value) return

  isUpdatingSL.value = true

  try {
    const resp = await window.API.post('/update-stop-loss', {
      orderId: editingOrder.value.id,
      sl: editSLValue.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('trade.updateFailed'),
        detail: data.msg || 'Failed to update stop loss',
        life: 3000,
      })
    } else {
      toast.add({
        severity: 'success',
        summary: t('trade.updateSuccess'),
        detail: t('trade.stopLossUpdated'),
        life: 3000,
      })

      // Refresh active orders
      const activeOrdersResp = await window.API.post('/active-orders', {})
      if (activeOrdersResp.data.success) {
        tradeDashboard.setActiveOrders(activeOrdersResp.data.data)
      }

      showEditSLDialog.value = false
    }
  } catch (error) {
    console.error('Error updating stop loss:', error)
    toast.add({
      severity: 'error',
      summary: t('trade.updateFailed'),
      detail: error.response?.data?.msg || 'An error occurred',
      life: 3000,
    })
  } finally {
    isUpdatingSL.value = false
  }
}

// Dialog state for closing order
const showCloseOrderDialog = ref(false)
const closingOrder = ref(null)
const isClosingOrder = ref(false)

// Open close order confirmation dialog
const openCloseOrder = (order) => {
  closingOrder.value = order
  showCloseOrderDialog.value = true
}

// Suspend account helper function
const suspendAccount = async () => {
  try {
    const resp = await window.API.post('/suspend-account', {})
    const data = resp.data

    if (data.status === 'ok') {
      // Clear all active orders
      tradeDashboard.setActiveOrders([])
      console.log('Account suspended, active orders cleared')
    }
  } catch (error) {
    console.error('Error suspending account:', error)
  }
}

// Close order function
const handleCloseOrder = async () => {
  if (!closingOrder.value) return

  isClosingOrder.value = true

  try {
    const resp = await window.API.post('/close-deal', {
      orderId: closingOrder.value.id,
      pl: closingOrder.value.calculatedPL,
    })

    const data = resp.data

    if (data.status === 'account_suspend') {
      // Call suspend account endpoint
      await suspendAccount()

      // Update user profile to get latest account status and balance
      await authStore.fetchUserProfile()

      // Update trade dashboard user data (balance, equity, margins, etc.)
      await refreshUserData()

      toast.add({
        severity: 'warn',
        summary: t('trade.accountSuspended'),
        detail: data.msg || t('trade.accountSuspendedLowBalance'),
        life: 6000,
      })

      showCloseOrderDialog.value = false
    } else if (data.status === 'ok') {
      toast.add({
        severity: 'success',
        summary: t('trade.orderClosed'),
        detail: data.msg || t('trade.orderClosedSuccess'),
        life: 5000,
      })

      // Refresh active orders
      const activeOrdersResp = await window.API.post('/active-orders', {})
      if (activeOrdersResp.data.success) {
        tradeDashboard.setActiveOrders(activeOrdersResp.data.data)
      }

      // Refresh closed orders
      const closedOrdersResp = await window.API.post('/closed-orders', {})
      if (closedOrdersResp.data.success) {
        tradeDashboard.setClosedOrders(closedOrdersResp.data.data)
      }

      // Update user profile to get updated balance and other data
      await authStore.fetchUserProfile()

      // Update trade dashboard user data (balance, equity, margins, etc.)
      await refreshUserData()

      showCloseOrderDialog.value = false
    } else if (data.status === 'fail') {
      toast.add({
        severity: 'error',
        summary: t('trade.failedToCloseOrder'),
        detail: data.msg || t('trade.invalidRequest'),
        life: 3000,
      })
    }
  } catch (error) {
    console.error('Error closing order:', error)
    toast.add({
      severity: 'error',
      summary: t('trade.error'),
      detail: error.response?.data?.msg || t('trade.errorClosingOrder'),
      life: 3000,
    })
  } finally {
    isClosingOrder.value = false
  }
}
</script>

<template>
  <div>
    <div class="hidden md:flex justify-between text-xs text-surface-400 mb-3 px-2">
      <span class="w-2/12">{{ $t('trade.symbol') }} / {{ $t('trade.type') }}</span>
      <span class="w-2/12">{{ $t('trade.lotsUnit') }}</span>
      <span class="w-2/12">{{ $t('trade.openDate') }}</span>
      <span class="w-2/12">{{ $t('trade.openPrice') }}</span>
      <span class="w-2/12">{{ $t('trade.currentPrice') }}</span>
      <span class="w-2/12">{{ $t('trade.profitLoss') }}</span>
      <span class="w-2/12">{{ $t('trade.closePrice') }}</span>
      <span class="w-1/12">{{ $t('trade.tpSl') }}</span>
      <span class="w-1/12 text-right">{{ $t('common.status') }}</span>
      <span class="w-1/12 text-right">{{ $t('common.action') }}</span>
    </div>

    <div class="overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
      <div
        v-for="order in enhancedOrders"
        :key="order.id"
        class="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg hover:bg-surface-800 border-b border-surface-700/50"
      >
        <!-- Symbol / Type -->
        <div class="w-full md:w-2/12 flex items-center mb-2 md:mb-0">
          <div
            class="w-8 h-8 rounded-full flex text-xs items-center justify-center mr-3 text-white"
            :class="[order.type === 'buy' ? 'bg-green-600' : 'bg-red-600']"
          >
            <span class="uppercase">{{ order.type }}</span>
          </div>
          <div>
            <div class="font-semibold">
              {{ order.base_c }}{{ order.quote_c ? '/' + order.quote_c : '' }}
            </div>
            <div class="text-sm text-primary-400">#{{ order.id }}</div>
          </div>
        </div>

        <!-- Lots/Unit -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.lotsUnit') }}:</span>
          <span>{{ parseFloat(order.base_amount) }} Lots</span>
          <br />
          <span class="text-[12px] text-primary-600"
            >( {{ order.number_of_unit * order.base_amount }} ) Units</span
          >
        </div>

        <!-- Open Date -->
        <div class="w-full md:w-2/12 text-sm text-surface-400 mb-2 md:mb-0">
          <span class="md:hidden mr-2">{{ $t('trade.openDate') }}:</span>
          {{ formatDate(order.start_trade_at) }}
        </div>

        <!-- Open Price -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.openPrice') }}:</span>
          <span class="text-[12px]"
            >${{
              order.openPriceUnit.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }}</span
          >
        </div>

        <!-- Current Price -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.currentPrice') }}:</span>
          <span
            class="text-[12px]"
            :class="order.currentPrice > 0 ? 'text-primary-400' : 'text-surface-500'"
          >
            {{
              order.currentPrice > 0
                ? `$${order.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : 'N/A'
            }}
          </span>
        </div>

        <!-- P/L -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.profitLoss') }}:</span>
          <span :class="getPLClass(order.calculatedPL)" class="font-bold">
            ${{ order.calculatedPL.toFixed(2) }}
          </span>
        </div>

        <!-- Close Price -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.closePrice') }}:</span>
          <span
            >${{
              order.closePriceUnit.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }}</span
          >
        </div>

        <!-- TP/SL -->
        <div class="w-full md:w-1/12 mb-2 md:mb-0 text-sm">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.tpSl') }}:</span>
          <div class="flex flex-col gap-1">
            <!-- Take Profit -->
            <div
              class="flex items-center gap-1 group cursor-pointer hover:bg-surface-700/50 px-1 py-0.5 rounded transition-colors"
              @click="openEditTP(order)"
            >
              <span class="text-green-400">{{ order.profit_rate || '-' }}</span>
              <i
                class="pi pi-pencil text-[10px] text-surface-500 opacity-0 group-hover:opacity-100 transition-opacity"
              ></i>
            </div>
            <!-- Stop Loss -->
            <div
              class="flex items-center gap-1 group cursor-pointer hover:bg-surface-700/50 px-1 py-0.5 rounded transition-colors"
              @click="openEditSL(order)"
            >
              <span class="text-red-400">{{ order.loss_rate || '-' }}</span>
              <i
                class="pi pi-pencil text-[10px] text-surface-500 opacity-0 group-hover:opacity-100 transition-opacity"
              ></i>
            </div>
          </div>
        </div>

        <!-- Status -->
        <div class="w-full md:w-1/12 flex justify-end mb-2 md:mb-0">
          <span
            class="text-xs font-medium py-1 px-3 rounded-full uppercase"
            :class="getStatusClass(order.status)"
          >
            {{ order.status }}
          </span>
        </div>

        <!-- Action - Close Button -->
        <div class="w-full md:w-1/12 flex justify-end">
          <button
            @click="openCloseOrder(order)"
            class="px-3 py-1 text-xs font-medium bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
          >
            {{ $t('common.close') }}
          </button>
        </div>
      </div>

      <div v-if="enhancedOrders.length === 0" class="text-center text-surface-500 p-8">
        {{ $t('orders.noActiveOrders') }}
      </div>
    </div>

    <!-- Total Active P/L Display -->
    <div
      v-if="enhancedOrders.length > 0"
      class="mt-4 p-4 bg-surface-800 rounded-lg border border-surface-700"
    >
      <div class="flex justify-between items-center">
        <span class="text-surface-300 font-medium">{{ $t('trade.totalActivePL') }}</span>
        <span
          :class="[
            'text-xl font-bold',
            tradeDashboard.totalActivePL > 0
              ? 'text-green-400'
              : tradeDashboard.totalActivePL < 0
                ? 'text-red-400'
                : 'text-surface-400',
          ]"
        >
          ${{ tradeDashboard.totalActivePL.toFixed(2) }}
        </span>
      </div>
    </div>

    <!-- Edit Take Profit Dialog -->
    <Dialog
      v-model:visible="showEditTPDialog"
      modal
      :closable="true"
      :draggable="false"
      class="w-[90vw] max-w-md"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <i class="pi pi-chart-line text-green-400 text-xl"></i>
          <span class="font-bold text-lg">{{ t('trade.editTakeProfit') }}</span>
        </div>
      </template>

      <div class="py-4">
        <label class="text-surface-700 dark:text-surface-300 text-sm font-medium mb-2 block">
          Take Profit Rate
        </label>
        <InputNumber
          v-model="editTPValue"
          :min="0"
          :step="0.01"
          :minFractionDigits="2"
          :maxFractionDigits="2"
          showButtons
          buttonLayout="horizontal"
          incrementButtonIcon="pi pi-plus"
          decrementButtonIcon="pi pi-minus"
          class="w-full"
          :pt="{
            root: { class: 'w-full' },
            input: {
              class:
                'bg-surface-100 dark:bg-surface-700 border-surface-300 dark:border-surface-600 text-surface-900 dark:text-white text-center w-full',
            },
            incrementButton: {
              class: 'bg-green-600 hover:bg-green-500 border-surface-600 text-white',
            },
            decrementButton: { class: 'bg-red-600 hover:bg-red-500 border-surface-600 text-white' },
          }"
        />
      </div>

      <template #footer>
        <div class="flex gap-2 w-full">
          <Button
            :label="t('common.cancel')"
            @click="showEditTPDialog = false"
            class="flex-1 bg-surface-600 hover:bg-surface-700 text-white px-4 py-2"
          />
          <Button
            :label="t('trade.update')"
            @click="updateTakeProfit"
            :loading="isUpdatingTP"
            :disabled="isUpdatingTP"
            class="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2"
          />
        </div>
      </template>
    </Dialog>

    <!-- Edit Stop Loss Dialog -->
    <Dialog
      v-model:visible="showEditSLDialog"
      modal
      :closable="true"
      :draggable="false"
      class="w-[90vw] max-w-md"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <i class="pi pi-exclamation-triangle text-red-400 text-xl"></i>
          <span class="font-bold text-lg">{{ t('trade.editStopLoss') }}</span>
        </div>
      </template>

      <div class="py-4">
        <label class="text-surface-700 dark:text-surface-300 text-sm font-medium mb-2 block">
          Stop Loss Rate
        </label>
        <InputNumber
          v-model="editSLValue"
          :min="0"
          :step="0.01"
          :minFractionDigits="2"
          :maxFractionDigits="2"
          showButtons
          buttonLayout="horizontal"
          incrementButtonIcon="pi pi-plus"
          decrementButtonIcon="pi pi-minus"
          class="w-full"
          :pt="{
            root: { class: 'w-full' },
            input: {
              class:
                'bg-surface-100 dark:bg-surface-700 border-surface-300 dark:border-surface-600 text-surface-900 dark:text-white text-center w-full',
            },
            incrementButton: {
              class: 'bg-green-600 hover:bg-green-500 border-surface-600 text-white',
            },
            decrementButton: { class: 'bg-red-600 hover:bg-red-500 border-surface-600 text-white' },
          }"
        />
      </div>

      <template #footer>
        <div class="flex gap-2">
          <Button
            :label="t('common.cancel')"
            @click="showEditSLDialog = false"
            class="flex-1 bg-surface-600 hover:bg-surface-700 text-white px-4 py-2"
          />
          <Button
            :label="t('trade.update')"
            @click="updateStopLoss"
            :loading="isUpdatingSL"
            :disabled="isUpdatingSL"
            class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2"
          />
        </div>
      </template>
    </Dialog>

    <!-- Close Order Confirmation Dialog -->
    <Dialog
      v-model:visible="showCloseOrderDialog"
      modal
      :closable="true"
      :draggable="false"
      class="w-[90vw] max-w-md"
    >
      <template #header>
        <div class="flex items-center gap-2">
          <i class="pi pi-times-circle text-red-500 text-xl"></i>
          <span class="font-bold text-lg">{{ t('trade.closeOrder') }}</span>
        </div>
      </template>

      <div class="py-4" v-if="closingOrder">
        <p class="text-surface-700 dark:text-surface-300 mb-4">
          Are you sure you want to close this order?
        </p>
        <div class="bg-surface-100 dark:bg-surface-800 p-4 rounded-lg space-y-2">
          <div class="flex justify-between">
            <span class="text-surface-600 dark:text-surface-400">Symbol:</span>
            <span class="font-semibold dark:text-white"
              >{{ closingOrder.base_c
              }}{{ closingOrder.quote_c ? '/' + closingOrder.quote_c : '' }}</span
            >
          </div>
          <div class="flex justify-between">
            <span class="text-surface-600 dark:text-surface-400">Type:</span>
            <span class="font-semibold uppercase dark:text-white">{{ closingOrder.type }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-surface-600 dark:text-surface-400">Lots:</span>
            <span class="font-semibold dark:text-white">{{ closingOrder.base_amount }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-surface-600 dark:text-surface-400">Current P/L:</span>
            <span
              class="font-bold text-lg"
              :class="
                closingOrder.calculatedPL > 0
                  ? 'text-green-500'
                  : closingOrder.calculatedPL < 0
                    ? 'text-red-500'
                    : 'text-surface-500'
              "
            >
              ${{ closingOrder.calculatedPL.toFixed(2) }}
            </span>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="flex gap-2 w-full">
          <Button
            :label="t('common.cancel')"
            @click="showCloseOrderDialog = false"
            class="flex-1 bg-surface-600 hover:bg-surface-700 text-white px-4 py-2"
          />
          <Button
            :label="t('trade.closeOrder')"
            @click="handleCloseOrder"
            :loading="isClosingOrder"
            :disabled="isClosingOrder"
            class="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #4b5563;
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #6b7280;
}
</style>
