<script setup>
import { computed } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useI18n } from 'vue-i18n'
import moment from 'moment'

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

// Design v2: same rule, design-system up/down colours
const getPLClass = (pl) => {
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'ds-up'
  if (plValue < 0) return 'ds-down'
  return 'ds-t-3'
}

const handleOpenOrder = async (orderId) => {
  // TODO: Implement open order API call
  console.log('Opening order:', orderId)
}

// Design v2 — presentation only
const STATUS_KEYS = { open: 'common.open', pending: 'common.pending', closed: 'common.closed' }
const statusLabel = (status) => (STATUS_KEYS[status] ? t(STATUS_KEYS[status]) : status)
</script>

<template>
  <div class="ds-table-scroll">
    <table class="ds-table ds-compact">
      <thead>
        <tr>
          <th>{{ $t('trade.symbol') }} / {{ $t('trade.type') }} · {{ $t('trade.openDate') }}</th>
          <th>{{ $t('trade.lotsUnit') }}</th>
          <th class="ds-num">{{ $t('trade.openPrice') }}</th>
          <th class="ds-num">{{ $t('trade.profitLoss') }}</th>
          <th class="ds-num">{{ $t('trade.closePrice') }}</th>
          <th>{{ $t('trade.tpSl') }}</th>
          <th>{{ $t('common.status') }}</th>
          <th class="ds-act ds-sticky-end">{{ $t('common.action') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in pendingOrders" :key="order.id">
          <!-- Symbol / Type -->
          <td>
            <span class="oh-sym">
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
          <td class="ds-ltr">
            {{ parseFloat(order.amount).toFixed(5) }} / {{ order.number_of_unit }}
          </td>

          <!-- Open Price -->
          <td class="ds-num ds-ltr">
            ${{
              parseFloat(order.buying_price).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }}
          </td>

          <!-- P/L -->
          <td class="ds-num ds-ltr oh-pl" :class="getPLClass(order.p_l)">
            ${{ parseFloat(order.p_l || 0).toFixed(2) }}
          </td>

          <!-- Close Price -->
          <td class="ds-num ds-ltr">
            ${{
              parseFloat(order.closed_amount || 0).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }}
          </td>

          <!-- TP/SL -->
          <td>
            <span class="ds-up ds-ltr oh-tp">{{ order.tp || '-' }}</span>
            <span class="ds-down ds-ltr oh-tp">{{ order.sl || '-' }}</span>
          </td>

          <!-- Status -->
          <td>
            <span class="ds-pill ds-pill-sm" :class="getStatusClass(order.status)">{{
              statusLabel(order.status)
            }}</span>
          </td>

          <!-- Action - Open Button -->
          <td class="ds-act ds-sticky-end">
            <button
              type="button"
              class="ds-btn ds-btn-tint ds-btn-sm"
              @click="handleOpenOrder(order.id)"
            >
              {{ $t('common.open') }}
            </button>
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
.oh-sym {
  display: flex;
  align-items: center;
  gap: 10px;
}
.oh-sym b {
  font-weight: 600;
}
.oh-pl {
  font-weight: 650;
}
.oh-tp {
  display: block;
  font-size: 13px;
}
</style>
