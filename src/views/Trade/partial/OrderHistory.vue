<template>
  <div class="oh">
    <div class="oh-head">
      <h2 class="ds-h2">
        <i class="ph ph-clock-counter-clockwise oh-head-icon"></i>
        {{ $t('orders.orderHistory') }}
      </h2>

      <button
        type="button"
        class="ds-icon-btn ds-sm ds-filled"
        :disabled="isRefreshing"
        :aria-label="$t('common.refresh')"
        :title="$t('common.refresh')"
        @click="refreshData"
      >
        <i class="ph ph-arrow-clockwise" :class="{ 'oh-spin': isRefreshing }"></i>
      </button>
    </div>

    <DsUTabs v-model="activeTab" :options="tabOptions" :label="$t('orders.orderHistory')" />

    <div class="oh-body">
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
import DsUTabs from '@/components/v2/DsUTabs.vue'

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

// Design v2: tabs for DsUTabs
const tabOptions = computed(() => tabs.value.map((tab) => ({ value: tab.key, label: tab.label })))
</script>

<style scoped>
.oh {
  --gutter: 0px;
  min-width: 0;
}
.oh-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
}
.oh-head-icon {
  font-size: 18px;
  color: var(--accent-text);
}
.oh-body {
  margin-top: 4px;
}
.oh-spin {
  animation: ds-spin 800ms linear infinite;
}
</style>
