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
    class="live-price"
    :class="{ 'is-up': direction === 'up', 'is-down': direction === 'down' }"
    >{{ display }}</span
  >
</template>

<style scoped>
/* Ticks flash in fast, then ease back to the normal text color. */
.live-price {
  display: inline-block;
  unicode-bidi: isolate;
  font-variant-numeric: tabular-nums;
  color: var(--text);
  transition: color 600ms ease;
}
.live-price.is-up {
  color: var(--up);
  transition-duration: 60ms;
}
.live-price.is-down {
  color: var(--down);
  transition-duration: 60ms;
}
</style>
