<!-- eslint-disable vue/multi-word-component-names -->
<script setup>
import { ref, computed } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import { useI18n } from 'vue-i18n'
import moment from 'moment'
import DsSeg from '@/components/v2/DsSeg.vue'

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

// Design v2: same mapping, design-system pill colours
const getStatusClass = (status) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'approved':
      return 'ds-pill-up'
    case 'pending':
      return 'ds-pill-warn'
    case 'rejected':
    case 'failed':
      return 'ds-pill-down'
    default:
      return ''
  }
}

// Design v2 — the Deposits / Withdrawals switch
const tabOptions = computed(() => [
  { value: 'deposits', label: t('finance.deposits'), count: deposits.value.length },
  { value: 'withdrawals', label: t('finance.withdrawals'), count: withdrawals.value.length },
])
</script>

<template>
  <div>
    <!-- Tab Buttons -->
    <DsSeg v-model="activeTab" :options="tabOptions" class="as-seg" />

    <!-- Deposits Table -->
    <div v-if="activeTab === 'deposits'" class="ds-table-scroll">
      <table class="ds-table ds-compact">
        <thead>
          <tr>
            <th class="ds-num">{{ $t('finance.amount') }}</th>
            <th>{{ $t('finance.paymentMode') }}</th>
            <th>{{ $t('common.status') }}</th>
            <th>{{ $t('finance.dateTime') }}</th>
            <th>{{ $t('finance.transactionId') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="deposit in deposits" :key="deposit.id">
            <td class="ds-num ds-ltr ds-up as-amount">
              ${{ parseFloat(deposit.amount).toLocaleString() }}
            </td>
            <td>{{ deposit.payment_mode }}</td>
            <td>
              <span class="ds-pill ds-pill-sm" :class="getStatusClass(deposit.status)">{{
                deposit.status
              }}</span>
            </td>
            <td class="ds-t-2">{{ formatDate(deposit.created_at) }}</td>
            <td class="ds-t-2 ds-ltr">{{ deposit.txn_id || 'N/A' }}</td>
          </tr>
        </tbody>
      </table>

      <div v-if="deposits.length === 0" class="ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-arrow-down"></i></div>
        <div class="ds-empty-title">{{ $t('finance.noDepositsFound') }}</div>
      </div>
    </div>

    <!-- Withdrawals Table -->
    <div v-if="activeTab === 'withdrawals'" class="ds-table-scroll">
      <table class="ds-table ds-compact">
        <thead>
          <tr>
            <th class="ds-num">{{ $t('finance.amount') }}</th>
            <th class="ds-num">{{ $t('finance.toDeduct') }}</th>
            <th>{{ $t('finance.paymentMode') }}</th>
            <th>{{ $t('common.status') }}</th>
            <th>{{ $t('finance.dateTime') }}</th>
            <th>{{ $t('finance.transactionId') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="withdrawal in withdrawals" :key="withdrawal.id">
            <td class="ds-num ds-ltr ds-down as-amount">
              ${{ parseFloat(withdrawal.amount).toLocaleString() }}
            </td>
            <td class="ds-num ds-ltr">${{ parseFloat(withdrawal.to_deduct).toLocaleString() }}</td>
            <td>{{ withdrawal.payment_mode }}</td>
            <td>
              <span class="ds-pill ds-pill-sm" :class="getStatusClass(withdrawal.status)">{{
                withdrawal.status
              }}</span>
            </td>
            <td class="ds-t-2">{{ formatDate(withdrawal.created_at) }}</td>
            <td class="ds-t-2 ds-ltr">{{ withdrawal.txn_id || 'N/A' }}</td>
          </tr>
        </tbody>
      </table>

      <div v-if="withdrawals.length === 0" class="ds-empty">
        <div class="ds-empty-icon"><i class="ph ph-arrow-up"></i></div>
        <div class="ds-empty-title">{{ $t('finance.noWithdrawalsFound') }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.as-seg {
  max-width: 420px;
  margin: 8px 0 12px;
}
.as-amount {
  font-weight: 650;
}
</style>
