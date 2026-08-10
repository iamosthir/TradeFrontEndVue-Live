<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import moment from 'moment'
import Dialog from 'primevue/dialog'
import Button from 'primevue/button'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'
import {
  refreshActiveOrders,
  refreshPendingOrders,
  refreshClosedOrders,
  refreshUserData,
} from '@/utils/initiateTradeDashboard'

const { t } = useI18n()
const toast = useToast()
const tradeDashboard = useTradeDashboardStore()
const authStore = useAuthStore()
const { enhancedActiveOrders, totalActivePL } = useActiveOrdersLive()

const activeTab = ref('open')

const tabs = computed(() => [
  { key: 'open', label: t('orders.tabOpen'), count: tradeDashboard.activeOrders.length },
  { key: 'pending', label: t('orders.tabPending'), count: tradeDashboard.pendingOrders.length },
  { key: 'closed', label: t('orders.tabClosed'), count: tradeDashboard.closedOrders.length },
])

const pendingOrders = computed(() => [...tradeDashboard.pendingOrders].sort((a, b) => b.id - a.id))
const closedOrders = computed(() => [...tradeDashboard.closedOrders].sort((a, b) => b.id - a.id))

const isRefreshing = computed(() => {
  const states = tradeDashboard.loadingStates
  if (activeTab.value === 'open') return states.activeOrders
  if (activeTab.value === 'pending') return states.pendingOrders
  return states.closedOrders
})

const refreshCurrentTab = async () => {
  try {
    if (activeTab.value === 'open') await refreshActiveOrders()
    else if (activeTab.value === 'pending') await refreshPendingOrders()
    else await refreshClosedOrders()
  } catch (e) {
    console.error('Failed to refresh orders:', e)
  }
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return moment(dateString).format('D MMM YY, HH:mm')
}

const formatPrice = (value) => {
  const num = parseFloat(value)
  if (isNaN(num)) return '-'
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// Open/close prices are stored multiplied by the volume (base_amount). Divide it
// back out so the displayed price is the ACTUAL per-unit price (like the API /
// live current price). Pending orders have buying_price 0, so this is a no-op there.
const perUnitPrice = (value, order) => {
  const base = parseFloat(order.base_amount) || 0
  const total = parseFloat(value) || 0
  return base > 0 ? total / base : total
}

const getPLClass = (pl) => {
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'text-green-400'
  if (plValue < 0) return 'text-red-400'
  return 'text-surface-400'
}

const signedPL = (pl) => {
  const plValue = parseFloat(pl) || 0
  const formatted = Math.abs(plValue).toFixed(2)
  if (plValue > 0) return `+$${formatted}`
  if (plValue < 0) return `-$${formatted}`
  return `$${formatted}`
}

// --- Close order flow (same API contract as LiveTrade/ActiveOrderHistory) ---
const showCloseDialog = ref(false)
const closingOrderId = ref(null)
const isClosingOrder = ref(false)

// Resolve from the live computed so the dialog P/L keeps ticking and the
// posted value reflects the price at confirmation time, not at dialog open.
const closingOrder = computed(
  () => enhancedActiveOrders.value.find((order) => order.id === closingOrderId.value) || null,
)

// If the order vanishes while the dialog is open (closed elsewhere / by SL-TP),
// don't leave an empty confirmation up.
watch(closingOrder, (order) => {
  if (!order && showCloseDialog.value && !isClosingOrder.value) {
    showCloseDialog.value = false
  }
})

const openCloseDialog = (order) => {
  closingOrderId.value = order.id
  showCloseDialog.value = true
}

const confirmCloseOrder = async () => {
  const order = closingOrder.value
  if (!order) {
    showCloseDialog.value = false
    return
  }
  isClosingOrder.value = true
  try {
    const resp = await window.API.post('/close-deal', {
      orderId: order.id,
      pl: order.calculatedPL,
    })
    const data = resp.data
    if (data.status === 'account_suspend') {
      // Hide the dialog first so it fades out while data refreshes behind it
      showCloseDialog.value = false
      await window.API.post('/suspend-account', {})
      await Promise.all([refreshActiveOrders(), refreshUserData()])
      await authStore.fetchUserProfile()
      toast.add({
        severity: 'warn',
        summary: t('trade.accountSuspended'),
        detail: t('trade.accountSuspendedLowBalance'),
        life: 6000,
      })
    } else if (data.status === 'ok') {
      showCloseDialog.value = false
      toast.add({
        severity: 'success',
        summary: t('orders.orderClosed'),
        detail: t('orders.orderClosedSuccess'),
        life: 4000,
      })
      await Promise.all([refreshActiveOrders(), refreshClosedOrders(), refreshUserData()])
      await authStore.fetchUserProfile()
    } else {
      // Keep the dialog open for retry, but resync in case the order was
      // already closed server-side
      toast.add({
        severity: 'error',
        summary: t('orders.closeFailed'),
        detail: t('orders.closeFailedDesc'),
        life: 4000,
      })
      refreshActiveOrders()
    }
  } catch (e) {
    console.error('Failed to close order:', e)
    toast.add({
      severity: 'error',
      summary: t('orders.closeFailed'),
      detail: t('orders.closeFailedDesc'),
      life: 4000,
    })
  } finally {
    isClosingOrder.value = false
  }
}

// --- Poll for server-side closes (SL/TP), mirroring LiveTrade/ActiveOrderHistory ---
let pollingInterval = null
const POLLING_INTERVAL = 5000

const pollActiveOrders = async () => {
  try {
    const resp = await window.API.post('/active-orders', {})
    if (resp.data.success) {
      const currentOrderIds = new Set(tradeDashboard.activeOrders.map((order) => order.id))
      const newOrders = resp.data.data
      const newOrderIds = new Set(newOrders.map((order) => order.id))
      const removedOrderIds = [...currentOrderIds].filter((id) => !newOrderIds.has(id))

      if (removedOrderIds.length > 0) {
        tradeDashboard.setActiveOrders(newOrders)
        await refreshClosedOrders()
        await refreshUserData()
        toast.add({
          severity: 'info',
          summary: t('orders.orderClosed'),
          detail: t('orders.autoClosedDetail', { count: removedOrderIds.length }),
          life: 5000,
        })
      } else if (newOrders.length !== currentOrderIds.size) {
        tradeDashboard.setActiveOrders(newOrders)
      }
    }
  } catch (error) {
    console.error('Error polling active orders:', error)
  }
}

onMounted(() => {
  pollingInterval = setInterval(pollActiveOrders, POLLING_INTERVAL)
})

onUnmounted(() => {
  if (pollingInterval) {
    clearInterval(pollingInterval)
    pollingInterval = null
  }
})
</script>

<template>
  <div class="min-h-screen bg-surface-900 text-white">
    <div class="max-w-2xl mx-auto px-4 pt-5 pb-8">
      <!-- Header -->
      <div class="flex items-center justify-between mb-4">
        <h1 class="text-xl font-bold">{{ t('orders.title') }}</h1>
        <button
          type="button"
          class="w-9 h-9 flex items-center justify-center rounded-full text-surface-400 hover:text-white hover:bg-surface-800 transition-colors"
          :aria-label="t('common.refresh')"
          :disabled="isRefreshing"
          @click="refreshCurrentTab"
        >
          <i class="pi pi-refresh" :class="{ 'animate-spin': isRefreshing }"></i>
        </button>
      </div>

      <!-- Tabs (Binance-style underline) -->
      <div
        class="sticky top-0 z-10 -mx-4 px-4 bg-surface-900/95 backdrop-blur-md border-b border-surface-800"
      >
        <div class="flex gap-6" role="tablist">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.key"
            class="relative pb-3 pt-1 text-sm font-medium transition-colors"
            :class="
              activeTab === tab.key ? 'text-white' : 'text-surface-400 hover:text-surface-200'
            "
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
            <span
              v-if="tab.count"
              class="ms-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              :class="
                activeTab === tab.key
                  ? 'bg-primary-500/20 text-primary-400'
                  : 'bg-surface-800 text-surface-400'
              "
            >
              {{ tab.count }}
            </span>
            <span
              v-if="activeTab === tab.key"
              class="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-primary-500"
            ></span>
          </button>
        </div>
      </div>

      <!-- Skeleton while dashboard data loads -->
      <div v-if="!tradeDashboard.isInitialized" class="space-y-3 mt-4">
        <div v-for="n in 4" :key="n" class="bg-surface-800 rounded-xl p-4 animate-pulse space-y-3">
          <div class="flex justify-between">
            <div class="h-4 w-28 bg-surface-700 rounded"></div>
            <div class="h-4 w-16 bg-surface-700 rounded"></div>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div class="h-8 bg-surface-700/60 rounded"></div>
            <div class="h-8 bg-surface-700/60 rounded"></div>
            <div class="h-8 bg-surface-700/60 rounded"></div>
          </div>
        </div>
      </div>

      <template v-else>
        <!-- OPEN ORDERS -->
        <div v-if="activeTab === 'open'" class="mt-4 space-y-3">
          <!-- Total P/L summary -->
          <div
            v-if="enhancedActiveOrders.length"
            class="flex items-center justify-between bg-surface-800 rounded-xl px-4 py-3"
          >
            <span class="text-xs text-surface-400">{{ t('trade.totalActivePL') }}</span>
            <span dir="ltr" class="font-bold" :class="getPLClass(totalActivePL)">
              {{ signedPL(totalActivePL) }}
            </span>
          </div>

          <div v-if="enhancedActiveOrders.length === 0" class="text-center py-16 text-surface-500">
            <i class="pi pi-inbox text-4xl mb-3 block text-surface-600"></i>
            {{ t('orders.noActiveOrders') }}
          </div>

          <div
            v-for="order in enhancedActiveOrders"
            :key="order.id"
            class="bg-surface-800 rounded-xl p-4"
          >
            <div class="flex items-start justify-between mb-3">
              <div>
                <div class="flex items-center gap-2">
                  <span
                    class="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                    :class="
                      order.type === 'buy'
                        ? 'bg-green-500/15 text-green-400'
                        : 'bg-red-500/15 text-red-400'
                    "
                  >
                    {{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}
                  </span>
                  <span class="font-semibold text-sm">
                    {{ order.base_c }}{{ order.quote_c ? '/' + order.quote_c : '' }}
                  </span>
                </div>
                <div class="text-[11px] text-surface-500 mt-1">
                  {{ parseFloat(order.base_amount) }} {{ t('trade.lots') }} · #{{ order.id }}
                </div>
              </div>
              <div class="text-end">
                <div dir="ltr" class="font-bold" :class="getPLClass(order.calculatedPL)">
                  {{ signedPL(order.calculatedPL) }}
                </div>
                <div class="text-[10px] text-surface-500 mt-0.5">{{ t('trade.profitLoss') }}</div>
              </div>
            </div>

            <div class="grid grid-cols-3 gap-2 text-xs mb-3">
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.openPrice') }}</div>
                <div class="text-surface-200 font-medium">
                  ${{ formatPrice(perUnitPrice(order.buying_price, order)) }}
                </div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.currentPrice') }}</div>
                <div
                  :class="
                    order.currentPrice > 0 ? 'text-primary-400 font-medium' : 'text-surface-500'
                  "
                >
                  {{ order.currentPrice > 0 ? '$' + formatPrice(order.currentPrice) : '-' }}
                </div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.tpSl') }}</div>
                <div class="text-surface-200 font-medium">
                  {{ order.profit_rate || '-' }} / {{ order.loss_rate || '-' }}
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between pt-3 border-t border-surface-700/60">
              <span class="text-[11px] text-surface-500">
                {{ formatDate(order.start_trade_at) }}
              </span>
              <button
                type="button"
                class="text-xs font-medium px-4 py-1.5 rounded-lg bg-surface-700 hover:bg-surface-600 text-surface-200 transition-colors"
                @click="openCloseDialog(order)"
              >
                {{ t('common.close') }}
              </button>
            </div>
          </div>
        </div>

        <!-- PENDING ORDERS -->
        <div v-else-if="activeTab === 'pending'" class="mt-4 space-y-3">
          <div v-if="pendingOrders.length === 0" class="text-center py-16 text-surface-500">
            <i class="pi pi-clock text-4xl mb-3 block text-surface-600"></i>
            {{ t('orders.noPendingOrders') }}
          </div>

          <div v-for="order in pendingOrders" :key="order.id" class="bg-surface-800 rounded-xl p-4">
            <div class="flex items-start justify-between mb-3">
              <div>
                <div class="flex items-center gap-2">
                  <span
                    class="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                    :class="
                      order.type === 'buy'
                        ? 'bg-green-500/15 text-green-400'
                        : 'bg-red-500/15 text-red-400'
                    "
                  >
                    {{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}
                  </span>
                  <span class="font-semibold text-sm">
                    {{ order.base_c }}{{ order.quote_c ? '/' + order.quote_c : '' }}
                  </span>
                </div>
                <div class="text-[11px] text-surface-500 mt-1">
                  {{ parseFloat(order.amount).toFixed(5) }} {{ t('trade.lots') }} · #{{ order.id }}
                </div>
              </div>
              <span
                class="text-[10px] font-semibold px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-400 uppercase"
              >
                {{ t('common.pending') }}
              </span>
            </div>

            <div class="grid grid-cols-3 gap-2 text-xs mb-3">
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.openPrice') }}</div>
                <div class="text-surface-200 font-medium">
                  ${{ formatPrice(perUnitPrice(order.buying_price, order)) }}
                </div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.tp') }}</div>
                <div class="text-surface-200 font-medium">{{ order.tp || '-' }}</div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.sl') }}</div>
                <div class="text-surface-200 font-medium">{{ order.sl || '-' }}</div>
              </div>
            </div>

            <div class="pt-3 border-t border-surface-700/60">
              <span class="text-[11px] text-surface-500">
                {{ formatDate(order.start_trade_at) }}
              </span>
            </div>
          </div>
        </div>

        <!-- CLOSED ORDERS -->
        <div v-else class="mt-4 space-y-3">
          <div v-if="closedOrders.length === 0" class="text-center py-16 text-surface-500">
            <i class="pi pi-check-circle text-4xl mb-3 block text-surface-600"></i>
            {{ t('orders.noClosedOrders') }}
          </div>

          <div v-for="order in closedOrders" :key="order.id" class="bg-surface-800 rounded-xl p-4">
            <div class="flex items-start justify-between mb-3">
              <div>
                <div class="flex items-center gap-2">
                  <span
                    class="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                    :class="
                      order.type === 'buy'
                        ? 'bg-green-500/15 text-green-400'
                        : 'bg-red-500/15 text-red-400'
                    "
                  >
                    {{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}
                  </span>
                  <span class="font-semibold text-sm">
                    {{ order.base_c }}{{ order.quote_c ? '/' + order.quote_c : '' }}
                  </span>
                </div>
                <div class="text-[11px] text-surface-500 mt-1">
                  {{ parseFloat(order.amount).toFixed(5) }} {{ t('trade.lots') }} · #{{ order.id }}
                </div>
              </div>
              <div class="text-end">
                <div dir="ltr" class="font-bold" :class="getPLClass(order.p_l)">
                  {{ signedPL(order.p_l) }}
                </div>
                <div class="text-[10px] text-surface-500 mt-0.5">{{ t('trade.profitLoss') }}</div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 text-xs">
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.openPrice') }}</div>
                <div class="text-surface-200 font-medium">
                  ${{ formatPrice(perUnitPrice(order.buying_price, order)) }}
                </div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.closePrice') }}</div>
                <div class="text-surface-200 font-medium">
                  ${{ formatPrice(perUnitPrice(order.closed_amount, order)) }}
                </div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.openDate') }}</div>
                <div class="text-surface-400">{{ formatDate(order.start_trade_at) }}</div>
              </div>
              <div>
                <div class="text-[10px] text-surface-500 mb-0.5">{{ t('trade.tpSl') }}</div>
                <div class="text-surface-400">{{ order.tp || '-' }} / {{ order.sl || '-' }}</div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- Close order confirmation -->
    <Dialog
      v-model:visible="showCloseDialog"
      :header="t('orders.closeOrder')"
      :modal="true"
      :draggable="false"
      class="w-[90vw] max-w-sm"
    >
      <p class="text-surface-300 text-sm mb-2">{{ t('orders.closeOrderConfirm') }}</p>
      <div
        v-if="closingOrder"
        class="flex items-center justify-between bg-surface-900 rounded-lg px-3 py-2 text-sm"
      >
        <span class="font-medium">
          {{ closingOrder.base_c }}{{ closingOrder.quote_c ? '/' + closingOrder.quote_c : '' }}
          <span class="text-surface-500 text-xs">#{{ closingOrder.id }}</span>
        </span>
        <span dir="ltr" class="font-bold" :class="getPLClass(closingOrder.calculatedPL)">
          {{ signedPL(closingOrder.calculatedPL) }}
        </span>
      </div>
      <template #footer>
        <Button
          :label="t('common.cancel')"
          text
          severity="secondary"
          :disabled="isClosingOrder"
          @click="showCloseDialog = false"
        />
        <Button
          :label="t('common.close')"
          severity="danger"
          :loading="isClosingOrder"
          @click="confirmCloseOrder"
        />
      </template>
    </Dialog>
  </div>
</template>
