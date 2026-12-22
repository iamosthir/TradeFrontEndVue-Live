<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import InputNumber from 'primevue/inputnumber'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { refreshAllTradingData } from '@/utils/initiateTradeDashboard'
import { translateMarket } from '@/utils/marketName'
import DsSeg from '@/components/v2/DsSeg.vue'
import DsSwitch from '@/components/v2/DsSwitch.vue'
import DsSheet from '@/components/v2/DsSheet.vue'
import DsSlideConfirm from '@/components/v2/DsSlideConfirm.vue'

// Design v2: `side` opens the form on Buy or Sell; `confirmStyle` is 'button'
// (website) or 'slide' (the app's order sheet).
const props = defineProps({
  side: { type: String, default: '' },
  confirmStyle: { type: String, default: 'button' },
})

// Stores
const dashboardStore = useTradeDashboardStore()
const authStore = useAuthStore()
const toast = useToast()
const { t } = useI18n()

const orderType = ref('buy') // 'buy' or 'sell'
const amount = ref(1) // Default amount (units), will be updated based on symbol type

// Take Profit / Stop Loss / Pending states
const enableTakeProfit = ref(false)
const takeProfitRate = ref(0)
const enableStopLoss = ref(false)
const stopLossRate = ref(0)
const enablePending = ref(false)
const pendingRate = ref(0)

// Dialog state for trade permission warning
const showPermissionDialog = ref(false)

// Get selected symbol from store
const selectedSymbol = computed(() => dashboardStore.selectedSymbol)

// Computed symbol name (concatenate base_curr + quote_curr)
const activeSymbol = computed(() => {
  if (!selectedSymbol.value) return 'N/A'
  const base = selectedSymbol.value.base_curr || ''
  const quote = selectedSymbol.value.quote_curr || ''
  return `${base}${quote}`
})

// Get market name from selected symbol
const marketName = computed(() => {
  return selectedSymbol.value?.market || 'N/A'
})

// Map market name to market status key
const marketStatusKey = computed(() => {
  const market = marketName.value.toLowerCase()
  if (market.includes('crypto')) return 'crypto'
  if (market.includes('forex')) return 'forex'
  if (market.includes('cfd')) return 'cfd'
  // Stock, Commd/Commodities, Indices all map to equity. Match on 'comm' so
  // both the abbreviated and spelled-out market names from the API resolve —
  // 'commd' alone misses 'Commodities' and silently falls through to closed.
  if (market.includes('stock') || market.includes('comm') || market.includes('indices')) {
    return 'equity'
  }
  return null
})

// Get market status (open/closed)
const marketStatus = computed(() => {
  const key = marketStatusKey.value
  if (!key || !dashboardStore.marketStatus) return 'closed'
  return dashboardStore.marketStatus[key] || 'closed'
})

// Market status display with color
const marketStatusDisplay = computed(() => {
  const status = marketStatus.value
  return {
    text: status === 'open' ? t('trade.marketOpen') : t('trade.marketClosed'),
    color: status === 'open' ? 'text-green-400' : 'text-red-400',
    bgColor: status === 'open' ? 'bg-green-400' : 'bg-red-400',
    isOpen: status === 'open',
  }
})

// Get live price for selected symbol
const livePrice = computed(() => {
  const symbol = activeSymbol.value
  if (!symbol || !dashboardStore.livePrice || !dashboardStore.livePrice[symbol]) {
    return { bp: 0, ap: 0 }
  }
  return dashboardStore.livePrice[symbol]
})

// Buy and Sell prices from live data
const buyPrice = computed(() => {
  return livePrice.value.ap || 0 // Ask price for buying
})

const sellPrice = computed(() => {
  return livePrice.value.bp || 0 // Bid price for selling
})

// Get quote currency for display
const quoteCurrency = computed(() => {
  return selectedSymbol.value?.quote_curr || ''
})

// Current price based on order type
const currentPrice = computed(() => {
  return orderType.value === 'buy' ? buyPrice.value : sellPrice.value
})

// Get default amount based on market type
const getDefaultAmount = () => {
  const market = marketName.value.toLowerCase()
  if (market.includes('forex')) return 1000
  if (market.includes('crypto')) return 1
  return 10 // Default for stocks, commodities, indices, etc.
}

// Watch for symbol changes and update default amount
watch(selectedSymbol, () => {
  amount.value = getDefaultAmount()
})

// Computed property for lots (calculate from amount / number_of_unit for backend)
const lots = computed(() => {
  const numberOfUnit = selectedSymbol.value?.number_of_unit || 1
  return amount.value / numberOfUnit
})

// Units is the same as amount
const units = computed(() => {
  return amount.value
})

// Watch for take profit checkbox - set current price only when enabled
watch(enableTakeProfit, (newVal) => {
  if (newVal) {
    takeProfitRate.value = currentPrice.value
  }
})

// Watch for stop loss checkbox - set current price only when enabled
watch(enableStopLoss, (newVal) => {
  if (newVal) {
    stopLossRate.value = currentPrice.value
  }
})

// Watch for pending order checkbox - set current price only when enabled
watch(enablePending, (newVal) => {
  if (newVal) {
    pendingRate.value = currentPrice.value
  }
})

// Color for Take Profit input (green if > current price, red if < current price)
// Design v2: same rule, design-system colours.
const takeProfitColor = computed(() => {
  if (takeProfitRate.value > currentPrice.value) {
    return 'ds-up'
  } else if (takeProfitRate.value < currentPrice.value) {
    return 'ds-down'
  }
  return 'ds-t-2'
})

// Ensure stop loss doesn't exceed current price
watch(stopLossRate, (newVal) => {
  if (enableStopLoss.value && newVal > currentPrice.value) {
    stopLossRate.value = currentPrice.value
  }
})

// Reactive passthrough config for Take Profit input (design v2 classes)
const takeProfitPT = computed(() => ({
  root: { class: `bsf-num ${takeProfitColor.value}` },
  incrementButton: { class: 'bsf-num-btn' },
  decrementButton: { class: 'bsf-num-btn' },
}))

// Reactive passthrough config for Stop Loss input
const stopLossPT = computed(() => ({
  root: { class: 'bsf-num ds-down' },
  incrementButton: { class: 'bsf-num-btn' },
  decrementButton: { class: 'bsf-num-btn' },
}))

// Reactive passthrough config for Pending Order input
const pendingPT = computed(() => ({
  root: { class: 'bsf-num ds-warn' },
  incrementButton: { class: 'bsf-num-btn' },
  decrementButton: { class: 'bsf-num-btn' },
}))

// Required Margin calculation with leverage
const requiredMargin = computed(() => {
  if (!selectedSymbol.value) return 0

  const price = orderType.value === 'buy' ? buyPrice.value : sellPrice.value
  const numberOfUnit = selectedSymbol.value.number_of_unit || 1
  const leverage = authStore.user?.leverage_amount || 1

  // Formula: (price * lots * number_of_unit) / leverage
  const margin = (price * lots.value * numberOfUnit) / leverage

  return margin.toFixed(2)
})

// Check if trade mode is enabled
const hasTradeMode = computed(() => {
  return authStore.user?.trade_mode === 'on'
})

// Account status
const accountSuspended = ref(false)

// Loading state for order submission
const isSubmitting = ref(false)

// Method for Confirm Order button
const confirmOrder = async () => {
  if (accountSuspended.value || isSubmitting.value) {
    return
  }

  // Check if market is closed
  if (!marketStatusDisplay.value.isOpen) {
    toast.add({
      severity: 'error',
      summary: t('trade.marketClosedError'),
      detail: t('trade.marketClosedErrorDesc'),
      life: 3000,
    })
    return
  }

  // Check if trade mode is enabled
  if (!hasTradeMode.value) {
    showPermissionDialog.value = true
    return
  }

  isSubmitting.value = true

  try {
    // Prepare request body according to API specification
    const requestBody = {
      orderType: orderType.value,
      lot: lots.value.toString(),
      market: selectedSymbol.value?.market || '',
      base_curr: selectedSymbol.value?.base_curr || '',
      quote_curr: selectedSymbol.value?.quote_curr || '',
      takeProfit: enableTakeProfit.value,
      profitRate: enableTakeProfit.value ? takeProfitRate.value : null,
      stopLoss: enableStopLoss.value,
      lossRate: enableStopLoss.value ? stopLossRate.value : null,
      pending: enablePending.value,
      pendingRate: enablePending.value ? pendingRate.value : null,
      unit: parseFloat(units.value),
      usd_rate: null,
      symbolId: selectedSymbol.value?.id || null,
    }

    const resp = await window.API.post('/exchange', requestBody)
    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('trade.orderFailed'),
        detail: data.msg || 'Failed to place order',
        life: 5000,
      })
    } else if (data.status === 'ok') {
      toast.add({
        severity: 'success',
        summary: t('trade.orderCreated'),
        detail: data.msg || 'Order was placed successfully',
        life: 3000,
      })

      // Refresh all trading data after successful order
      await refreshAllTradingData()

      // Reset form to defaults
      amount.value = getDefaultAmount()
      enableTakeProfit.value = false
      takeProfitRate.value = 0
      enableStopLoss.value = false
      stopLossRate.value = 0
      enablePending.value = false
      pendingRate.value = 0
    }
  } catch (e) {
    console.error('Error placing order:', e)
    toast.add({
      severity: 'error',
      summary: t('trade.orderFailed'),
      detail: e.response?.data?.msg || 'An error occurred while placing the order',
      life: 5000,
    })
  } finally {
    isSubmitting.value = false
  }
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The /exchange request above is unchanged.
// ---------------------------------------------------------------------------

// Open on the side the user tapped (app order sheet)
watch(
  () => props.side,
  (side) => {
    if (side === 'buy' || side === 'sell') orderType.value = side
  },
  { immediate: true },
)

const sideOptions = computed(() => [
  { value: 'sell', label: t('trade.sell') },
  { value: 'buy', label: t('trade.buy') },
])

const freeMargin = computed(() => (parseFloat(dashboardStore.userData.free_margin) || 0).toFixed(2))

// Slide to confirm calls the same confirmOrder, then is ready for the next order
const slide = ref(null)
const onSlideConfirm = async () => {
  await confirmOrder()
  slide.value?.reset()
}
</script>

<template>
  <div class="bsf">
    <!-- Market Status Header -->
    <div class="bsf-head">
      <div class="bsf-symbol">
        <span class="bsf-symbol-name ds-ltr">{{ activeSymbol }}</span>
        <span class="bsf-symbol-sub"
          >{{ translateMarket(marketName) }} {{ $t('trade.market') }}</span
        >
      </div>
      <span class="ds-pill" :class="marketStatusDisplay.isOpen ? 'ds-pill-up' : 'ds-pill-down'">
        <span v-if="marketStatusDisplay.isOpen" class="ds-live-dot"></span>
        <i v-else class="ph ph-lock-simple"></i>
        {{ marketStatusDisplay.text }}
      </span>
    </div>

    <!-- SELL - BUY -->
    <DsSeg
      v-model="orderType"
      variant="side"
      size="lg"
      :label="$t('trade.type')"
      :options="sideOptions"
    />

    <!-- Price for the chosen side -->
    <div class="bsf-price">
      <span class="bsf-price-k">{{ $t('trade.price') }}</span>
      <span
        v-if="marketStatusDisplay.isOpen"
        class="bsf-price-v ds-ltr"
        :class="orderType === 'buy' ? 'ds-up' : 'ds-down'"
        >{{ currentPrice }} <small>{{ quoteCurrency }}</small></span
      >
      <span v-else class="ds-pill ds-pill-down"
        ><i class="ph ph-lock-simple"></i>{{ $t('trade.marketClosed') }}</span
      >
    </div>

    <!-- Amount Input -->
    <div class="ds-field">
      <label for="amount" class="ds-field-label">{{ $t('trade.amount') }}</label>
      <InputNumber
        inputId="amount"
        v-model="amount"
        :min="0.1"
        :step="0.1"
        :minFractionDigits="0"
        :maxFractionDigits="5"
        showButtons
        buttonLayout="horizontal"
        incrementIcon="ph ph-plus"
        decrementIcon="ph ph-minus"
        :pt="{
          root: { class: 'bsf-num' },
          incrementButton: { class: 'bsf-num-btn' },
          decrementButton: { class: 'bsf-num-btn' },
        }"
      />
      <p class="ds-field-help">
        {{ orderType === 'buy' ? $t('trade.youWillBuy') : $t('trade.youWillSell') }}
        <b class="ds-ltr">{{ units }}</b> {{ $t('trade.units') }}
        <span class="ds-ltr">({{ lots.toFixed(2) }} {{ $t('trade.lots') }})</span>
      </p>
    </div>

    <!-- Required Margin -->
    <div class="ds-card bsf-sum">
      <div class="ds-kv">
        <span class="ds-k">{{ $t('trade.requiredMargin') }}</span>
        <span class="ds-v ds-ltr">{{ requiredMargin }} $</span>
      </div>
      <div class="ds-kv">
        <span class="ds-k">{{ $t('trade.freeMargin') }}</span>
        <span class="ds-v ds-ltr">{{ freeMargin }} $</span>
      </div>
    </div>

    <!-- Take Profit, Stop Loss, Pending Order -->
    <div class="ds-group bsf-opts">
      <div class="ds-row ds-no-icon">
        <span class="ds-row-main">
          <label for="takeProfit" class="ds-row-title bsf-opt-title">
            <i class="ph ph-arrow-up-right ds-up"></i>{{ $t('trade.takeProfit') }}
          </label>
        </span>
        <DsSwitch id="takeProfit" v-model="enableTakeProfit" />
      </div>
      <div class="ds-reveal" :class="{ 'is-open': enableTakeProfit }">
        <div>
          <div class="bsf-opt-body">
            <span class="ds-field-label">{{ $t('trade.atRate') }}</span>
            <InputNumber
              v-if="enableTakeProfit"
              v-model="takeProfitRate"
              :min="0"
              :step="0.01"
              :minFractionDigits="2"
              :maxFractionDigits="2"
              showButtons
              buttonLayout="horizontal"
              incrementIcon="ph ph-plus"
              decrementIcon="ph ph-minus"
              :aria-label="$t('trade.takeProfit')"
              :pt="takeProfitPT"
            />
          </div>
        </div>
      </div>

      <div class="ds-row ds-no-icon">
        <span class="ds-row-main">
          <label for="stopLoss" class="ds-row-title bsf-opt-title">
            <i class="ph ph-arrow-down-right ds-down"></i>{{ $t('trade.stopLoss') }}
          </label>
        </span>
        <DsSwitch id="stopLoss" v-model="enableStopLoss" />
      </div>
      <div class="ds-reveal" :class="{ 'is-open': enableStopLoss }">
        <div>
          <div class="bsf-opt-body">
            <span class="ds-field-label">{{ $t('trade.atRate') }}</span>
            <InputNumber
              v-if="enableStopLoss"
              v-model="stopLossRate"
              :min="0"
              :max="currentPrice"
              :step="0.01"
              :minFractionDigits="2"
              :maxFractionDigits="2"
              showButtons
              buttonLayout="horizontal"
              incrementIcon="ph ph-plus"
              decrementIcon="ph ph-minus"
              :aria-label="$t('trade.stopLoss')"
              :pt="stopLossPT"
            />
          </div>
        </div>
      </div>

      <div class="ds-row ds-no-icon">
        <span class="ds-row-main">
          <label for="pending" class="ds-row-title bsf-opt-title">
            <i class="ph ph-clock ds-accent-t"></i>{{ $t('trade.pendingOrder') }}
          </label>
        </span>
        <DsSwitch id="pending" v-model="enablePending" />
      </div>
      <div class="ds-reveal" :class="{ 'is-open': enablePending }">
        <div>
          <div class="bsf-opt-body">
            <span class="ds-field-label">{{ $t('trade.atRate') }}</span>
            <InputNumber
              v-if="enablePending"
              v-model="pendingRate"
              :min="0"
              :step="0.01"
              :minFractionDigits="2"
              :maxFractionDigits="2"
              showButtons
              buttonLayout="horizontal"
              incrementIcon="ph ph-plus"
              decrementIcon="ph ph-minus"
              :aria-label="$t('trade.pendingOrder')"
              :pt="pendingPT"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Account Suspended Warning -->
    <div v-if="accountSuspended" class="ds-banner ds-danger" role="alert">
      <i class="ph-fill ph-warning-octagon"></i>
      <div>
        <div class="ds-banner-title">{{ $t('trade.accountSuspended') }}</div>
        <div class="ds-banner-text">{{ $t('trade.accountSuspendedLowBalance') }}</div>
      </div>
    </div>

    <!-- Confirm Order -->
    <DsSlideConfirm
      v-if="confirmStyle === 'slide'"
      ref="slide"
      :label="orderType === 'buy' ? $t('trade.slideToBuy') : $t('trade.slideToSell')"
      :tone="orderType"
      :busy="isSubmitting"
      :disabled="accountSuspended"
      @confirm="onSlideConfirm"
    />
    <button
      v-else
      type="button"
      class="ds-btn ds-btn-lg ds-btn-block"
      :class="[orderType === 'buy' ? 'ds-btn-buy' : 'ds-btn-sell', { 'is-loading': isSubmitting }]"
      :disabled="accountSuspended || isSubmitting"
      :aria-busy="isSubmitting"
      @click="confirmOrder"
    >
      <i :class="['ph', orderType === 'buy' ? 'ph-arrow-up' : 'ph-arrow-down']"></i>
      <span class="ds-btn-label">{{
        orderType === 'buy' ? $t('trade.confirmBuyOrder') : $t('trade.confirmSellOrder')
      }}</span>
    </button>

    <!-- Trade Permission Dialog -->
    <DsSheet v-model:open="showPermissionDialog" :title="$t('trade.tradingNotPermitted')">
      <div class="bsf-perm">
        <span class="bsf-perm-icon"><i class="ph-fill ph-warning"></i></span>
        <p>{{ $t('trade.tradingNotPermittedText') }}</p>
      </div>
      <template #foot>
        <button
          type="button"
          class="ds-btn ds-btn-primary ds-btn-block"
          @click="showPermissionDialog = false"
        >
          {{ $t('common.close') }}
        </button>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
.bsf {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.bsf-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.bsf-symbol {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.bsf-symbol-name {
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.015em;
}
.bsf-symbol-sub {
  font-size: 12.5px;
  color: var(--text-3);
}
.bsf-price {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 0 4px;
}
.bsf-price-k {
  font-size: 13px;
  color: var(--text-3);
}
.bsf-price-v {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.bsf-price-v small {
  font-size: 13px;
  font-weight: 550;
  color: var(--text-3);
}
.bsf-sum {
  padding: 4px 16px;
  box-shadow: none;
  background: var(--fill);
  border-color: transparent;
}
.bsf-opts {
  margin-inline: 0;
  box-shadow: none;
}
.bsf-opt-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}
.bsf-opt-title i {
  font-size: 17px;
}
.bsf-opt-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 16px 16px;
}

/* PrimeVue InputNumber as a pill stepper */
:deep(.bsf-num.p-inputnumber) {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) 44px;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 52px;
  padding: 4px;
  border-radius: var(--r-pill);
  background: var(--fill);
}
:deep(.bsf-num .p-inputnumber-decrement-button) {
  order: -1;
}
:deep(.bsf-num-btn.p-inputnumber-button) {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: var(--r-pill);
  background: var(--bg-raised);
  color: var(--text);
  font-size: 18px;
  display: grid;
  place-items: center;
  transition: transform var(--d-press) var(--ease-out);
}
:deep(.bsf-num-btn.p-inputnumber-button:active) {
  transform: scale(0.88);
}
:deep(.bsf-num .p-inputnumber-input) {
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  text-align: center;
  font-size: 19px;
  font-weight: 620;
  letter-spacing: -0.01em;
  direction: ltr;
  color: var(--text);
}
:deep(.bsf-num.ds-up .p-inputnumber-input) {
  color: var(--up);
}
:deep(.bsf-num.ds-down .p-inputnumber-input) {
  color: var(--down);
}
:deep(.bsf-num.ds-warn .p-inputnumber-input) {
  color: var(--warn);
}
:deep(.bsf-num .p-inputnumber-input:focus) {
  outline: none;
}
:deep(.bsf-num.p-inputnumber:focus-within) {
  box-shadow: 0 0 0 2px var(--accent);
}
.bsf-opts :deep(.bsf-num.p-inputnumber) {
  background: var(--bg);
}
.bsf-opts :deep(.bsf-num-btn.p-inputnumber-button) {
  background: var(--fill);
}
/* Dark themes: stepper buttons one step lighter than the track */
:global(html.dark .bsf .bsf-num-btn.p-inputnumber-button) {
  background: var(--fill-strong);
}

.bsf-perm {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 8px 4px 4px;
  text-align: center;
  color: var(--text-2);
}
.bsf-perm-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--warn-soft);
  color: var(--warn);
  font-size: 30px;
}
</style>
