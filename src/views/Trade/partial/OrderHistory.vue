<template>
  <div class="bg-gray-900 text-white p-4 sm:p-6 rounded-lg shadow-lg w-full">
    <div class="flex flex-row justify-between items-center mb-4">
      <h2 class="text-lg md:text-2xl font-bold text-white flex items-center">
        <i class="pi pi-history mr-2 text-blue-400 text-base md:text-xl"></i>
        {{ $t('orders.orderHistory') }}
      </h2>

      <button
        @click="refreshData"
        :disabled="isRefreshing"
        class="p-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-white hover:border-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
      >
        <i :class="['pi pi-refresh h-5 w-5', isRefreshing ? 'animate-spin' : '']"></i>
      </button>
    </div>

    <div class="flex border-b border-gray-700 mb-4 overflow-x-auto">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        @click="activeTab = tab.key"
        :class="[
          'py-2 px-4 text-sm font-medium transition-colors whitespace-nowrap',
          activeTab === tab.key
            ? 'border-b-2 border-blue-500 text-white'
            : 'text-gray-400 hover:text-gray-200 border-b-2 border-transparent',
        ]"
      >
        {{ tab.label }}
      </button>
    </div>

    <div>
      <ActiveOrderHistory v-if="activeTab === 'active'" />
      <PendingOrderHistory v-else-if="activeTab === 'pending'" />
      <ClosedOrderHistory v-else-if="activeTab === 'closed'" />
      <AccountSummary v-else-if="activeTab === 'summary'" />
      <Statements v-else-if="activeTab === 'statements'" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { refreshAllTradingData } from '@/utils/initiateTradeDashboard'
import ActiveOrderHistory from '@/components/LiveTrade/ActiveOrderHistory.vue'
import PendingOrderHistory from '@/components/LiveTrade/PendingOrderHistory.vue'
import ClosedOrderHistory from '@/components/LiveTrade/ClosedOrderHistory.vue'
import AccountSummary from '@/components/LiveTrade/AccountSummary.vue'
import Statements from '@/components/LiveTrade/Statements.vue'

const toast = useToast()
const { t } = useI18n()

const activeTab = ref('active')
const tabs = computed(() => [
  { key: 'active', label: t('orders.activeOrders') },
  { key: 'pending', label: t('orders.pendingOrders') },
  { key: 'closed', label: t('orders.closedOrders') },
  { key: 'summary', label: t('orders.accountSummary') },
  { key: 'statements', label: t('orders.statements') },
])
const isRefreshing = ref(false)

const refreshData = async () => {
  isRefreshing.value = true

  try {
    const result = await refreshAllTradingData()

    if (result.success) {
      toast.add({
        severity: 'success',
        summary: t('orders.dataRefreshed'),
        detail: t('orders.dataRefreshedSuccess'),
        life: 3000,
      })
    } else {
      toast.add({
        severity: 'error',
        summary: t('orders.refreshFailed'),
        detail: t('orders.refreshFailedDesc'),
        life: 3000,
      })
    }
  } catch (error) {
    console.error('Error refreshing data:', error)
    toast.add({
      severity: 'error',
      summary: t('orders.refreshFailed'),
      detail: t('orders.refreshError'),
      life: 3000,
    })
  } finally {
    isRefreshing.value = false
  }
}
</script>

<style scoped>
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>
