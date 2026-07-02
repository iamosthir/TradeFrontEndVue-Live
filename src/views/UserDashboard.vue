<template>
  <div class="min-h-screen bg-surface-100">
    <!-- Header -->
    <header class="bg-white shadow">
      <div class="container mx-auto px-4 py-4 flex items-center justify-between">
        <div class="flex items-center">
          <i class="pi pi-chart-line text-3xl text-primary-600 mr-3"></i>
          <h1 class="text-2xl font-bold text-surface-800">TraderVue Dashboard</h1>
        </div>
        <div class="flex items-center gap-4">
          <span class="text-surface-700"> <i class="pi pi-user mr-2"></i>{{ userName }} </span>
          <button
            @click="handleLogout"
            class="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors"
          >
            <i class="pi pi-sign-out mr-2"></i>Logout
          </button>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="container mx-auto px-4 py-8">
      <!-- Stats Cards -->
      <div class="grid md:grid-cols-4 gap-6 mb-8">
        <div class="bg-white p-6 rounded-lg shadow">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-surface-600 text-sm">Total Trades</p>
              <p class="text-3xl font-bold text-surface-800">{{ stats.totalTrades }}</p>
            </div>
            <i class="pi pi-chart-bar text-4xl text-primary-500"></i>
          </div>
        </div>

        <div class="bg-white p-6 rounded-lg shadow">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-surface-600 text-sm">Win Rate</p>
              <p class="text-3xl font-bold text-green-600">{{ stats.winRate }}%</p>
            </div>
            <i class="pi pi-percentage text-4xl text-green-500"></i>
          </div>
        </div>

        <div class="bg-white p-6 rounded-lg shadow">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-surface-600 text-sm">Total P&L</p>
              <p
                class="text-3xl font-bold"
                :class="stats.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'"
              >
                ${{ stats.totalPnL.toLocaleString() }}
              </p>
            </div>
            <i class="pi pi-dollar text-4xl text-yellow-500"></i>
          </div>
        </div>

        <div class="bg-white p-6 rounded-lg shadow">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-surface-600 text-sm">Avg Trade</p>
              <p class="text-3xl font-bold text-surface-800">${{ stats.avgTrade }}</p>
            </div>
            <i class="pi pi-calculator text-4xl text-primary-500"></i>
          </div>
        </div>
      </div>

      <!-- Recent Trades Table -->
      <div class="bg-white rounded-lg shadow p-6">
        <h2 class="text-xl font-bold text-surface-800 mb-4">
          <i class="pi pi-list mr-2"></i>Recent Trades
        </h2>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-surface-50">
              <tr>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">Date</th>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">Symbol</th>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">Type</th>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">Entry</th>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">Exit</th>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">P&L</th>
                <th class="px-4 py-3 text-left text-sm font-semibold text-surface-700">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-surface-200">
              <tr v-for="trade in recentTrades" :key="trade.id" class="hover:bg-surface-50">
                <td class="px-4 py-3 text-sm text-surface-700">{{ trade.date }}</td>
                <td class="px-4 py-3 text-sm font-semibold text-surface-800">{{ trade.symbol }}</td>
                <td class="px-4 py-3 text-sm">
                  <span :class="trade.type === 'LONG' ? 'text-green-600' : 'text-red-600'">
                    {{ trade.type }}
                  </span>
                </td>
                <td class="px-4 py-3 text-sm text-surface-700">${{ trade.entry }}</td>
                <td class="px-4 py-3 text-sm text-surface-700">${{ trade.exit }}</td>
                <td
                  class="px-4 py-3 text-sm font-semibold"
                  :class="trade.pnl >= 0 ? 'text-green-600' : 'text-red-600'"
                >
                  ${{ trade.pnl }}
                </td>
                <td class="px-4 py-3 text-sm">
                  <span
                    :class="
                      trade.pnl >= 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    "
                    class="px-2 py-1 rounded-full text-xs font-semibold"
                  >
                    {{ trade.pnl >= 0 ? 'WIN' : 'LOSS' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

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
</script>

<style scoped></style>
