<script setup>
import { computed, ref } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useI18n } from 'vue-i18n'
import moment from 'moment'
import { formatPrice } from '@/utils/priceFormat'

const tradeDashboard = useTradeDashboardStore()
const { t } = useI18n()

const pendingOrders = computed(() => tradeDashboard.pendingOrders)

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

// Design v2 — presentation only
const STATUS_KEYS = { open: 'common.open', pending: 'common.pending', closed: 'common.closed' }
const statusLabel = (status) => (STATUS_KEYS[status] ? t(STATUS_KEYS[status]) : status)
const qty = (v) => (parseFloat(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 5 })
// Symbol icons from the symbol list (falls back to a letter mark)
const failedIcons = ref({})
const iconFor = (order) => {
  const symbols = tradeDashboard.symbolList?.symbols || []
  const match = symbols.find(
    (s) => s.base_curr === order.base_c && (s.quote_curr || '') === (order.quote_c || ''),
  )
  return failedIcons.value[order.id] ? '' : match?.pair_icon || ''
}
</script>

<template>
  <div class="ds-table-scroll">
    <table class="ds-table ds-compact">
      <thead>
        <tr>
          <th>{{ $t('trade.symbol') }}</th>
          <th>{{ $t('trade.type') }}</th>
          <th class="ds-num">{{ $t('trade.lots') }}</th>
          <th class="ds-num">{{ $t('trade.openPrice') }}</th>
          <th class="ds-num">{{ $t('trade.tp') }}</th>
          <th class="ds-num">{{ $t('trade.sl') }}</th>
          <th class="oh-opt">{{ $t('trade.openDate') }}</th>
          <th class="ds-act oh-opt">{{ $t('common.status') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in pendingOrders" :key="order.id">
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
                <small class="ds-ltr">#{{ order.id }}</small>
              </span>
            </span>
          </td>

          <!-- Type -->
          <td>
            <span class="ds-side-tag" :class="order.type === 'buy' ? 'ds-buy' : 'ds-sell'">{{
              order.type === 'buy' ? $t('trade.buy') : $t('trade.sell')
            }}</span>
          </td>

          <!-- Lots -->
          <td class="ds-num ds-ltr">{{ qty(order.amount) }}</td>

          <!-- Open Price -->
          <td class="ds-num ds-ltr">{{ formatPrice(order.buying_price) }}</td>

          <!-- TP / SL -->
          <td class="ds-num ds-ltr ds-t-2">{{ order.tp || '-' }}</td>
          <td class="ds-num ds-ltr ds-t-2">{{ order.sl || '-' }}</td>

          <!-- Open date -->
          <td class="ds-t-2 oh-opt">{{ formatDate(order.start_trade_at) }}</td>

          <!-- Status -->
          <td class="ds-act oh-opt">
            <span class="ds-pill ds-pill-sm" :class="getStatusClass(order.status)"
              ><i v-if="order.status === 'pending'" class="ph ph-clock"></i
              >{{ statusLabel(order.status) }}</span
            >
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="pendingOrders.length === 0" class="ds-empty">
      <div class="ds-empty-icon"><i class="ph ph-clock"></i></div>
      <div class="ds-empty-title">{{ $t('orders.noPendingOrders') }}</div>
    </div>
  </div>
</template>

<style scoped>
.ds-table .ds-pill i {
  font-size: 13px;
}
</style>
