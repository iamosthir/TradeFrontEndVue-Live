<template>
  <div class="ud ds-page" :class="{ 'is-desk': isDesktop }">
    <!-- Header -->
    <header class="ud-head">
      <div class="ud-brand">
        <span class="ud-brand-icon"><i class="ph ph-chart-line-up"></i></span>
        <h1 class="ud-title">TraderVue Dashboard</h1>
      </div>
      <div class="ud-user">
        <span class="ud-name"><i class="ph ph-user"></i>{{ userName }}</span>
        <button
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-sm ud-logout"
          @click="handleLogout"
        >
          <i class="ph ph-sign-out ds-flip-rtl"></i>
          <span class="ds-btn-label">Logout</span>
        </button>
      </div>
    </header>

    <!-- Stats -->
    <div class="ud-stats">
      <div class="ds-stat ud-stat ds-rise" style="--i: 0">
        <span class="ud-stat-icon"><i class="ph ph-chart-bar"></i></span>
        <div class="ds-stat-k">Total Trades</div>
        <div class="ds-stat-v">
          <span class="ds-ltr">{{ stats.totalTrades }}</span>
        </div>
      </div>
      <div class="ds-stat ud-stat ds-rise" style="--i: 1">
        <span class="ud-stat-icon is-up"><i class="ph ph-percent"></i></span>
        <div class="ds-stat-k">Win Rate</div>
        <div class="ds-stat-v ds-up">
          <span class="ds-ltr">{{ stats.winRate }}%</span>
        </div>
      </div>
      <div class="ds-stat ud-stat ds-rise" style="--i: 2">
        <span class="ud-stat-icon is-warm"><i class="ph ph-currency-dollar"></i></span>
        <div class="ds-stat-k">Total P&amp;L</div>
        <div class="ds-stat-v" :class="stats.totalPnL >= 0 ? 'ds-up' : 'ds-down'">
          <span class="ds-ltr">${{ stats.totalPnL.toLocaleString() }}</span>
        </div>
      </div>
      <div class="ds-stat ud-stat ds-rise" style="--i: 3">
        <span class="ud-stat-icon"><i class="ph ph-calculator"></i></span>
        <div class="ds-stat-k">Avg Trade</div>
        <div class="ds-stat-v">
          <span class="ds-ltr">${{ stats.avgTrade }}</span>
        </div>
      </div>
    </div>

    <!-- Recent trades -->
    <section aria-labelledby="ud-trades">
      <h2 id="ud-trades" class="ds-group-label ud-label">Recent Trades</h2>

      <!-- App: rows -->
      <div v-if="!isDesktop" class="ds-group ud-rows">
        <div v-for="trade in recentTrades" :key="trade.id" class="ds-row ud-row">
          <span class="ds-row-icon" :class="trade.type === 'LONG' ? 'is-accent' : 'is-danger'">
            <i :class="['ph', trade.type === 'LONG' ? 'ph-trend-up' : 'ph-trend-down']"></i>
          </span>
          <span class="ds-row-main">
            <span class="ds-row-title ud-block">
              <b>{{ trade.symbol }}</b>
              <span class="ud-type" :class="trade.type === 'LONG' ? 'ds-up' : 'ds-down'">{{
                trade.type
              }}</span>
            </span>
            <span class="ds-row-sub ud-block ds-ltr"
              >{{ trade.date }} · ${{ trade.entry }} → ${{ trade.exit }}</span
            >
          </span>
          <span class="ud-end">
            <span class="ud-pnl ds-ltr" :class="trade.pnl >= 0 ? 'ds-up' : 'ds-down'"
              >${{ trade.pnl }}</span
            >
            <span
              class="ds-pill ds-pill-sm"
              :class="trade.pnl >= 0 ? 'ds-pill-up' : 'ds-pill-down'"
              >{{ trade.pnl >= 0 ? 'WIN' : 'LOSS' }}</span
            >
          </span>
        </div>
      </div>

      <!-- Website: table -->
      <div v-else class="ds-card ud-table-card">
        <table class="ud-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Symbol</th>
              <th>Type</th>
              <th>Entry</th>
              <th>Exit</th>
              <th>P&amp;L</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="trade in recentTrades" :key="trade.id">
              <td class="ds-ltr">{{ trade.date }}</td>
              <td>
                <b>{{ trade.symbol }}</b>
              </td>
              <td :class="trade.type === 'LONG' ? 'ds-up' : 'ds-down'">{{ trade.type }}</td>
              <td class="ds-ltr">${{ trade.entry }}</td>
              <td class="ds-ltr">${{ trade.exit }}</td>
              <td class="ud-pnl ds-ltr" :class="trade.pnl >= 0 ? 'ds-up' : 'ds-down'">
                ${{ trade.pnl }}
              </td>
              <td>
                <span
                  class="ds-pill ds-pill-sm"
                  :class="trade.pnl >= 0 ? 'ds-pill-up' : 'ds-pill-down'"
                  >{{ trade.pnl >= 0 ? 'WIN' : 'LOSS' }}</span
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useIsDesktop } from '@/composables/useBreakpoint'

const router = useRouter()
const userName = ref('John Trader')

const stats = ref({
  totalTrades: 156,
  winRate: 64.7,
  totalPnL: 12450,
  avgTrade: 79.81,
})

const recentTrades = ref([
  { id: 1, date: '2025-10-30', symbol: 'AAPL', type: 'LONG', entry: 178.5, exit: 181.25, pnl: 275 },
  { id: 2, date: '2025-10-30', symbol: 'TSLA', type: 'SHORT', entry: 242.8, exit: 239.5, pnl: 330 },
  { id: 3, date: '2025-10-29', symbol: 'MSFT', type: 'LONG', entry: 405.2, exit: 403.8, pnl: -140 },
  { id: 4, date: '2025-10-29', symbol: 'NVDA', type: 'LONG', entry: 475.3, exit: 482.1, pnl: 680 },
  { id: 5, date: '2025-10-28', symbol: 'AMD', type: 'SHORT', entry: 115.6, exit: 117.2, pnl: -160 },
])

const handleLogout = () => {
  // In real app, clear auth tokens/session
  console.log('Logging out...')
  router.push('/login')
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The sample data and Logout are the code above.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()
</script>

<style scoped>
/* ======================== App layout ======================== */
.ud {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding-inline: var(--gutter);
}
.ud-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ud-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.ud-brand-icon {
  flex: none;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 22px;
}
.ud-title {
  font-size: 24px;
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.15;
}
.ud-user {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ud-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 550;
  color: var(--text-2);
}
.ud-logout {
  color: var(--down);
}
.ud-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ud-stat {
  min-width: 0;
}
.ud-stat-icon {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  margin-bottom: 8px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent-text);
  font-size: 17px;
}
.ud-stat-icon.is-up {
  background: var(--up-soft, var(--accent-soft));
  color: var(--up);
}
.ud-stat-icon.is-warm {
  background: var(--warn-soft);
  color: var(--warn);
}
.ud-stat .ds-stat-v {
  font-size: 20px;
}
.ud-label {
  margin: 0;
}
.ud-block {
  display: block;
}
.ud-type {
  margin-inline-start: 6px;
  font-size: 11.5px;
  font-weight: 650;
}
.ud-end {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}
.ud-pnl {
  font-weight: 650;
}

/* ======================== Website layout ======================== */
.ud.is-desk {
  gap: 24px;
}
.ud.is-desk .ud-head {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}
.ud.is-desk .ud-title {
  font-size: 30px;
}
.ud.is-desk .ud-user {
  gap: 16px;
}
.ud.is-desk .ud-stats {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.ud.is-desk .ud-stat {
  padding: 18px 20px;
}
.ud.is-desk .ud-stat .ds-stat-v {
  font-size: 26px;
}
.ud.is-desk .ud-label {
  padding-inline: 4px;
}
.ud-table-card {
  overflow-x: auto;
  padding: 6px 8px;
}
.ud-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.ud-table th {
  padding: 12px 14px;
  text-align: start;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-3);
  border-bottom: 1px solid var(--line);
}
.ud-table td {
  padding: 13px 14px;
  text-align: start;
}
.ud-table tbody tr + tr td {
  border-top: 1px solid var(--line);
}
.ud-table td.ds-ltr {
  unicode-bidi: plaintext;
}
</style>
