<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Menu that drops from its trigger. Put the trigger and the popover inside an
 * element with class `ds-pop-wrap`; a click outside that wrapper or Esc closes it.
 *
 *   <div class="ds-pop-wrap">
 *     <button @click="open = !open">…</button>
 *     <DsPopover v-model:open="open">…</DsPopover>
 *   </div>
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  align: { type: String, default: 'end' }, // 'end' | 'start'
})
const emit = defineEmits(['update:open'])

const el = ref(null)

const onPointerDown = (e) => {
  if (!props.open || !el.value) return
  const wrap = el.value.parentElement
  if (wrap && !wrap.contains(e.target)) emit('update:open', false)
}
const onKey = (e) => {
  if (e.key === 'Escape' && props.open) emit('update:open', false)
}

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <Transition name="ds-pop">
    <div
      v-if="open"
      ref="el"
      class="ds-popover"
      :class="{ 'ds-align-start': align === 'start' }"
      role="menu"
    >
      <slot />
    </div>
  </Transition>
</template>
