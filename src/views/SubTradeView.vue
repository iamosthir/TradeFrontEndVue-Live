<script setup>
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Tag from 'primevue/tag'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const search = ref('')

// Example MT4 data – replace with API data later
const mt4Accounts = ref([
  {
    mt4Id: '12345678',
    password: '••••••••',
    accountType: 'Standard',
    currency: 'USD',
    leverage: '1:500',
    server: 'Mashreq-Live01',
    duration: '3 Months',
    submittedAt: '2024-09-15',
    startedAt: '2024-09-16',
    expiringAt: '2024-12-16',
    status: 'active',
  },
  {
    mt4Id: '87654321',
    password: '••••••••',
    accountType: 'ECN',
    currency: 'EUR',
    leverage: '1:200',
    server: 'Mashreq-Demo02',
    duration: '1 Month',
    submittedAt: '2024-10-01',
    startedAt: '2024-10-02',
    expiringAt: '2024-11-02',
    status: 'pending',
  },
])

const filteredAccounts = computed(() => {
  if (!search.value) return mt4Accounts.value
  const q = search.value.toLowerCase()
  return mt4Accounts.value.filter((acc) =>
    [acc.mt4Id, acc.accountType, acc.currency, acc.leverage, acc.server, acc.status]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(q)),
  )
})

const getStatusSeverity = (status) => {
  const map = {
    active: 'success',
    pending: 'warning',
    expired: 'danger',
  }
  return map[status] || 'info'
}

const getStatusLabel = (status) => {
  const map = {
    active: 'Active',
    pending: 'Pending',
    expired: 'Expired',
  }
  return map[status] || status
}

// Placeholder handlers for top buttons & exports
const handleSubscribe = () => {
  console.log('Subscribe clicked')
}

const handleSubmitDetails = () => {
  console.log('Submit MT4 Details clicked')
}

const handleCopy = () => {
  console.log('Copy MT4 list')
}

const handleCSV = () => {
  console.log('Export MT4 list as CSV')
}

const handlePrint = () => {
  console.log('Print MT4 list')
}

const handleManage = (row) => {
  console.log('Manage account:', row)
}
</script>

<template>
  <div class="w-full">
    <!-- Top heading (Arabic like in screenshot) -->
    <div class="flex items-center justify-between">
      <h2 class="text-xl font-semibold text-surface-200">{{ $t('subTrade.title') }}</h2>
    </div>

    <!-- Account Manager Card -->
    <section
      class="bg-surface-800/80 rounded-xl shadow-lg p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between"
    >
      <div class="max-w-3xl">
        <h1 class="text-2xl md:text-3xl font-bold mb-3 text-white">
          {{ $t('subTrade.accountManager') }}
        </h1>
        <p class="text-surface-300 mb-2">{{ $t('subTrade.noTime') }}</p>
        <p class="text-surface-400 mb-2">
          {{ $t('subTrade.serviceDesc') }}
        </p>
        <p class="text-surface-500 text-sm mb-1">{{ $t('subTrade.termsApply') }}</p>
        <p class="text-surface-500 text-sm">
          {{ $t('subTrade.contactUs') }}
          <span class="text-primary-400">contact@mashreqsecurities.net</span>
        </p>

        <div class="flex flex-wrap gap-4 mt-6">
          <Button
            :label="$t('subTrade.subscribeNow')"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold px-5 py-2 rounded-lg"
            @click="handleSubscribe"
          />
          <Button
            :label="$t('subTrade.submitDetails')"
            class="bg-red-500 hover:bg-red-600 text-white font-semibold px-5 py-2 rounded-lg"
            @click="handleSubmitDetails"
          />
        </div>
      </div>
    </section>

    <!-- MT4 List Card -->
    <section class="bg-surface-800/80 rounded-xl shadow-lg p-6 md:p-8">
      <!-- Header row -->
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h2 class="text-xl font-semibold text-white mb-1">{{ $t('subTrade.myMT4List') }}</h2>
          <p class="text-sm text-surface-400">
            {{ $t('subTrade.viewManage') }}
          </p>
        </div>

        <!-- Search -->
        <div class="flex items-center gap-2">
          <span class="text-sm text-surface-400 mr-2 hidden md:inline-block"
            >{{ $t('subTrade.search') }}:</span
          >
          <span class="p-input-icon-left w-full md:w-64">
            <InputText
              v-model="search"
              :placeholder="$t('subTrade.searchAccounts')"
              class="w-full bg-surface-900 border-surface-700 text-surface-100"
            />
          </span>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* DataTable dark theme tweaks */
:deep(.p-datatable) {
  background-color: transparent;
  color: #e5e7eb;
}

:deep(.p-datatable-header) {
  background-color: transparent;
  border: none;
}

:deep(.p-datatable-thead > tr > th) {
  background-color: #111827;
  border-color: #1f2933;
  color: #9ca3af;
  font-weight: 500;
  font-size: 0.75rem;
}

:deep(.p-datatable-tbody > tr > td) {
  background-color: #020617;
  border-color: #1f2933;
  font-size: 0.8rem;
}

:deep(.p-paginator) {
  background-color: transparent;
  border: none;
  color: #9ca3af;
}

:deep(.p-paginator .p-paginator-page),
:deep(.p-paginator .p-paginator-next),
:deep(.p-paginator .p-paginator-prev) {
  border-radius: 9999px;
}

:deep(.p-paginator .p-paginator-current) {
  margin-left: 0;
  font-size: 0.8rem;
}
</style>
