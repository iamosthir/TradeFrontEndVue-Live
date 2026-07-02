<!-- eslint-disable vue/multi-word-component-names -->
<script setup>
import { ref, computed } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useI18n } from 'vue-i18n'
import moment from 'moment'

const store = useTradeDashboardStore()
const { t } = useI18n()

// Active tab: 'deposits' or 'withdrawals'
const activeTab = ref('deposits')

// Get deposits and withdrawals from store
const deposits = computed(() => store.accountSummary.deposits || [])
const withdrawals = computed(() => store.accountSummary.withdrawals || [])

// Current active data based on selected tab
const currentData = computed(() => {
  return activeTab.value === 'deposits' ? deposits.value : withdrawals.value
})

const formatDate = (date) => {
  return moment(date).format('D MMM YYYY, HH:mm')
}

const getStatusClass = (status) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'approved':
      return 'bg-green-500/20 text-green-400'
    case 'pending':
      return 'bg-yellow-500/20 text-yellow-400'
    case 'rejected':
    case 'failed':
      return 'bg-red-500/20 text-red-400'
    default:
      return 'bg-surface-600 text-surface-300'
  }
}
</script>

<template>
  <div>
    <!-- Tab Buttons -->
    <div class="flex gap-2 mb-4">
      <button
        @click="activeTab = 'deposits'"
        :class="[
          'px-4 py-2 rounded-lg font-medium transition-all',
          activeTab === 'deposits'
            ? 'bg-primary-600 text-on-primary'
            : 'bg-surface-800 text-surface-400 hover:bg-surface-700',
        ]"
      >
        {{ $t('finance.deposits') }} ({{ deposits.length }})
      </button>
      <button
        @click="activeTab = 'withdrawals'"
        :class="[
          'px-4 py-2 rounded-lg font-medium transition-all',
          activeTab === 'withdrawals'
            ? 'bg-primary-600 text-on-primary'
            : 'bg-surface-800 text-surface-400 hover:bg-surface-700',
        ]"
      >
        {{ $t('finance.withdrawals') }} ({{ withdrawals.length }})
      </button>
    </div>

    <!-- Deposits Table -->
    <div v-if="activeTab === 'deposits'">
      <div class="hidden md:flex justify-between text-xs text-surface-400 mb-3 px-2">
        <span class="w-2/12">{{ $t('finance.amount') }}</span>
        <span class="w-2/12">{{ $t('finance.paymentMode') }}</span>
        <span class="w-2/12">{{ $t('common.status') }}</span>
        <span class="w-3/12">{{ $t('finance.dateTime') }}</span>
        <span class="w-3/12">{{ $t('finance.transactionId') }}</span>
      </div>

      <div class="overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
        <div
          v-for="deposit in deposits"
          :key="deposit.id"
          class="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg hover:bg-surface-800 mb-2 border-b border-surface-700/50"
        >
          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.amount') }}:</span>
            <span class="font-bold text-lg text-green-400">
              ${{ parseFloat(deposit.amount).toLocaleString() }}
            </span>
          </div>

          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.paymentMode') }}:</span>
            <span class="text-surface-300">{{ deposit.payment_mode }}</span>
          </div>

          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('common.status') }}:</span>
            <span
              class="text-xs font-medium py-1 px-3 rounded-full inline-block"
              :class="getStatusClass(deposit.status)"
            >
              {{ deposit.status }}
            </span>
          </div>

          <div class="w-full md:w-3/12 text-sm text-surface-400 mb-2 md:mb-0">
            <span class="md:hidden mr-2">{{ $t('finance.date') }}:</span>
            {{ formatDate(deposit.created_at) }}
          </div>

          <div class="w-full md:w-3/12 text-sm text-surface-400">
            <span class="md:hidden mr-2">{{ $t('finance.transactionId') }}:</span>
            {{ deposit.txn_id || 'N/A' }}
          </div>
        </div>

        <div v-if="deposits.length === 0" class="text-center text-surface-500 p-8">
          {{ $t('finance.noDepositsFound') }}
        </div>
      </div>
    </div>

    <!-- Withdrawals Table -->
    <div v-if="activeTab === 'withdrawals'">
      <div class="hidden md:flex justify-between text-xs text-surface-400 mb-3 px-2">
        <span class="w-2/12">{{ $t('finance.amount') }}</span>
        <span class="w-2/12">{{ $t('finance.toDeduct') }}</span>
        <span class="w-2/12">{{ $t('finance.paymentMode') }}</span>
        <span class="w-2/12">{{ $t('common.status') }}</span>
        <span class="w-2/12">{{ $t('finance.dateTime') }}</span>
        <span class="w-2/12">{{ $t('finance.transactionId') }}</span>
      </div>

      <div class="overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
        <div
          v-for="withdrawal in withdrawals"
          :key="withdrawal.id"
          class="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg hover:bg-surface-800 mb-2 border-b border-surface-700/50"
        >
          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.amount') }}:</span>
            <span class="font-bold text-lg text-red-400">
              ${{ parseFloat(withdrawal.amount).toLocaleString() }}
            </span>
          </div>

          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.toDeduct') }}:</span>
            <span class="text-surface-300"
              >${{ parseFloat(withdrawal.to_deduct).toLocaleString() }}</span
            >
          </div>

          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.paymentMode') }}:</span>
            <span class="text-surface-300">{{ withdrawal.payment_mode }}</span>
          </div>

          <div class="w-full md:w-2/12 mb-2 md:mb-0">
            <span class="text-surface-400 md:hidden mr-2">{{ $t('common.status') }}:</span>
            <span
              class="text-xs font-medium py-1 px-3 rounded-full inline-block"
              :class="getStatusClass(withdrawal.status)"
            >
              {{ withdrawal.status }}
            </span>
          </div>

          <div class="w-full md:w-2/12 text-sm text-surface-400 mb-2 md:mb-0">
            <span class="md:hidden mr-2">{{ $t('finance.date') }}:</span>
            {{ formatDate(withdrawal.created_at) }}
          </div>

          <div class="w-full md:w-2/12 text-sm text-surface-400">
            <span class="md:hidden mr-2">{{ $t('finance.transactionId') }}:</span>
            {{ withdrawal.txn_id || 'N/A' }}
          </div>
        </div>

        <div v-if="withdrawals.length === 0" class="text-center text-surface-500 p-8">
          {{ $t('finance.noWithdrawalsFound') }}
        </div>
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
