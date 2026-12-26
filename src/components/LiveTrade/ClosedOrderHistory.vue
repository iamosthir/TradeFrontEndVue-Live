<script setup>
import { computed, ref } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import moment from 'moment'
import { formatPrice } from '@/utils/priceFormat'

const tradeDashboard = useTradeDashboardStore()

const closedOrders = computed(() => tradeDashboard.closedOrders)

const formatDate = (dateString) => {
  if (!dateString) return '-'
  return moment(dateString).format('D MMM YY, HH:mm')
}

// Design v2: same rule, design-system up/down colours
const getPLClass = (pl) => {
  const plValue = parseFloat(pl)
  if (plValue > 0) return 'ds-up'
  if (plValue < 0) return 'ds-down'
  return 'ds-t-3'
}

// Open/close prices are stored multiplied by the volume (base_amount). Show the
// ACTUAL per-unit price by dividing the stored value back out.
const perUnitPrice = (value, order) => {
  const base = parseFloat(order.base_amount) || 0
  const total = parseFloat(value) || 0
  return base > 0 ? total / base : total
}

// Design v2 — presentation only: prices at pip precision, signed P/L, icons
const qty = (v) => (parseFloat(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 5 })
const signedPL = (pl) => {
  const plValue = parseFloat(pl) || 0
  const formatted = Math.abs(plValue).toFixed(2)
  if (plValue > 0) return '+$' + formatted
  if (plValue < 0) return '-$' + formatted
  return '$' + formatted
}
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
          <th class="ds-num">{{ $t('trade.closePrice') }}</th>
          <th class="oh-opt">{{ $t('trade.openDate') }}</th>
          <th class="ds-num">{{ $t('trade.profitLoss') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in closedOrders" :key="order.id">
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

          <!-- Open / Close Price -->
          <td class="ds-num ds-ltr">{{ formatPrice(perUnitPrice(order.buying_price, order)) }}</td>
          <td class="ds-num ds-ltr">{{ formatPrice(perUnitPrice(order.closed_amount, order)) }}</td>

          <!-- Open date -->
          <td class="ds-t-2 oh-opt">{{ formatDate(order.start_trade_at) }}</td>

          <!-- P/L -->
          <td class="ds-num ds-ltr oh-pl" :class="getPLClass(order.p_l)">
            {{ signedPL(order.p_l) }}
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="closedOrders.length === 0" class="ds-empty">
      <div class="ds-empty-icon"><i class="ph ph-check-circle"></i></div>
      <div class="ds-empty-title">{{ $t('orders.noClosedOrders') }}</div>
    </div>
  </div>
</template>

<style scoped>
.oh-pl {
  font-weight: 650;
}
</style>
