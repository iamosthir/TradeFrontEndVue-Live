<script setup>
import { ref, computed, watch } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import InputNumber from 'primevue/inputnumber'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Message from 'primevue/message'
import Divider from 'primevue/divider'
import Dialog from 'primevue/dialog'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { refreshAllTradingData } from '@/utils/initiateTradeDashboard'
import { translateMarket } from '@/utils/marketName'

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
const takeProfitColor = computed(() => {
  if (takeProfitRate.value > currentPrice.value) {
    return 'text-green-400'
  } else if (takeProfitRate.value < currentPrice.value) {
    return 'text-red-400'
  }
  return 'text-surface-300'
})

// Ensure stop loss doesn't exceed current price
watch(stopLossRate, (newVal) => {
  if (enableStopLoss.value && newVal > currentPrice.value) {
    stopLossRate.value = currentPrice.value
  }
})

// Reactive passthrough config for Take Profit input
const takeProfitPT = computed(() => ({
  root: { class: 'w-full' },
  input: {
    class: `bg-surface-700 border-surface-600 ${takeProfitColor.value} text-center w-full font-bold`,
  },
  incrementButton: {
    class: 'bg-green-600 hover:bg-green-500 border-surface-600 text-white',
  },
  decrementButton: { class: 'bg-red-600 hover:bg-red-500 border-surface-600 text-white' },
}))

// Reactive passthrough config for Stop Loss input
const stopLossPT = computed(() => ({
  root: { class: 'w-full' },
  input: { class: 'bg-surface-700 border-surface-600 text-red-400 text-center w-full font-bold' },
  incrementButton: {
    class: 'bg-green-600 hover:bg-green-500 border-surface-600 text-white',
  },
  decrementButton: { class: 'bg-red-600 hover:bg-red-500 border-surface-600 text-white' },
}))

// Reactive passthrough config for Pending Order input
const pendingPT = computed(() => ({
  root: { class: 'w-full' },
  input: { class: 'bg-surface-700 border-surface-600 text-yellow-400 text-center w-full font-bold' },
  incrementButton: {
    class: 'bg-green-600 hover:bg-green-500 border-surface-600 text-white',
  },
  decrementButton: { class: 'bg-red-600 hover:bg-red-500 border-surface-600 text-white' },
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
</script>

<template>
  <div class="text-white w-full">
    <!-- Market Status Header -->
    <div class="text-center mb-6 pb-4 border-b border-surface-700">
      <h4 class="text-lg font-semibold text-surface-300 mb-1">
        {{ translateMarket(marketName) }} {{ $t('trade.market') }}
      </h4>
      <div class="flex items-center justify-center">
        <span
          class="w-2 h-2 rounded-full mr-2"
          :class="[marketStatusDisplay.bgColor, marketStatusDisplay.isOpen ? 'animate-pulse' : '']"
        ></span>
        <p class="text-sm font-medium" :class="marketStatusDisplay.color">
          {{ marketStatusDisplay.text }}
        </p>
      </div>
    </div>

    <!-- Symbol Display -->
    <div class="text-center mb-6">
      <h3 class="text-2xl font-bold mb-2">{{ activeSymbol }}</h3>
    </div>

    <!-- SELL - BUY Buttons -->
    <div class="flex space-x-3 mb-6">
      <!-- Sell Button -->
      <button
        @click="orderType = 'sell'"
        class="flex-1 p-2 md:p-4 rounded-xl cursor-pointer transition-all duration-200 border-2 relative overflow-hidden group"
        :class="[
          orderType === 'sell'
            ? 'bg-red-600 border-red-500 shadow-lg shadow-red-500/50'
            : 'border-red-600/50 hover:border-red-600 hover:bg-red-900/20',
        ]"
      >
        <div
          class="absolute inset-0 bg-gradient-to-br from-red-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
        ></div>
        <div class="relative z-10">
          <span class="block text-xl font-bold mb-1">{{ $t('trade.sell').toUpperCase() }}</span>
          <span v-if="marketStatusDisplay.isOpen" class="block text-base">
            {{ sellPrice }} {{ quoteCurrency }}
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 rounded-full bg-red-500 text-white px-2 py-0.5 text-[11px] font-semibold ring-1 ring-red-300/40"
          >
            <i class="pi pi-lock text-[9px]"></i>{{ $t('trade.marketClosed') }}
          </span>
        </div>
      </button>

      <!-- Buy Button -->
      <button
        @click="orderType = 'buy'"
        class="flex-1 p-2 md:p-4 rounded-xl cursor-pointer transition-all duration-200 border-2 relative overflow-hidden group"
        :class="[
          orderType === 'buy'
            ? 'bg-green-600 border-green-500 shadow-lg shadow-green-500/50'
            : 'border-green-600/50 hover:border-green-600 hover:bg-green-900/20',
        ]"
      >
        <div
          class="absolute inset-0 bg-gradient-to-br from-primary-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
        ></div>
        <div class="relative z-10">
          <span class="block text-xl font-bold mb-1">{{ $t('trade.buy').toUpperCase() }}</span>
          <span v-if="marketStatusDisplay.isOpen" class="block text-base">
            {{ buyPrice }} {{ quoteCurrency }}
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 rounded-full bg-red-500 text-white px-2 py-0.5 text-[11px] font-semibold ring-1 ring-red-300/40"
          >
            <i class="pi pi-lock text-[9px]"></i>{{ $t('trade.marketClosed') }}
          </span>
        </div>
      </button>
    </div>

    <!-- Amount Input -->
    <div class="mb-6">
      <label for="amount" class="flex text-surface-300 text-sm font-medium mb-2 items-center">
        <i class="pi pi-chart-bar mr-2 text-primary-400"></i>
        {{ $t('trade.amount') }}
      </label>
      <InputNumber
        id="amount"
        v-model="amount"
        :min="0.1"
        :step="0.1"
        :minFractionDigits="0"
        :maxFractionDigits="5"
        showButtons
        buttonLayout="horizontal"
        incrementButtonIcon="pi pi-plus"
        decrementButtonIcon="pi pi-minus"
        class="w-full"
        :pt="{
          root: { class: 'w-full' },
          input: { class: 'bg-surface-700 border-surface-600 text-white text-lg w-full' },
          incrementButton: { class: 'bg-surface-600 hover:bg-surface-500 border-surface-600' },
          decrementButton: { class: 'bg-surface-600 hover:bg-surface-500 border-surface-600' },
        }"
      />
      <p class="text-sm text-surface-400 mt-2 flex items-center">
        <i class="pi pi-info-circle mr-1"></i>
        {{ orderType === 'buy' ? $t('trade.youWillBuy') : $t('trade.youWillSell') }}
        <span class="font-bold ml-1">{{ units }}</span> {{ $t('trade.units') }}
        <span class="text-surface-500 ml-2">({{ lots.toFixed(2) }} {{ $t('trade.lots') }})</span>
      </p>
    </div>

    <Divider class="my-6" />

    <!-- Required Margin -->
    <div class="text-center my-6 p-4 bg-surface-700/30 rounded-xl border border-surface-700">
      <p class="text-surface-300 text-sm mb-2">{{ $t('trade.requiredMargin') }}</p>
      <p class="text-3xl font-bold text-yellow-400">{{ requiredMargin }} $</p>
    </div>

    <Divider class="my-6" />

    <!-- Take Profit & Stop Loss -->
    <div class="space-y-4 mb-6">
      <!-- Take Profit -->
      <div>
        <div class="flex items-center mb-3">
          <Checkbox v-model="enableTakeProfit" inputId="takeProfit" :binary="true" class="mr-2" />
          <label
            for="takeProfit"
            class="text-surface-300 font-medium cursor-pointer flex items-center"
          >
            <i class="pi pi-arrow-up mr-2 text-green-400"></i>
            {{ $t('trade.takeProfit') }}
          </label>
        </div>
        <div v-if="enableTakeProfit" class="pl-8">
          <label class="text-surface-400 text-sm block mb-2">{{ $t('trade.atRate') }}</label>
          <InputNumber
            v-model="takeProfitRate"
            :min="0"
            :step="0.01"
            :minFractionDigits="2"
            :maxFractionDigits="2"
            showButtons
            buttonLayout="horizontal"
            incrementButtonIcon="pi pi-plus"
            decrementButtonIcon="pi pi-minus"
            class="w-full"
            :pt="takeProfitPT"
          />
        </div>
      </div>

      <!-- Stop Loss -->
      <div>
        <div class="flex items-center mb-3">
          <Checkbox v-model="enableStopLoss" inputId="stopLoss" :binary="true" class="mr-2" />
          <label for="stopLoss" class="text-surface-300 font-medium cursor-pointer flex items-center">
            <i class="pi pi-arrow-down mr-2 text-red-400"></i>
            {{ $t('trade.stopLoss') }}
          </label>
        </div>
        <div v-if="enableStopLoss" class="pl-8">
          <label class="text-surface-400 text-sm block mb-2">{{ $t('trade.atRate') }}</label>
          <InputNumber
            v-model="stopLossRate"
            :min="0"
            :max="currentPrice"
            :step="0.01"
            :minFractionDigits="2"
            :maxFractionDigits="2"
            showButtons
            buttonLayout="horizontal"
            incrementButtonIcon="pi pi-plus"
            decrementButtonIcon="pi pi-minus"
            class="w-full"
            :pt="stopLossPT"
          />
        </div>
      </div>

      <!-- Pending Order -->
      <div>
        <div class="flex items-center mb-3">
          <Checkbox v-model="enablePending" inputId="pending" :binary="true" class="mr-2" />
          <label for="pending" class="text-surface-300 font-medium cursor-pointer flex items-center">
            <i class="pi pi-clock mr-2 text-primary-400"></i>
            {{ $t('trade.pendingOrder') }}
          </label>
        </div>
        <div v-if="enablePending" class="pl-8">
          <label class="text-surface-400 text-sm block mb-2">{{ $t('trade.atRate') }}</label>
          <InputNumber
            v-model="pendingRate"
            :min="0"
            :step="0.01"
            :minFractionDigits="2"
            :maxFractionDigits="2"
            showButtons
            buttonLayout="horizontal"
            incrementButtonIcon="pi pi-plus"
            decrementButtonIcon="pi pi-minus"
            class="w-full"
            :pt="pendingPT"
          />
        </div>
      </div>
    </div>

    <!-- Account Suspended Warning -->
    <Message v-if="accountSuspended" severity="error" class="mb-6" :closable="false">
      <div class="text-sm">
        <p class="font-bold mb-1">{{ $t('trade.accountSuspended') }}</p>
        <p>
          {{ $t('trade.accountSuspendedLowBalance') }}
        </p>
      </div>
    </Message>

    <!-- Confirm Order Button -->
    <Button
      @click="confirmOrder"
      :disabled="accountSuspended || isSubmitting"
      :loading="isSubmitting"
      class="w-full font-bold py-4 text-xl transition-all duration-200 shadow-lg"
      :class="[
        accountSuspended || isSubmitting
          ? 'opacity-50 cursor-not-allowed'
          : orderType === 'buy'
            ? 'bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 shadow-primary-500/50'
            : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-red-500/50',
      ]"
    >
      <i
        v-if="!isSubmitting"
        :class="['pi mr-2', orderType === 'buy' ? 'pi-arrow-up' : 'pi-arrow-down']"
      ></i>
      {{ orderType === 'buy' ? $t('trade.confirmBuyOrder') : $t('trade.confirmSellOrder') }}
    </Button>

    <!-- Trade Permission Dialog -->
    <Dialog
      v-model:visible="showPermissionDialog"
      modal
      :closable="true"
      :draggable="false"
      class="w-[90vw] max-w-md"
    >
      <template #header>
        <div class="flex items-center">
          <i class="pi pi-exclamation-triangle text-yellow-500 text-2xl mr-3"></i>
          <span class="font-bold text-lg">{{ $t('trade.tradingNotPermitted') }}</span>
        </div>
      </template>

      <div class="py-4">
        <p class="text-surface-700 dark:text-surface-300 mb-4">
          You can't open new deals. Please contact your account manager.
        </p>
      </div>

      <template #footer>
        <Button
          :label="$t('common.close')"
          @click="showPermissionDialog = false"
          class="bg-primary-600 hover:bg-primary-700 text-on-primary px-6"
        />
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
:deep(.p-inputnumber) {
  width: 100%;
}

:deep(.p-inputnumber-input) {
  background-color: transparent !important;
}

:deep(.p-checkbox .p-checkbox-box) {
  background-color: #374151;
  border-color: #4b5563;
}

:deep(.p-checkbox .p-checkbox-box.p-highlight) {
  background-color: #2563eb;
  border-color: #2563eb;
}

:deep(.p-divider) {
  border-color: #374151;
}

:deep(.p-message) {
  background-color: rgba(31, 41, 55, 0.95);
}
</style>
