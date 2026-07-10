<script setup>
import { ref, watch, onUnmounted } from 'vue'

// Renders a live price and briefly flashes green/red when it ticks up/down,
// like a trading terminal. Decimals adapt to the price magnitude.
const props = defineProps({
  value: { type: [Number, String], default: null },
})

const display = ref('—')
const direction = ref('') // 'up' | 'down' | ''
let prev = null
let clearTimer = null

// Fewer decimals for larger prices so a 6-figure crypto value still fits the
// fixed-width price column, more for sub-dollar forex pairs.
const decimalsFor = (n) => {
  const a = Math.abs(n)
  if (a >= 1000) return 2
  if (a >= 100) return 3
  if (a >= 1) return 4
  return 5
}

watch(
  () => props.value,
  (val) => {
    const n = parseFloat(val)
    if (isNaN(n)) {
      display.value = '—'
      return
    }
    display.value = n.toFixed(decimalsFor(n))
    if (prev !== null && n !== prev) {
      direction.value = n > prev ? 'up' : 'down'
      if (clearTimer) clearTimeout(clearTimer)
      clearTimer = setTimeout(() => {
        direction.value = ''
      }, 700)
    }
    prev = n
  },
  { immediate: true },
)

onUnmounted(() => {
  if (clearTimer) clearTimeout(clearTimer)
})
</script>

<template>
  <span
    dir="ltr"
    class="tabular-nums transition-colors duration-500"
    :class="
      direction === 'up'
        ? 'text-green-400'
        : direction === 'down'
          ? 'text-red-400'
          : 'text-surface-200'
    "
    >{{ display }}</span
  >
</template>
