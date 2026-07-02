<!-- eslint-disable vue/multi-word-component-names -->
<script setup>
import { computed } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useI18n } from 'vue-i18n'
import moment from 'moment'

const store = useTradeDashboardStore()
const { t } = useI18n()

// Get financial logs from store
const statements = computed(() => store.financialLogs)

const getTransactionClass = (amount) => {
  return amount > 0 ? 'text-green-400' : 'text-red-400'
}

const formatDate = (date) => {
  return moment(date).format('D MMM YYYY, HH:mm')
}
</script>

<template>
  <div>
    <div class="hidden md:flex justify-between text-xs text-surface-400 mb-3 px-2">
      <span class="w-3/12">{{ $t('finance.transactionType') }}</span>
      <span class="w-2/12">{{ $t('finance.amount') }}</span>
      <span class="w-4/12">{{ $t('finance.description') }}</span>
      <span class="w-3/12">{{ $t('finance.dateTime') }}</span>
    </div>

    <div class="overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
      <div
        v-for="statement in statements"
        :key="statement.id"
        class="flex flex-col md:flex-row items-start md:items-center justify-between p-3 rounded-lg hover:bg-surface-800 mb-2 border-b border-surface-700/50"
      >
        <div class="w-full md:w-3/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.type') }}:</span>
          <span class="font-medium">{{ statement.type }}</span>
        </div>

        <div class="w-full md:w-2/12 mb-2 md:mb-0">
          <span class="text-surface-400 md:hidden mr-2">{{ $t('finance.amount') }}:</span>
          <span class="font-bold text-lg" :class="getTransactionClass(statement.amount)">
            {{ statement.amount > 0 ? '+' : '-' }}${{ Math.abs(statement.amount).toLocaleString() }}
          </span>
        </div>

        <div class="w-full md:w-4/12 mb-2 md:mb-0 text-surface-400 text-sm">
          <span class="md:hidden mr-2">{{ $t('finance.description') }}:</span>
          {{ statement.note }}
        </div>

        <div class="w-full md:w-3/12 text-sm text-surface-400 mb-2 md:mb-0">
          <span class="md:hidden mr-2">{{ $t('finance.date') }}:</span>
          {{ formatDate(statement.created_at) }}
        </div>
      </div>

      <div v-if="statements.length === 0" class="text-center text-surface-500 p-8">
        {{ $t('finance.noStatementsFound') }}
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
