<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useToast } from 'primevue/usetoast'
import moment from 'moment'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useAuthStore } from '@/stores/auth'
import { useActiveOrdersLive } from '@/composables/useActiveOrdersLive'
import {
  refreshActiveOrders,
  refreshPendingOrders,
  refreshClosedOrders,
  refreshUserData,
} from '@/utils/initiateTradeDashboard'
import { formatPrice } from '@/utils/priceFormat'
import DsSheet from '@/components/v2/DsSheet.vue'
import DsSeg from '@/components/v2/DsSeg.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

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

// Open/close prices are stored multiplied by the volume (base_amount). Divide it
// back out so the displayed price is the ACTUAL per-unit price (like the API /
// live current price). Pending orders have buying_price 0, so this is a no-op there.
const perUnitPrice = (value, order) => {
  const base = parseFloat(order.base_amount) || 0
  const total = parseFloat(value) || 0
  return base > 0 ? total / base : total
}

// Design v2: same rule, design-system up/down colours
const getPLClass = (pl) => {
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'ds-up'
  if (plValue < 0) return 'ds-down'
  return 'ds-t-3'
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

      // Always apply the fresh rows — an admin price/lot edit keeps the id set
      // identical, and keying off ids alone discarded those edits.
      tradeDashboard.setActiveOrders(newOrders)

      if (removedOrderIds.length > 0) {
        await refreshClosedOrders()
        await refreshUserData()
        toast.add({
          severity: 'info',
          summary: t('orders.orderClosed'),
          detail: t('orders.autoClosedDetail', { count: removedOrderIds.length }),
          life: 5000,
        })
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

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The requests, polling and close flow above
// are unchanged.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

const tabOptions = computed(() =>
  tabs.value.map((tab) => ({ value: tab.key, label: tab.label, count: tab.count || 0 })),
)
const TAB_ORDER = ['open', 'pending', 'closed']
const tabTransition = ref('ds-slide-next')
watch(activeTab, (next, prev) => {
  tabTransition.value =
    TAB_ORDER.indexOf(next) >= TAB_ORDER.indexOf(prev) ? 'ds-slide-next' : 'ds-slide-prev'
})

// Order symbol icons from the symbol list (letters when there is none)
const failedIcons = ref({})
const iconFor = (order) => {
  const symbols = tradeDashboard.symbolList?.symbols || []
  const match = symbols.find(
    (s) => s.base_curr === order.base_c && (s.quote_curr || '') === (order.quote_c || ''),
  )
  return failedIcons.value[order.id] ? '' : match?.pair_icon || ''
}
const pairName = (order) => `${order.base_c}${order.quote_c ? '/' + order.quote_c : ''}`

// Website KPIs (read from the store, like Live Trade's account statistics)
const closedPL = computed(() => parseFloat(tradeDashboard.userData.closed_pl) || 0)
const usedMargin = computed(() => parseFloat(tradeDashboard.userData.used_margin) || 0)
const freeMargin = computed(() => parseFloat(tradeDashboard.userData.free_margin) || 0)
const money = (value) =>
  '$' +
  (parseFloat(value) || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
const signedMoney = (value) => {
  const num = parseFloat(value) || 0
  const f = money(Math.abs(num))
  if (num > 0) return `+${f}`
  if (num < 0) return `-${f}`
  return f
}

// Swipe an open position to reveal Close; a long swipe asks to close it.
// It only opens the same confirmation as the Close button.
const REVEAL = 96
const swipe = ref({ openId: null, dragId: null, x: 0 })
const swipeX = (id) =>
  swipe.value.dragId === id ? swipe.value.x : swipe.value.openId === id ? -REVEAL : 0
const askClose = (order) => {
  swipe.value.openId = null
  openCloseDialog(order)
}
const onSwipeStart = (event, order) => {
  if (event.button !== undefined && event.button !== 0) return
  if (event.target.closest('button, a')) return
  const dir = document.documentElement.dir === 'rtl' ? -1 : 1
  const startX = event.clientX
  const startY = event.clientY
  const base = swipe.value.openId === order.id ? -REVEAL : 0
  const el = event.currentTarget
  const width = el.offsetWidth
  let axis = null
  const move = (ev) => {
    const dx = (ev.clientX - startX) * dir
    const dy = ev.clientY - startY
    if (!axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
      if (axis === 'x') {
        el.setPointerCapture?.(ev.pointerId)
        swipe.value.dragId = order.id
        if (swipe.value.openId !== order.id) swipe.value.openId = null
      }
    }
    if (axis !== 'x') return
    let x = base + dx
    if (x > 0) x *= 0.2
    swipe.value.x = Math.max(-width, x)
  }
  const up = () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    el.removeEventListener('pointercancel', up)
    if (axis !== 'x') return
    const x = swipe.value.x
    swipe.value.dragId = null
    if (x < -width * 0.55) askClose(order)
    else if (x < -REVEAL / 2) swipe.value.openId = order.id
    else swipe.value.openId = null
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
  el.addEventListener('pointercancel', up)
}
const swipeOffset = (id) => `${swipeX(id) * (document.documentElement.dir === 'rtl' ? -1 : 1)}px`
</script>

<template>
  <div :class="isDesktop ? 'ds-page' : 'od'">
    <!-- App top bar: refresh -->
    <Teleport v-if="!isDesktop" defer to="#ds-topbar-actions">
      <button
        type="button"
        class="ds-icon-btn"
        :aria-label="t('common.refresh')"
        :disabled="isRefreshing"
        @click="refreshCurrentTab"
      >
        <i class="ph ph-arrow-clockwise" :class="{ 'od-spin': isRefreshing }"></i>
      </button>
    </Teleport>

    <!-- Header -->
    <header :class="isDesktop ? 'ds-page-head' : 'od-head ds-pad'">
      <h1 :class="isDesktop ? 'ds-h1' : 'od-title'">{{ t('orders.title') }}</h1>
      <div v-if="isDesktop" class="ds-page-actions">
        <button
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-sm"
          :disabled="isRefreshing"
          @click="refreshCurrentTab"
        >
          <i class="ph ph-arrow-clockwise" :class="{ 'od-spin': isRefreshing }"></i>
          <span class="ds-btn-label">{{ t('common.refresh') }}</span>
        </button>
        <RouterLink :to="{ name: 'live.trade' }" class="ds-btn ds-btn-primary ds-btn-sm">
          <i class="ph ph-chart-line-up"></i>
          <span class="ds-btn-label">{{ t('common.liveTrade') }}</span>
        </RouterLink>
      </div>
    </header>

    <!-- Website: account figures -->
    <div v-if="isDesktop" class="od-kpis">
      <div class="ds-card od-kpi">
        <span>{{ t('trade.activePL') }}</span>
        <b class="ds-ltr" :class="getPLClass(totalActivePL)">{{ signedMoney(totalActivePL) }}</b>
      </div>
      <div class="ds-card od-kpi">
        <span>{{ t('trade.closedPL') }}</span>
        <b class="ds-ltr" :class="getPLClass(closedPL)">{{ signedMoney(closedPL) }}</b>
      </div>
      <div class="ds-card od-kpi">
        <span>{{ t('trade.usedMargin') }}</span>
        <b class="ds-ltr">{{ money(usedMargin) }}</b>
      </div>
      <div class="ds-card od-kpi">
        <span>{{ t('trade.freeMargin') }}</span>
        <b class="ds-ltr">{{ money(freeMargin) }}</b>
      </div>
    </div>

    <component :is="isDesktop ? 'section' : 'div'" :class="isDesktop ? 'ds-card od-card' : ''">
      <!-- Tabs -->
      <div :class="isDesktop ? 'od-tabs' : 'ds-pad od-tabs'">
        <DsSeg v-model="activeTab" :options="tabOptions" :label="t('orders.title')" />
      </div>

      <!-- Skeleton while dashboard data loads -->
      <div
        v-if="!tradeDashboard.isInitialized"
        class="ds-pad ds-stack-12 od-list"
        aria-hidden="true"
      >
        <div v-for="n in 3" :key="n" class="ds-card od-pos">
          <div class="od-pos-top">
            <span class="ds-skel ds-round" style="width: 28px; height: 28px"></span>
            <span class="ds-skel" style="width: 120px; height: 13px"></span>
            <span class="ds-spacer"></span>
            <span class="ds-skel" style="width: 70px; height: 16px"></span>
          </div>
          <div class="ds-grid-3" style="margin-top: 16px">
            <span class="ds-skel" style="height: 30px"></span>
            <span class="ds-skel" style="height: 30px"></span>
            <span class="ds-skel" style="height: 30px"></span>
          </div>
        </div>
      </div>

      <!-- ===== Website: tables ===== -->
      <div v-else-if="isDesktop" class="ds-swap-area">
        <Transition :name="tabTransition">
          <div :key="activeTab" class="ds-table-scroll od-table">
            <!-- OPEN ORDERS -->
            <table v-if="activeTab === 'open'" class="ds-table">
              <thead>
                <tr>
                  <th>{{ t('trade.symbol') }}</th>
                  <th>{{ t('trade.type') }}</th>
                  <th class="ds-num">{{ t('trade.lots') }}</th>
                  <th class="ds-num">{{ t('trade.openPrice') }}</th>
                  <th class="ds-num">{{ t('trade.currentPrice') }}</th>
                  <th class="ds-num">{{ t('trade.tpSl') }}</th>
                  <th>{{ t('trade.openDate') }}</th>
                  <th class="ds-num">{{ t('trade.profitLoss') }}</th>
                  <th class="ds-act ds-sticky-end">
                    <span class="sr-only">{{ t('common.action') }}</span>
                  </th>
                </tr>
              </thead>
              <TransitionGroup tag="tbody" name="ds-row">
                <tr v-for="order in enhancedActiveOrders" :key="order.id">
                  <td>
                    <span class="ds-sym-cell">
                      <span class="ds-sym ds-sm">
                        <img
                          v-if="iconFor(order)"
                          :src="iconFor(order)"
                          alt=""
                          @error="failedIcons[order.id] = true"
                        />
                        <span v-else class="ds-mono-mark">{{
                          (order.base_c || '?').slice(0, 3)
                        }}</span>
                      </span>
                      <span>
                        <b class="ds-ltr">{{ pairName(order) }}</b>
                        <small class="ds-ltr">#{{ order.id }}</small>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span
                      class="ds-side-tag"
                      :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                      >{{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
                    >
                  </td>
                  <td class="ds-num ds-ltr">{{ parseFloat(order.base_amount) }}</td>
                  <td class="ds-num ds-ltr">
                    ${{ formatPrice(perUnitPrice(order.buying_price, order)) }}
                  </td>
                  <td class="ds-num ds-ltr" :class="{ 'ds-t-3': !(order.currentPrice > 0) }">
                    {{ order.currentPrice > 0 ? '$' + formatPrice(order.currentPrice) : '-' }}
                  </td>
                  <td class="ds-num ds-ltr ds-t-2">
                    {{ order.profit_rate || '-' }} / {{ order.loss_rate || '-' }}
                  </td>
                  <td class="ds-t-2">{{ formatDate(order.start_trade_at) }}</td>
                  <td class="ds-num ds-ltr od-pl" :class="getPLClass(order.calculatedPL)">
                    {{ signedPL(order.calculatedPL) }}
                  </td>
                  <td class="ds-act ds-sticky-end">
                    <button
                      type="button"
                      class="ds-btn ds-btn-secondary ds-btn-sm"
                      @click="openCloseDialog(order)"
                    >
                      {{ t('common.close') }}
                    </button>
                  </td>
                </tr>
              </TransitionGroup>
            </table>

            <!-- PENDING ORDERS -->
            <table v-else-if="activeTab === 'pending'" class="ds-table">
              <thead>
                <tr>
                  <th>{{ t('trade.symbol') }}</th>
                  <th>{{ t('trade.type') }}</th>
                  <th class="ds-num">{{ t('trade.lots') }}</th>
                  <th class="ds-num">{{ t('trade.openPrice') }}</th>
                  <th class="ds-num">{{ t('trade.tp') }}</th>
                  <th class="ds-num">{{ t('trade.sl') }}</th>
                  <th>{{ t('trade.openDate') }}</th>
                  <th class="ds-act">{{ t('common.status') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="order in pendingOrders" :key="order.id">
                  <td>
                    <span class="ds-sym-cell">
                      <span class="ds-sym ds-sm">
                        <img
                          v-if="iconFor(order)"
                          :src="iconFor(order)"
                          alt=""
                          @error="failedIcons[order.id] = true"
                        />
                        <span v-else class="ds-mono-mark">{{
                          (order.base_c || '?').slice(0, 3)
                        }}</span>
                      </span>
                      <span>
                        <b class="ds-ltr">{{ pairName(order) }}</b>
                        <small class="ds-ltr">#{{ order.id }}</small>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span
                      class="ds-side-tag"
                      :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                      >{{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
                    >
                  </td>
                  <td class="ds-num ds-ltr">{{ parseFloat(order.amount).toFixed(5) }}</td>
                  <td class="ds-num ds-ltr">
                    ${{ formatPrice(perUnitPrice(order.buying_price, order)) }}
                  </td>
                  <td class="ds-num ds-ltr ds-t-2">{{ order.tp || '-' }}</td>
                  <td class="ds-num ds-ltr ds-t-2">{{ order.sl || '-' }}</td>
                  <td class="ds-t-2">{{ formatDate(order.start_trade_at) }}</td>
                  <td class="ds-act">
                    <span class="ds-pill ds-pill-warn ds-pill-sm"
                      ><i class="ph ph-clock"></i>{{ t('common.pending') }}</span
                    >
                  </td>
                </tr>
              </tbody>
            </table>

            <!-- CLOSED ORDERS -->
            <table v-else class="ds-table">
              <thead>
                <tr>
                  <th>{{ t('trade.symbol') }}</th>
                  <th>{{ t('trade.type') }}</th>
                  <th class="ds-num">{{ t('trade.lots') }}</th>
                  <th class="ds-num">{{ t('trade.openPrice') }}</th>
                  <th class="ds-num">{{ t('trade.closePrice') }}</th>
                  <th class="ds-num">{{ t('trade.tpSl') }}</th>
                  <th>{{ t('trade.openDate') }}</th>
                  <th class="ds-num">{{ t('trade.profitLoss') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="order in closedOrders" :key="order.id">
                  <td>
                    <span class="ds-sym-cell">
                      <span class="ds-sym ds-sm">
                        <img
                          v-if="iconFor(order)"
                          :src="iconFor(order)"
                          alt=""
                          @error="failedIcons[order.id] = true"
                        />
                        <span v-else class="ds-mono-mark">{{
                          (order.base_c || '?').slice(0, 3)
                        }}</span>
                      </span>
                      <span>
                        <b class="ds-ltr">{{ pairName(order) }}</b>
                        <small class="ds-ltr">#{{ order.id }}</small>
                      </span>
                    </span>
                  </td>
                  <td>
                    <span
                      class="ds-side-tag"
                      :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                      >{{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
                    >
                  </td>
                  <td class="ds-num ds-ltr">{{ parseFloat(order.amount).toFixed(5) }}</td>
                  <td class="ds-num ds-ltr">
                    ${{ formatPrice(perUnitPrice(order.buying_price, order)) }}
                  </td>
                  <td class="ds-num ds-ltr">
                    ${{ formatPrice(perUnitPrice(order.closed_amount, order)) }}
                  </td>
                  <td class="ds-num ds-ltr ds-t-2">
                    {{ order.tp || '-' }} / {{ order.sl || '-' }}
                  </td>
                  <td class="ds-t-2">{{ formatDate(order.start_trade_at) }}</td>
                  <td class="ds-num ds-ltr od-pl" :class="getPLClass(order.p_l)">
                    {{ signedPL(order.p_l) }}
                  </td>
                </tr>
              </tbody>
            </table>

            <div v-if="activeTab === 'open' && enhancedActiveOrders.length === 0" class="ds-empty">
              <div class="ds-empty-icon"><i class="ph ph-tray"></i></div>
              <div class="ds-empty-title">{{ t('orders.noActiveOrders') }}</div>
            </div>
            <div v-else-if="activeTab === 'pending' && pendingOrders.length === 0" class="ds-empty">
              <div class="ds-empty-icon"><i class="ph ph-clock"></i></div>
              <div class="ds-empty-title">{{ t('orders.noPendingOrders') }}</div>
            </div>
            <div v-else-if="activeTab === 'closed' && closedOrders.length === 0" class="ds-empty">
              <div class="ds-empty-icon"><i class="ph ph-check-circle"></i></div>
              <div class="ds-empty-title">{{ t('orders.noClosedOrders') }}</div>
            </div>
          </div>
        </Transition>
      </div>

      <!-- ===== App: cards ===== -->
      <div v-else class="ds-swap-area od-list">
        <Transition :name="tabTransition">
          <div :key="activeTab" class="ds-pad">
            <!-- OPEN ORDERS -->
            <template v-if="activeTab === 'open'">
              <!-- Total P/L summary -->
              <div v-if="enhancedActiveOrders.length" class="ds-card od-summary">
                <span class="ds-t-2">{{ t('trade.totalActivePL') }}</span>
                <span class="od-summary-v ds-ltr" :class="getPLClass(totalActivePL)">{{
                  signedPL(totalActivePL)
                }}</span>
              </div>

              <TransitionGroup name="ds-list" tag="div" class="ds-stack-12 od-list-wrap">
                <div
                  v-for="order in enhancedActiveOrders"
                  :key="order.id"
                  class="ds-swipe"
                  :class="{
                    'is-dragging': swipe.dragId === order.id,
                    'is-open': swipeX(order.id) !== 0,
                  }"
                >
                  <button
                    type="button"
                    class="ds-swipe-action"
                    tabindex="-1"
                    @click="askClose(order)"
                  >
                    <span><i class="ph ph-x-circle"></i>{{ t('common.close') }}</span>
                  </button>
                  <div
                    class="ds-swipe-content ds-card od-pos"
                    :style="{ '--sx': swipeOffset(order.id) }"
                    @pointerdown="onSwipeStart($event, order)"
                  >
                    <div class="od-pos-top">
                      <span class="ds-sym ds-sm">
                        <img
                          v-if="iconFor(order)"
                          :src="iconFor(order)"
                          alt=""
                          @error="failedIcons[order.id] = true"
                        />
                        <span v-else class="ds-mono-mark">{{
                          (order.base_c || '?').slice(0, 3)
                        }}</span>
                      </span>
                      <div class="od-pos-id">
                        <div class="od-pos-name">
                          <span
                            class="ds-side-tag"
                            :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                            >{{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
                          >
                          <span class="ds-ltr">{{ pairName(order) }}</span>
                        </div>
                        <div class="od-pos-meta">
                          <span class="ds-ltr">{{ parseFloat(order.base_amount) }}</span>
                          {{ t('trade.lots') }} ·
                          <span class="ds-ltr">#{{ order.id }}</span>
                        </div>
                      </div>
                      <div class="od-pos-pl">
                        <div class="od-pos-pl-v ds-ltr" :class="getPLClass(order.calculatedPL)">
                          {{ signedPL(order.calculatedPL) }}
                        </div>
                        <div class="od-pos-pl-k">{{ t('trade.profitLoss') }}</div>
                      </div>
                    </div>

                    <div class="od-grid">
                      <div>
                        <span>{{ t('trade.openPrice') }}</span>
                        <b class="ds-ltr"
                          >${{ formatPrice(perUnitPrice(order.buying_price, order)) }}</b
                        >
                      </div>
                      <div>
                        <span>{{ t('trade.currentPrice') }}</span>
                        <b class="ds-ltr" :class="{ 'ds-t-3': !(order.currentPrice > 0) }">{{
                          order.currentPrice > 0 ? '$' + formatPrice(order.currentPrice) : '-'
                        }}</b>
                      </div>
                      <div>
                        <span>{{ t('trade.tpSl') }}</span>
                        <b class="ds-ltr"
                          >{{ order.profit_rate || '-' }} / {{ order.loss_rate || '-' }}</b
                        >
                      </div>
                    </div>

                    <div class="od-pos-foot">
                      <span>{{ formatDate(order.start_trade_at) }}</span>
                      <button
                        type="button"
                        class="ds-btn ds-btn-secondary ds-btn-sm"
                        @click="openCloseDialog(order)"
                      >
                        {{ t('common.close') }}
                      </button>
                    </div>
                  </div>
                </div>
              </TransitionGroup>

              <div v-if="enhancedActiveOrders.length === 0" class="ds-empty">
                <div class="ds-empty-icon"><i class="ph ph-tray"></i></div>
                <div class="ds-empty-title">{{ t('orders.noActiveOrders') }}</div>
                <RouterLink :to="{ name: 'live.trade' }" class="ds-btn ds-btn-primary">
                  <i class="ph ph-chart-line-up"></i>{{ t('common.liveTrade') }}
                </RouterLink>
              </div>
            </template>

            <!-- PENDING ORDERS -->
            <template v-else-if="activeTab === 'pending'">
              <div class="ds-stack-12">
                <div v-for="order in pendingOrders" :key="order.id" class="ds-card od-pos">
                  <div class="od-pos-top">
                    <span class="ds-sym ds-sm">
                      <img
                        v-if="iconFor(order)"
                        :src="iconFor(order)"
                        alt=""
                        @error="failedIcons[order.id] = true"
                      />
                      <span v-else class="ds-mono-mark">{{
                        (order.base_c || '?').slice(0, 3)
                      }}</span>
                    </span>
                    <div class="od-pos-id">
                      <div class="od-pos-name">
                        <span
                          class="ds-side-tag"
                          :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                          >{{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
                        >
                        <span class="ds-ltr">{{ pairName(order) }}</span>
                      </div>
                      <div class="od-pos-meta">
                        <span class="ds-ltr">{{ parseFloat(order.amount).toFixed(5) }}</span>
                        {{ t('trade.lots') }} · <span class="ds-ltr">#{{ order.id }}</span>
                      </div>
                    </div>
                    <span class="ds-pill ds-pill-warn ds-pill-sm"
                      ><i class="ph ph-clock"></i>{{ t('common.pending') }}</span
                    >
                  </div>

                  <div class="od-grid">
                    <div>
                      <span>{{ t('trade.openPrice') }}</span>
                      <b class="ds-ltr"
                        >${{ formatPrice(perUnitPrice(order.buying_price, order)) }}</b
                      >
                    </div>
                    <div>
                      <span>{{ t('trade.tp') }}</span>
                      <b class="ds-ltr">{{ order.tp || '-' }}</b>
                    </div>
                    <div>
                      <span>{{ t('trade.sl') }}</span>
                      <b class="ds-ltr">{{ order.sl || '-' }}</b>
                    </div>
                  </div>

                  <div class="od-pos-foot">
                    <span>{{ formatDate(order.start_trade_at) }}</span>
                  </div>
                </div>
              </div>

              <div v-if="pendingOrders.length === 0" class="ds-empty">
                <div class="ds-empty-icon"><i class="ph ph-clock"></i></div>
                <div class="ds-empty-title">{{ t('orders.noPendingOrders') }}</div>
              </div>
            </template>

            <!-- CLOSED ORDERS -->
            <template v-else>
              <div class="ds-stack-12">
                <div v-for="order in closedOrders" :key="order.id" class="ds-card od-pos">
                  <div class="od-pos-top">
                    <span class="ds-sym ds-sm">
                      <img
                        v-if="iconFor(order)"
                        :src="iconFor(order)"
                        alt=""
                        @error="failedIcons[order.id] = true"
                      />
                      <span v-else class="ds-mono-mark">{{
                        (order.base_c || '?').slice(0, 3)
                      }}</span>
                    </span>
                    <div class="od-pos-id">
                      <div class="od-pos-name">
                        <span
                          class="ds-side-tag"
                          :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                          >{{ order.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
                        >
                        <span class="ds-ltr">{{ pairName(order) }}</span>
                      </div>
                      <div class="od-pos-meta">
                        <span class="ds-ltr">{{ parseFloat(order.amount).toFixed(5) }}</span>
                        {{ t('trade.lots') }} · <span class="ds-ltr">#{{ order.id }}</span>
                      </div>
                    </div>
                    <div class="od-pos-pl">
                      <div class="od-pos-pl-v ds-ltr" :class="getPLClass(order.p_l)">
                        {{ signedPL(order.p_l) }}
                      </div>
                      <div class="od-pos-pl-k">{{ t('trade.profitLoss') }}</div>
                    </div>
                  </div>

                  <div class="od-grid od-grid-2">
                    <div>
                      <span>{{ t('trade.openPrice') }}</span>
                      <b class="ds-ltr"
                        >${{ formatPrice(perUnitPrice(order.buying_price, order)) }}</b
                      >
                    </div>
                    <div>
                      <span>{{ t('trade.closePrice') }}</span>
                      <b class="ds-ltr"
                        >${{ formatPrice(perUnitPrice(order.closed_amount, order)) }}</b
                      >
                    </div>
                    <div>
                      <span>{{ t('trade.openDate') }}</span>
                      <b class="od-soft">{{ formatDate(order.start_trade_at) }}</b>
                    </div>
                    <div>
                      <span>{{ t('trade.tpSl') }}</span>
                      <b class="ds-ltr od-soft">{{ order.tp || '-' }} / {{ order.sl || '-' }}</b>
                    </div>
                  </div>
                </div>
              </div>

              <div v-if="closedOrders.length === 0" class="ds-empty">
                <div class="ds-empty-icon"><i class="ph ph-check-circle"></i></div>
                <div class="ds-empty-title">{{ t('orders.noClosedOrders') }}</div>
              </div>
            </template>
          </div>
        </Transition>
      </div>
    </component>

    <!-- Close order confirmation -->
    <DsSheet v-model:open="showCloseDialog" :title="t('orders.closeOrder')">
      <div class="od-close">
        <p class="ds-t-2">{{ t('orders.closeOrderConfirm') }}</p>
        <div v-if="closingOrder" class="ds-card od-close-card">
          <span class="ds-sym ds-sm">
            <img v-if="iconFor(closingOrder)" :src="iconFor(closingOrder)" alt="" />
            <span v-else class="ds-mono-mark">{{ (closingOrder.base_c || '?').slice(0, 3) }}</span>
          </span>
          <div class="od-close-id">
            <div class="od-pos-name">
              <span class="ds-ltr">{{ pairName(closingOrder) }}</span>
              <span
                class="ds-side-tag"
                :class="closingOrder.type === 'buy' ? 'ds-buy' : 'ds-sell'"
                >{{ closingOrder.type === 'buy' ? t('trade.buy') : t('trade.sell') }}</span
              >
            </div>
            <div class="od-pos-meta ds-ltr">#{{ closingOrder.id }}</div>
          </div>
          <div class="od-close-pl ds-ltr" :class="getPLClass(closingOrder.calculatedPL)">
            {{ signedPL(closingOrder.calculatedPL) }}
          </div>
        </div>
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button
            type="button"
            class="ds-btn ds-btn-secondary ds-btn-lg"
            :disabled="isClosingOrder"
            @click="showCloseDialog = false"
          >
            {{ t('common.cancel') }}
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-danger ds-btn-lg"
            :class="{ 'is-loading': isClosingOrder }"
            :disabled="isClosingOrder"
            @click="confirmCloseOrder"
          >
            <span class="ds-btn-label">{{ t('common.close') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.od {
  padding-bottom: 16px;
}
@media (min-width: 768px) {
  .od {
    max-width: 720px;
    margin: 0 auto;
  }
}
.od-head {
  padding-top: 4px;
}
.od-title {
  font-size: 32px;
  line-height: 1.1;
  font-weight: 650;
  letter-spacing: -0.028em;
}
.od-tabs {
  margin-top: 14px;
}
.od-list {
  margin-top: 16px;
}
.od-list-wrap {
  position: relative;
}
.od-spin {
  animation: ds-spin 800ms linear infinite;
}
.od-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  margin-bottom: 12px;
  font-size: 14px;
}
.od-summary-v {
  font-size: 18px;
  font-weight: 700;
}
.od-pos {
  padding: 14px 16px 12px;
}
.od-pos-top {
  display: flex;
  align-items: center;
  gap: 12px;
}
.od-pos-id {
  flex: 1;
  min-width: 0;
}
.od-pos-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 620;
}
.od-pos-meta {
  margin-top: 2px;
  font-size: 12px;
  color: var(--text-3);
}
.od-pos-pl {
  text-align: end;
}
.od-pos-pl-v {
  font-size: 16px;
  font-weight: 700;
}
.od-pos-pl-k {
  font-size: 11px;
  color: var(--text-3);
}
.od-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: var(--r-tile);
  background: var(--fill);
}
html.dark .od-grid {
  background: rgb(255 255 255 / 0.03);
}
.od-grid-2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.od-grid > div {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 2px;
  min-width: 0;
}
.od-grid > div > span {
  font-size: 11px;
  color: var(--text-3);
}
.od-grid b {
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.od-grid b.od-soft {
  font-weight: 500;
  color: var(--text-2);
}
.od-pos-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  min-height: 36px;
  font-size: 12px;
  color: var(--text-3);
}
.od .ds-empty .ds-btn {
  margin-top: 18px;
}

/* ======================== Website layout ======================== */
.od-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}
.od-kpi {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px 18px;
}
.od-kpi span {
  font-size: 12.5px;
  color: var(--text-3);
}
.od-kpi b {
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.od-card {
  padding: 14px 20px 6px;
  /* keeps the sticky Close column inside the rounded corner */
  overflow: hidden;
}
.od-card .od-tabs {
  max-width: 400px;
  margin: 0 0 8px;
}
.od-table {
  --edge: 20px;
  max-height: none;
}
.od-pl {
  font-weight: 650;
}

/* ======================== Close confirmation ======================== */
.od-close {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.od-close-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  box-shadow: none;
  background: var(--fill);
  border-color: transparent;
}
.od-close-id {
  flex: 1;
  min-width: 0;
}
.od-close-pl {
  font-size: 20px;
  font-weight: 700;
}
</style>
