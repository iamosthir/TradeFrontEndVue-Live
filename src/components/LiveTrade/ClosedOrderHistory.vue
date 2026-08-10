<script setup>
import { computed } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import moment from 'moment'

const tradeDashboard = useTradeDashboardStore()

const closedOrders = computed(() => tradeDashboard.closedOrders)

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

// Open/close prices are stored multiplied by the volume (base_amount). Show the
// ACTUAL per-unit price by dividing the stored value back out.
const perUnitPrice = (value, order) => {
  const base = parseFloat(order.base_amount) || 0
  const total = parseFloat(value) || 0
  return base > 0 ? total / base : total
}
</script>

<template>
  <div>
    <div class="hidden md:flex justify-between text-xs text-surface-400 mb-3 px-2">
      <span class="w-2/12">{{ $t('trade.symbol') }} / {{ $t('trade.type') }}</span>
      <span class="w-2/12">{{ $t('trade.lotsUnit') }}</span>
      <span class="w-3/12">{{ $t('trade.openDate') }}</span>
      <span class="w-2/12">{{ $t('trade.openPrice') }}</span>
      <span class="w-2/12">{{ $t('trade.profitLoss') }}</span>
      <span class="w-2/12">{{ $t('trade.closePrice') }}</span>
      <span class="w-2/12">{{ $t('trade.tpSl') }}</span>
      <span class="w-2/12 text-right">{{ $t('common.status') }}</span>
    </div>

    <div class="overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
      <div
        v-for="order in closedOrders"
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
            <div class="font-semibold">{{ order.base_c }}/{{ order.quote_c }}</div>
            <div class="text-sm text-primary-400">#{{ order.id }}</div>
          </div>
        </div>

        <!-- Lots/Unit -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.lotsUnit') }}:</span>
          <span>{{ parseFloat(order.amount).toFixed(5) }} / {{ order.number_of_unit }}</span>
        </div>

        <!-- Open Date -->
        <div class="w-full md:w-3/12 text-sm text-surface-400 mb-2 md:mb-0">
          <span class="md:hidden mr-2">{{ $t('trade.openDate') }}:</span>
          {{ formatDate(order.start_trade_at) }}
        </div>

        <!-- Open Price -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.openPrice') }}:</span>
          <span
            >${{
              perUnitPrice(order.buying_price, order).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }}</span
          >
        </div>

        <!-- P/L -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.profitLoss') }}:</span>
          <span :class="getPLClass(order.p_l)">${{ parseFloat(order.p_l).toFixed(2) }}</span>
        </div>

        <!-- Close Price -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.closePrice') }}:</span>
          <span
            >${{
              perUnitPrice(order.closed_amount, order).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            }}</span
          >
        </div>

        <!-- TP/SL -->
        <div class="w-full md:w-2/12 mb-2 md:mb-0 text-sm">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('trade.tpSl') }}:</span>
          <div class="flex flex-col">
            <span class="text-green-400">{{ order.tp || '-' }}</span>
            <span class="text-red-400">{{ order.sl || '-' }}</span>
          </div>
        </div>

        <!-- Status -->
        <div class="w-full md:w-2/12 flex justify-end">
          <span
            class="text-xs font-medium py-1 px-3 rounded-full uppercase"
            :class="getStatusClass(order.status)"
          >
            {{ order.status }}
          </span>
        </div>
      </div>

      <div v-if="closedOrders.length === 0" class="text-center text-surface-500 p-8">
        {{ $t('orders.noClosedOrders') }}
      </div>
    </div>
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
