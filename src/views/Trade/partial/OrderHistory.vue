<template>
  <div class="oh">
    <h2 class="sr-only">{{ $t('orders.orderHistory') }}</h2>

    <div class="oh-head">
      <DsSeg
        v-model="activeTab"
        class="oh-seg"
        :options="tabOptions"
        :label="$t('orders.orderHistory')"
      />

      <div class="oh-head-end">
        <button
          type="button"
          class="ds-icon-btn ds-sm"
          :disabled="isRefreshing"
          :aria-label="$t('common.refresh')"
          :title="$t('common.refresh')"
          @click="refreshData"
        >
          <i class="ph ph-arrow-clockwise" :class="{ 'oh-spin': isRefreshing }"></i>
        </button>
        <router-link :to="{ name: 'orders' }" class="ds-link-btn oh-more">
          {{ $t('home.more') }}<i class="ph ph-caret-right ds-flip-rtl"></i>
        </router-link>
      </div>
    </div>

    <div class="oh-body">
      <ActiveOrderHistory v-if="activeTab === 'active'" />
      <PendingOrderHistory v-else-if="activeTab === 'pending'" />
      <ClosedOrderHistory v-else-if="activeTab === 'closed'" />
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
import { useTradeDashboardStore } from '@/stores/tradeDashboard'
import DsSeg from '@/components/v2/DsSeg.vue'

const toast = useToast()
const { t } = useI18n()

const activeTab = ref('active')
const tabs = computed(() => [
  { key: 'active', label: t('orders.tabOpen') },
  { key: 'pending', label: t('orders.tabPending') },
  { key: 'closed', label: t('orders.tabClosed') },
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

// ---------------------------------------------------------------------------
// Design v2 — presentation only: the mockup's Open / Pending / Closed tabs with
// counts (read from the store). Account summary and statements live on the
// Transactions page; the full tables are one tap away on Orders ("More").
// ---------------------------------------------------------------------------
const tradeDashboard = useTradeDashboardStore()
const COUNTS = {
  active: () => tradeDashboard.activeOrders.length,
  pending: () => tradeDashboard.pendingOrders.length,
  closed: () => tradeDashboard.closedOrders.length,
}
const tabOptions = computed(() =>
  tabs.value.map((tab) => ({ value: tab.key, label: tab.label, count: COUNTS[tab.key]() })),
)
</script>

<style scoped>
.oh {
  --gutter: 0px;
  min-width: 0;
  container-type: inline-size;
}
/* A narrow card (the 3-column website layout) drops the extra columns:
   the open date, and the status pill that only repeats the tab name. */
@container (max-width: 720px) {
  .oh-body :deep(.oh-opt) {
    display: none;
  }
  .oh-body :deep(.ds-table td:not(:first-child, :last-child)),
  .oh-body :deep(.ds-table th:not(:first-child, :last-child)) {
    padding-inline: 8px;
  }
}
/* Narrower still: Buy / Sell moves under the symbol name */
@container (max-width: 640px) {
  .oh-body :deep(.oh-opt-type) {
    display: none;
  }
  .oh-body :deep(.ao-inline-side) {
    display: inline;
  }
  .oh-body :deep(.ds-table td:not(:first-child, :last-child)),
  .oh-body :deep(.ds-table th:not(:first-child, :last-child)) {
    padding-inline: 6px;
  }
  .oh-body :deep(.ao-acts) {
    gap: 2px;
  }
  .oh-body :deep(.ao-tpsl-btn) {
    width: 28px;
  }
  .oh-body :deep(.ao-inline-side)::before {
    content: ' · ';
    color: var(--text-3);
    font-weight: 400;
  }
}
.oh-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
}
.oh-seg {
  width: min(340px, 100%);
}
.oh-seg :deep(.ds-seg-btn) {
  height: 32px;
  font-size: 13.5px;
}
.oh-head-end {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: none;
}
.oh-head-end .ds-icon-btn {
  color: var(--text-3);
}
.oh-head-end .ds-icon-btn:hover {
  color: var(--text);
  background: var(--fill);
}
.oh-more {
  margin: 0;
}
/* the mockup's compact list: a few rows, the header stays put while it scrolls */
.oh-body :deep(.ds-table-scroll) {
  max-height: 300px;
}
.oh-spin {
  animation: ds-spin 800ms linear infinite;
}
</style>
