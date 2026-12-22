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

// Design v2: same rule, design-system up/down colours
const getTransactionClass = (amount) => {
  return amount > 0 ? 'ds-up' : 'ds-down'
}

const formatDate = (date) => {
  return moment(date).format('D MMM YYYY, HH:mm')
}
</script>

<template>
  <div class="ds-table-scroll">
    <table class="ds-table ds-compact">
      <thead>
        <tr>
          <th>{{ t('finance.transactionType') }}</th>
          <th class="ds-num">{{ t('finance.amount') }}</th>
          <th>{{ t('finance.description') }}</th>
          <th>{{ t('finance.dateTime') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="statement in statements" :key="statement.id">
          <td class="st-type">{{ statement.type }}</td>
          <td class="ds-num ds-ltr st-amount" :class="getTransactionClass(statement.amount)">
            {{ statement.amount > 0 ? '+' : '-' }}${{ Math.abs(statement.amount).toLocaleString() }}
          </td>
          <td class="ds-t-2 st-note">{{ statement.note }}</td>
          <td class="ds-t-2">{{ formatDate(statement.created_at) }}</td>
        </tr>
      </tbody>
    </table>

    <div v-if="statements.length === 0" class="ds-empty">
      <div class="ds-empty-icon"><i class="ph ph-receipt"></i></div>
      <div class="ds-empty-title">{{ t('finance.noStatementsFound') }}</div>
    </div>
  </div>
</template>

<style scoped>
.st-type {
  font-weight: 550;
}
.st-amount {
  font-weight: 650;
}
.st-note {
  min-width: 220px;
  white-space: normal;
}
</style>
