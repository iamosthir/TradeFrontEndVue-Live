<script setup>
import { computed, ref } from 'vue'

/**
 * Slide to confirm, for deliberate financial actions. Drag the thumb to the end,
 * or focus it and press Enter / Space. Emits `confirm` once; call `reset()`
 * (exposed) to make it usable again.
 *
 *   <DsSlideConfirm ref="slide" :label="…" tone="buy" :busy="sending" @confirm="send" />
 */
const props = defineProps({
  label: { type: String, required: true },
  tone: { type: String, default: '' }, // 'buy' | 'sell' | ''
  disabled: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm'])

const track = ref(null)
const x = ref(0)
const dragging = ref(false)
const done = ref(false)

const THUMB = 60
const maxX = () => (track.value ? track.value.offsetWidth - THUMB : 240)
const progress = computed(() => Math.min(1, x.value / maxX()))

const finish = () => {
  x.value = maxX()
  done.value = true
  emit('confirm')
}

const onPointerDown = (e) => {
  if (props.disabled || done.value) return
  const dir = document.documentElement.dir === 'rtl' ? -1 : 1
  const startX = e.clientX
  dragging.value = true
  const target = e.currentTarget
  target.setPointerCapture?.(e.pointerId)
  const move = (ev) => {
    x.value = Math.max(0, Math.min(maxX(), (ev.clientX - startX) * dir))
  }
  const up = () => {
    target.removeEventListener('pointermove', move)
    target.removeEventListener('pointerup', up)
    target.removeEventListener('pointercancel', up)
    dragging.value = false
    if (progress.value > 0.88) finish()
    else x.value = 0
  }
  target.addEventListener('pointermove', move)
  target.addEventListener('pointerup', up)
  target.addEventListener('pointercancel', up)
}

const onKey = () => {
  if (!props.disabled && !done.value) finish()
}

const reset = () => {
  done.value = false
  x.value = 0
}
defineExpose({ reset })
</script>

<template>
  <div
    ref="track"
    class="ds-slide"
    :class="{
      'ds-buy': tone === 'buy',
      'ds-sell': tone === 'sell',
      'is-dragging': dragging,
      'is-done': done,
      'is-disabled': disabled,
    }"
    :style="{ '--x': `${x}px`, '--p': progress }"
  >
    <div class="ds-slide-fill"></div>
    <div class="ds-slide-label">
      <span>{{ label }}</span>
    </div>
    <button
      type="button"
      class="ds-slide-thumb"
      :aria-label="label"
      :aria-busy="busy"
      :disabled="disabled"
      @pointerdown="onPointerDown"
      @keydown.enter.prevent="onKey"
      @keydown.space.prevent="onKey"
    >
      <i v-if="busy" class="ph ph-circle-notch ds-slide-spin"></i>
      <i v-else-if="done" class="ph ph-check"></i>
      <i v-else class="ph ph-caret-double-right ds-flip-rtl"></i>
    </button>
  </div>
</template>

<style scoped>
.ds-slide-spin {
  animation: ds-spin 700ms linear infinite;
}
</style>
