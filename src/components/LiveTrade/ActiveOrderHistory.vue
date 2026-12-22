<script setup>
import { computed, watch, onMounted, onUnmounted, ref } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import moment from 'moment'
import { fetchMultipleUSDRates } from '@/utils/currencyConverter'
import { refreshUserData } from '@/utils/initiateTradeDashboard'
import InputNumber from 'primevue/inputnumber'
import DsSheet from '@/components/v2/DsSheet.vue'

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

// Design v2: same mapping, design-system pill colours
const getStatusClass = (status) => {
  switch (status) {
    case 'open':
      return 'ds-pill-up'
    case 'pending':
      return 'ds-pill-warn'
    case 'closed':
      return ''
    default:
      return ''
  }
}

// Design v2: same rule, design-system up/down colours
const getPLClass = (pl) => {
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'ds-up'
  if (plValue < 0) return 'ds-down'
  return 'ds-t-3'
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
        baseAmt > 0 ? parseFloat(order.buying_price) / baseAmt : parseFloat(order.buying_price) || 0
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

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The requests above are unchanged.
// ---------------------------------------------------------------------------
const STATUS_KEYS = { open: 'common.open', pending: 'common.pending', closed: 'common.closed' }
const statusLabel = (status) => (STATUS_KEYS[status] ? t(STATUS_KEYS[status]) : status)
const stepperPT = {
  root: { class: 'ds-num' },
  incrementButton: { class: 'ds-num-btn' },
  decrementButton: { class: 'ds-num-btn' },
}
</script>

<template>
  <div>
    <div class="ds-table-scroll">
      <table class="ds-table ds-compact">
        <thead>
          <tr>
            <th>{{ $t('trade.symbol') }} / {{ $t('trade.type') }} · {{ $t('trade.openDate') }}</th>
            <th>{{ $t('trade.lotsUnit') }}</th>
            <th class="ds-num">{{ $t('trade.openPrice') }}</th>
            <th class="ds-num">{{ $t('trade.currentPrice') }}</th>
            <th class="ds-num">{{ $t('trade.profitLoss') }}</th>
            <th class="ds-num">{{ $t('trade.closePrice') }}</th>
            <th>{{ $t('trade.tpSl') }}</th>
            <th>{{ $t('common.status') }}</th>
            <th class="ds-act ds-sticky-end">{{ $t('common.action') }}</th>
          </tr>
        </thead>
        <TransitionGroup tag="tbody" name="ds-row">
          <tr v-for="order in enhancedOrders" :key="order.id">
            <!-- Symbol / Type -->
            <td>
              <span class="ao-sym">
                <span class="ds-side-tag" :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'">{{
                  order.type === 'buy' ? $t('trade.buy') : $t('trade.sell')
                }}</span>
                <span>
                  <b class="ds-ltr"
                    >{{ order.base_c }}{{ order.quote_c ? '/' + order.quote_c : '' }}</b
                  >
                  <span class="ds-cell-sub"
                    ><span class="ds-ltr">#{{ order.id }}</span> ·
                    {{ formatDate(order.start_trade_at) }}</span
                  >
                </span>
              </span>
            </td>

            <!-- Lots/Unit -->
            <td>
              <span class="ds-ltr">{{ parseFloat(order.base_amount) }}</span> {{ $t('trade.lots') }}
              <span class="ds-cell-sub"
                ><span class="ds-ltr">({{ order.number_of_unit * order.base_amount }})</span>
                {{ $t('trade.units') }}</span
              >
            </td>

            <!-- Open Price -->
            <td class="ds-num ds-ltr">
              ${{
                order.openPriceUnit.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              }}
            </td>

            <!-- Current Price -->
            <td class="ds-num ds-ltr" :class="order.currentPrice > 0 ? '' : 'ds-t-3'">
              {{
                order.currentPrice > 0
                  ? `$${order.currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : 'N/A'
              }}
            </td>

            <!-- P/L -->
            <td class="ds-num ds-ltr ao-pl" :class="getPLClass(order.calculatedPL)">
              ${{ order.calculatedPL.toFixed(2) }}
            </td>

            <!-- Close Price -->
            <td class="ds-num ds-ltr">
              ${{
                order.closePriceUnit.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })
              }}
            </td>

            <!-- TP/SL (tap to edit) -->
            <td>
              <span class="ao-tpsl">
                <button
                  type="button"
                  class="ao-edit ds-up"
                  :aria-label="$t('trade.editTakeProfit')"
                  @click="openEditTP(order)"
                >
                  <span class="ds-ltr">{{ order.profit_rate || '-' }}</span>
                  <i class="ph ph-pencil-simple"></i>
                </button>
                <button
                  type="button"
                  class="ao-edit ds-down"
                  :aria-label="$t('trade.editStopLoss')"
                  @click="openEditSL(order)"
                >
                  <span class="ds-ltr">{{ order.loss_rate || '-' }}</span>
                  <i class="ph ph-pencil-simple"></i>
                </button>
              </span>
            </td>

            <!-- Status -->
            <td>
              <span class="ds-pill ds-pill-sm" :class="getStatusClass(order.status)">{{
                statusLabel(order.status)
              }}</span>
            </td>

            <!-- Action - Close Button -->
            <td class="ds-act ds-sticky-end">
              <button
                type="button"
                class="ds-btn ds-btn-danger-soft ds-btn-sm"
                @click="openCloseOrder(order)"
              >
                {{ $t('common.close') }}
              </button>
            </td>
          </tr>
        </TransitionGroup>
      </table>

      <div v-if="enhancedOrders.length === 0" class="ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-tray"></i></div>
        <div class="ds-empty-title">{{ $t('orders.noActiveOrders') }}</div>
      </div>
    </div>

    <!-- Total Active P/L Display -->
    <div v-if="enhancedOrders.length > 0" class="ao-total">
      <span>{{ $t('trade.totalActivePL') }}</span>
      <span class="ao-total-v ds-ltr" :class="getPLClass(tradeDashboard.totalActivePL)">
        ${{ tradeDashboard.totalActivePL.toFixed(2) }}
      </span>
    </div>

    <!-- Edit Take Profit Dialog -->
    <DsSheet v-model:open="showEditTPDialog" :title="t('trade.editTakeProfit')">
      <div class="ds-field">
        <span class="ds-field-label">{{ $t('trade.takeProfit') }}</span>
        <InputNumber
          v-model="editTPValue"
          :min="0"
          :step="0.01"
          :minFractionDigits="2"
          :maxFractionDigits="2"
          showButtons
          buttonLayout="horizontal"
          incrementIcon="ph ph-plus"
          decrementIcon="ph ph-minus"
          :aria-label="$t('trade.takeProfit')"
          :pt="stepperPT"
        />
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            @click="showEditTPDialog = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-buy ds-btn-lg"
            :class="{ 'is-loading': isUpdatingTP }"
            :disabled="isUpdatingTP"
            @click="updateTakeProfit"
          >
            <span class="ds-btn-label">{{ t('trade.update') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>

    <!-- Edit Stop Loss Dialog -->
    <DsSheet v-model:open="showEditSLDialog" :title="t('trade.editStopLoss')">
      <div class="ds-field">
        <span class="ds-field-label">{{ $t('trade.stopLoss') }}</span>
        <InputNumber
          v-model="editSLValue"
          :min="0"
          :step="0.01"
          :minFractionDigits="2"
          :maxFractionDigits="2"
          showButtons
          buttonLayout="horizontal"
          incrementIcon="ph ph-plus"
          decrementIcon="ph ph-minus"
          :aria-label="$t('trade.stopLoss')"
          :pt="stepperPT"
        />
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            @click="showEditSLDialog = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-sell ds-btn-lg"
            :class="{ 'is-loading': isUpdatingSL }"
            :disabled="isUpdatingSL"
            @click="updateStopLoss"
          >
            <span class="ds-btn-label">{{ t('trade.update') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>

    <!-- Close Order Confirmation Dialog -->
    <DsSheet v-model:open="showCloseOrderDialog" :title="t('trade.closeOrder')">
      <div v-if="closingOrder" class="ao-close">
        <p class="ds-t-2">{{ $t('orders.closeOrderConfirm') }}</p>
        <div class="ds-card ao-close-card">
          <div class="ao-close-head">
            <div>
              <div class="ao-close-name">
                <span class="ds-ltr"
                  >{{ closingOrder.base_c
                  }}{{ closingOrder.quote_c ? '/' + closingOrder.quote_c : '' }}</span
                >
                <span
                  class="ds-side-tag"
                  :class="closingOrder.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                  >{{ closingOrder.type === 'buy' ? $t('trade.buy') : $t('trade.sell') }}</span
                >
              </div>
              <div class="ds-cell-sub ds-ltr">#{{ closingOrder.id }}</div>
            </div>
            <div class="ao-close-pl ds-ltr" :class="getPLClass(closingOrder.calculatedPL)">
              ${{ closingOrder.calculatedPL.toFixed(2) }}
            </div>
          </div>
          <div class="ds-kv">
            <span class="ds-k">{{ $t('trade.lots') }}</span>
            <span class="ds-v ds-ltr">{{ closingOrder.base_amount }}</span>
          </div>
        </div>
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            :disabled="isClosingOrder"
            @click="showCloseOrderDialog = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-danger ds-btn-lg"
            :class="{ 'is-loading': isClosingOrder }"
            :disabled="isClosingOrder"
            @click="handleCloseOrder"
          >
            <span class="ds-btn-label">{{ t('trade.closeOrder') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
.ao-sym {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ao-sym b {
  font-weight: 600;
}
.ao-pl {
  font-weight: 650;
}
.ao-tpsl {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}
.ao-edit {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 6px;
  margin-inline-start: -6px;
  border-radius: 8px;
  font-size: 13px;
  transition: background-color var(--d-fast) ease;
}
.ao-edit i {
  font-size: 12px;
  color: var(--text-3);
  opacity: 0;
  transition: opacity var(--d-fast) ease;
}
.ao-edit:hover,
.ao-edit:focus-visible {
  background: var(--fill);
}
.ao-edit:hover i,
.ao-edit:focus-visible i {
  opacity: 1;
}
@media (hover: none) {
  .ao-edit i {
    opacity: 1;
  }
}
.ao-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
  padding: 12px 16px;
  border-radius: var(--r-tile);
  background: var(--fill);
  font-size: 14px;
  font-weight: 550;
  color: var(--text-2);
}
.ao-total-v {
  font-size: 18px;
  font-weight: 700;
}
.ao-close {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.ao-close-card {
  padding: 14px 16px 6px;
  box-shadow: none;
  background: var(--fill);
  border-color: transparent;
}
.ao-close-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 6px;
}
.ao-close-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 620;
}
.ao-close-pl {
  font-size: 20px;
  font-weight: 700;
}
</style>
