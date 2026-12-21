<script setup>
import { computed } from 'vue'

/**
 * Segmented control with a sliding thumb.
 *
 *   <DsSeg v-model="tab" :options="[{ value: 'open', label: 'Open', count: 4 }, …]" />
 *
 * variant 'side' colours the thumb buy/sell (value 'sell' turns it red);
 * size 'lg' makes it taller.
 */
const props = defineProps({
  modelValue: { type: [String, Number], default: null },
  options: { type: Array, required: true },
  variant: { type: String, default: '' },
  size: { type: String, default: '' },
  label: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const index = computed(() =>
  Math.max(
    0,
    props.options.findIndex((o) => o.value === props.modelValue),
  ),
)
const pick = (value) => emit('update:modelValue', value)
</script>

<template>
  <div
    class="ds-seg"
    :class="{
      'ds-side': variant === 'side',
      'ds-lg': size === 'lg',
      'is-sell': variant === 'side' && modelValue === 'sell',
    }"
    :style="{ '--n': options.length, '--i': index }"
    role="tablist"
    :aria-label="label || undefined"
  >
    <span class="ds-seg-thumb" aria-hidden="true"></span>
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="tab"
      class="ds-seg-btn"
      :class="{ 'is-active': o.value === modelValue }"
      :aria-selected="o.value === modelValue"
      @click="pick(o.value)"
    >
      <i v-if="o.icon" :class="o.icon"></i>{{ o.label }}
      <span v-if="o.count" class="ds-seg-count">{{ o.count }}</span>
    </button>
  </div>
</template>
