<template>
  <div class="min-h-screen bg-gradient-to-br from-surface-900 via-surface-800 to-surface-900 p-4 md:p-6">
    <div class="max-w-[1800px] mx-auto">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Main Trading Area (Left Side) -->
        <div class="lg:col-span-9 space-y-6">
          <!-- Account Statistics Cards Skeleton -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div
              v-for="i in 7"
              :key="i"
              class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-5 animate-pulse"
            >
              <div class="flex items-center justify-between mb-3">
                <div class="h-4 bg-surface-700 rounded w-24"></div>
                <div class="w-10 h-10 rounded-lg bg-surface-700"></div>
              </div>
              <div class="space-y-2">
                <div class="h-8 bg-surface-700 rounded w-32"></div>
                <div class="h-4 bg-surface-700 rounded w-16"></div>
              </div>
            </div>
          </div>

          <!-- Trading Chart Skeleton -->
          <div
            class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-6 shadow-xl"
          >
            <div class="flex items-center justify-between mb-4">
              <div class="flex items-center space-x-2">
                <div class="w-6 h-6 bg-surface-700 rounded animate-pulse"></div>
                <div class="h-6 bg-surface-700 rounded w-40 animate-pulse"></div>
              </div>
              <div class="flex items-center space-x-2">
                <div class="w-2 h-2 bg-surface-700 rounded-full animate-pulse"></div>
                <div class="h-4 bg-surface-700 rounded w-24 animate-pulse"></div>
              </div>
            </div>
            <div class="bg-surface-800 rounded-xl overflow-hidden">
              <div class="h-[500px] bg-surface-700 animate-pulse flex items-center justify-center">
                <div class="text-center">
                  <div class="inline-block">
                    <svg
                      class="w-16 h-16 text-surface-600 animate-spin"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        class="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        stroke-width="4"
                      ></circle>
                      <path
                        class="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  </div>
                  <p class="mt-4 text-surface-500 text-sm">{{ $t('trade.loadingChartData') }}</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Order History Skeleton -->
          <div
            class="bg-surface-800/50 backdrop-blur-lg border border-surface-700 rounded-2xl p-6 shadow-xl"
          >
            <div class="h-6 bg-surface-700 rounded w-32 mb-4 animate-pulse"></div>
            <div class="space-y-3">
              <div v-for="i in 5" :key="i" class="h-16 bg-surface-700 rounded animate-pulse"></div>
            </div>
          </div>
        </div>

        <!-- Right Sidebar Skeleton -->
        <div class="lg:col-span-3 space-y-6">
          <!-- Search Symbol Skeleton -->
          <div class="bg-surface-800 rounded-lg p-4 shadow-lg border border-surface-700">
            <div class="mb-4">
              <div class="h-10 bg-surface-700 rounded animate-pulse"></div>
            </div>
            <!-- Tabs Skeleton -->
            <div class="flex border-b border-surface-700 mb-4 space-x-2">
              <div v-for="i in 4" :key="i" class="h-8 bg-surface-700 rounded w-20 animate-pulse"></div>
            </div>
            <!-- Symbol List Skeleton -->
            <div class="space-y-2">
              <div v-for="i in 8" :key="i" class="flex items-center p-2 rounded-lg">
                <div class="w-8 h-8 bg-surface-700 rounded-full mr-3 animate-pulse"></div>
                <div class="flex-1">
                  <div class="h-4 bg-surface-700 rounded w-24 mb-2 animate-pulse"></div>
                  <div class="h-3 bg-surface-700 rounded w-16 animate-pulse"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Buy/Sell Form Skeleton -->
          <div class="bg-surface-800 rounded-lg p-4 shadow-lg border border-surface-700">
            <div class="h-6 bg-surface-700 rounded w-32 mb-4 animate-pulse"></div>
            <div class="space-y-4">
              <div class="h-10 bg-surface-700 rounded animate-pulse"></div>
              <div class="h-10 bg-surface-700 rounded animate-pulse"></div>
              <div class="h-10 bg-surface-700 rounded animate-pulse"></div>
              <div class="grid grid-cols-2 gap-3">
                <div class="h-12 bg-green-700/30 rounded-lg animate-pulse"></div>
                <div class="h-12 bg-red-700/30 rounded-lg animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// Skeleton loader for the trade dashboard
</script>

<style scoped>
/* Enhanced skeleton animations */
.animate-pulse {
  animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.4;
  }
}

/* Add shimmer effect to skeleton elements */
.bg-surface-700 {
  background: linear-gradient(90deg, #374151 0%, #4b5563 50%, #374151 100%);
  background-size: 200% 100%;
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
</style>
