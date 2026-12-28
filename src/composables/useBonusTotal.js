import { computed } from 'vue'
import { useTradeDashboardStore } from '@/stores/tradeDashboard'

// Total of the bonuses an admin has credited. They arrive in /financial-logs
// (already loaded with the dashboard) as entries of type "Bonus", whether added
// on the admin panel or synced from the CRM. Signed amounts are summed, so a
// bonus entry booked as negative takes its amount back off.
export function useBonusTotal() {
  const dashboardStore = useTradeDashboardStore()
  const bonusTotal = computed(() =>
    (dashboardStore.financialLogs || []).reduce(
      (sum, entry) =>
        String(entry?.type || '')
          .trim()
          .toLowerCase() === 'bonus'
          ? sum + (parseFloat(entry.amount) || 0)
          : sum,
      0,
    ),
  )
  return { bonusTotal }
}
