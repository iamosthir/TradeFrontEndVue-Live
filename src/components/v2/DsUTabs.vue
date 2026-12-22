<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * Scrollable underline tabs; the line slides to the active tab.
 *
 *   <DsUTabs v-model="tab" :options="[{ value: 'fx', label: 'Forex', icon: 'ph ph-…' }]" />
 */
const props = defineProps({
  modelValue: { type: [String, Number], default: null },
  options: { type: Array, required: true },
  label: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])
const { locale } = useI18n()

const root = ref(null)
const ind = reactive({ x: 0, w: 0 })

const measure = () => {
  const btn = root.value?.querySelector('.ds-utab.is-active')
  if (!btn) return
  ind.x = btn.offsetLeft
  ind.w = btn.offsetWidth
}
const scrollActiveIntoView = () => {
  const r = root.value
  const btn = r?.querySelector('.ds-utab.is-active')
  if (!btn || r.scrollWidth <= r.clientWidth) return
  r.scrollTo({ left: btn.offsetLeft - (r.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' })
}

let observer = null
onMounted(() => {
  measure()
  document.fonts?.ready.then(measure)
  if ('ResizeObserver' in window) {
    observer = new ResizeObserver(measure)
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())

watch(
  () => [props.modelValue, props.options.length, locale.value],
  () =>
    nextTick(() => {
      measure()
      scrollActiveIntoView()
    }),
)

const pick = (value) => emit('update:modelValue', value)
</script>

<template>
  <div ref="root" class="ds-utabs" role="tablist" :aria-label="label || undefined">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="tab"
      class="ds-utab"
      :class="{ 'is-active': o.value === modelValue }"
      :aria-selected="o.value === modelValue"
      @click="pick(o.value)"
    >
      <i v-if="o.icon" :class="o.icon" aria-hidden="true"></i>{{ o.label }}
    </button>
    <span
      class="ds-utabs-ind"
      :style="{ transform: `translate3d(${ind.x}px, 0, 0) scaleX(${ind.w})` }"
      aria-hidden="true"
    ></span>
  </div>
</template>
