<script setup>
import { computed, watch, onMounted, onUnmounted, ref } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import { fetchMultipleUSDRates } from '@/utils/currencyConverter'
import { refreshUserData } from '@/utils/initiateTradeDashboard'
import InputNumber from 'primevue/inputnumber'
import DsSheet from '@/components/v2/DsSheet.vue'
import { formatPrice } from '@/utils/priceFormat'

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
// Prices at pip precision, lots without float noise, P/L signed (as on Orders)
const qty = (v) => (parseFloat(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 8 })
const signedPL = (pl) => {
  const plValue = parseFloat(pl) || 0
  const formatted = Math.abs(plValue).toFixed(2)
  if (plValue > 0) return '+$' + formatted
  if (plValue < 0) return '-$' + formatted
  return '$' + formatted
}
// Symbol icons from the symbol list (falls back to a letter mark)
const failedIcons = ref({})
const iconFor = (order) => {
  const symbols = tradeDashboard.symbolList?.symbols || []
  const match = symbols.find(
    (s) => s.base_curr === order.base_c && (s.quote_curr || '') === (order.quote_c || ''),
  )
  return failedIcons.value[order.id] ? '' : match?.pair_icon || ''
}
// TP / SL chooser: closes, then opens the existing edit sheet
const showTpSlSheet = ref(false)
const tpSlOrder = ref(null)
let tpSlNext = null
const openTpSl = (order) => {
  tpSlOrder.value = order
  tpSlNext = null
  showTpSlSheet.value = true
}
const pickTpSl = (kind) => {
  tpSlNext = kind
  showTpSlSheet.value = false
}
const onTpSlClosed = () => {
  const order = tpSlOrder.value
  if (order && tpSlNext === 'tp') openEditTP(order)
  else if (order && tpSlNext === 'sl') openEditSL(order)
  tpSlNext = null
}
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
            <th>{{ $t('trade.symbol') }}</th>
            <th class="oh-opt-type">{{ $t('trade.type') }}</th>
            <th class="ds-num">{{ $t('trade.lots') }}</th>
            <th class="ds-num">{{ $t('trade.openPrice') }}</th>
            <th class="ds-num">{{ $t('trade.currentPrice') }}</th>
            <th class="ds-num">{{ $t('trade.profitLoss') }}</th>
            <th class="ds-act">
              <span class="sr-only">{{ $t('common.action') }}</span>
            </th>
          </tr>
        </thead>
        <TransitionGroup tag="tbody" name="ds-row">
          <tr v-for="order in enhancedOrders" :key="order.id">
            <!-- Symbol -->
            <td>
              <span class="ds-sym-cell">
                <span class="ds-sym ds-sm">
                  <img
                    v-if="iconFor(order)"
                    :src="iconFor(order)"
                    alt=""
                    @error="failedIcons[order.id] = true"
                  />
                  <span v-else class="ds-mono-mark">{{ (order.base_c || '?').slice(0, 3) }}</span>
                </span>
                <span>
                  <b class="ds-ltr"
                    >{{ order.base_c }}{{ order.quote_c ? '/' + order.quote_c : '' }}</b
                  >
                  <small class="ao-sub"
                    ><span class="ds-ltr">#{{ order.id }}</span
                    ><span
                      class="ao-inline-side"
                      :class="order.type === 'buy' ? 'ds-up' : 'ds-down'"
                      >{{ order.type === 'buy' ? $t('trade.buy') : $t('trade.sell') }}</span
                    ></small
                  >
                </span>
              </span>
            </td>

            <!-- Type -->
            <td class="oh-opt-type">
              <span class="ds-side-tag" :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'">{{
                order.type === 'buy' ? $t('trade.buy') : $t('trade.sell')
              }}</span>
            </td>

            <!-- Lots -->
            <td class="ds-num ds-ltr">{{ qty(order.base_amount) }}</td>

            <!-- Open Price -->
            <td class="ds-num ds-ltr">{{ formatPrice(order.openPriceUnit) }}</td>

            <!-- Current Price -->
            <td class="ds-num ds-ltr" :class="order.currentPrice > 0 ? '' : 'ds-t-3'">
              {{ order.currentPrice > 0 ? formatPrice(order.currentPrice) : '-' }}
            </td>

            <!-- P/L -->
            <td class="ds-num ds-ltr ao-pl" :class="getPLClass(order.calculatedPL)">
              {{ signedPL(order.calculatedPL) }}
            </td>

            <!-- Actions: TP/SL, Close -->
            <td class="ds-act">
              <span class="ao-acts">
                <button
                  type="button"
                  class="ds-icon-btn ds-sm ao-tpsl-btn"
                  :class="{ 'has-value': order.profit_rate || order.loss_rate }"
                  :aria-label="$t('trade.tpSl')"
                  :title="$t('trade.tpSl')"
                  @click="openTpSl(order)"
                >
                  <i class="ph ph-sliders-horizontal"></i>
                </button>
                <button
                  type="button"
                  class="ds-btn ds-btn-secondary ds-btn-sm"
                  @click="openCloseOrder(order)"
                >
                  {{ $t('common.close') }}
                </button>
              </span>
            </td>
          </tr>
        </TransitionGroup>
      </table>

      <div v-if="enhancedOrders.length === 0" class="ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-tray"></i></div>
        <div class="ds-empty-title">{{ $t('orders.noActiveOrders') }}</div>
      </div>
    </div>

    <!-- TP / SL: pick which one to edit (opens the same edit sheets as before) -->
    <DsSheet v-model:open="showTpSlSheet" :title="t('trade.tpSl')" @closed="onTpSlClosed">
      <div v-if="tpSlOrder" class="ds-group ao-tpsl-group">
        <button type="button" class="ds-row ds-press-row" @click="pickTpSl('tp')">
          <span class="ds-row-icon ao-tp-icon"><i class="ph ph-trend-up"></i></span>
          <span class="ds-row-main">
            <span class="ds-row-title">{{ $t('trade.takeProfit') }}</span>
          </span>
          <span class="ds-row-trail">
            <span class="ds-ltr">{{ tpSlOrder.profit_rate || '-' }}</span>
            <i class="ph ph-pencil-simple ds-row-chev"></i>
          </span>
        </button>
        <button type="button" class="ds-row ds-press-row" @click="pickTpSl('sl')">
          <span class="ds-row-icon ao-sl-icon"><i class="ph ph-trend-down"></i></span>
          <span class="ds-row-main">
            <span class="ds-row-title">{{ $t('trade.stopLoss') }}</span>
          </span>
          <span class="ds-row-trail">
            <span class="ds-ltr">{{ tpSlOrder.loss_rate || '-' }}</span>
            <i class="ph ph-pencil-simple ds-row-chev"></i>
          </span>
        </button>
      </div>
    </DsSheet>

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
.ao-pl {
  font-weight: 650;
}
/* Buy / Sell under the symbol: shown only when the Type column is hidden */
.ao-inline-side {
  display: none;
  font-weight: 600;
}
.ao-acts {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.ao-tpsl-btn {
  color: var(--text-3);
}
.ao-tpsl-btn.has-value {
  color: var(--accent-text);
}
.ao-tpsl-btn:hover,
.ao-tpsl-btn:focus-visible {
  color: var(--text);
  background: var(--fill);
}
.ao-tpsl-group {
  --gutter: 0px;
  box-shadow: none;
}
.ao-tp-icon {
  background: var(--up-soft);
  color: var(--up);
}
.ao-sl-icon {
  background: var(--down-soft);
  color: var(--down);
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
