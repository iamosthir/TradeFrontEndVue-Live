<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * Bottom sheet on mobile (drag the handle or the content down to close),
 * centred dialog from 1024px. Rendered in <body>; locks page scroll while open.
 *
 *   <DsSheet v-model:open="show" :title="t('...')">content<template #foot>…</template></DsSheet>
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  large: { type: Boolean, default: false },
  flush: { type: Boolean, default: false },
})
const emit = defineEmits(['update:open', 'closed'])
const { t } = useI18n()

const mounted = ref(false)
const visible = ref(false)
const dragging = ref(false)
const dy = ref(0)
const panel = ref(null)
const body = ref(null)
let lastFocus = null
let hideTimer = null
let locked = false

// Page scroll lock, shared by every open sheet.
const lockScroll = (on) => {
  if (on === locked) return
  locked = on
  const root = document.documentElement
  const count = Number(root.dataset.dsLocks || 0) + (on ? 1 : -1)
  root.dataset.dsLocks = String(Math.max(0, count))
  root.classList.toggle('ds-scroll-lock', count > 0)
}

const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches

watch(
  () => props.open,
  (v) => {
    clearTimeout(hideTimer)
    if (v) {
      lastFocus = document.activeElement
      mounted.value = true
      dy.value = 0
      lockScroll(true)
      nextTick(() =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            visible.value = true
            panel.value?.focus({ preventScroll: true })
            bindBodyDrag()
          }),
        ),
      )
    } else if (mounted.value) {
      visible.value = false
      hideTimer = setTimeout(() => {
        mounted.value = false
        lockScroll(false)
        emit('closed')
        lastFocus?.focus?.({ preventScroll: true })
      }, 560)
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => {
  clearTimeout(hideTimer)
  lockScroll(false)
})

const close = () => emit('update:open', false)

// ---- Drag to dismiss (mobile only) ----
let y0 = 0
let t0 = 0
let lastY = 0
let lastT = 0
const begin = (y) => {
  y0 = lastY = y
  t0 = lastT = performance.now()
  dragging.value = true
}
const track = (y) => {
  const d = y - y0
  dy.value = d > 0 ? d : d * 0.18
  lastT = performance.now()
  lastY = y
}
const release = (y) => {
  const h = panel.value ? panel.value.offsetHeight : 600
  const now = performance.now()
  const v = (y - lastY) / Math.max(1, now - lastT) + (dy.value / Math.max(1, now - t0)) * 0.2
  dragging.value = false
  if (dy.value > h * 0.3 || (v > 0.55 && dy.value > 24)) close()
  dy.value = 0
}
const onGrabDown = (e) => {
  if (isDesktop()) return
  if (e.target.closest('button, a, input')) return
  begin(e.clientY)
  const target = e.currentTarget
  target.setPointerCapture?.(e.pointerId)
  const move = (ev) => track(ev.clientY)
  const up = (ev) => {
    target.removeEventListener('pointermove', move)
    target.removeEventListener('pointerup', up)
    target.removeEventListener('pointercancel', up)
    release(ev.clientY)
  }
  target.addEventListener('pointermove', move)
  target.addEventListener('pointerup', up)
  target.addEventListener('pointercancel', up)
}

// Pull the content down when it is scrolled to the top (touch).
let boundBody = null
const bindBodyDrag = () => {
  const el = body.value
  if (!el || boundBody === el) return
  boundBody = el
  let startY = null
  let active = false
  el.addEventListener(
    'touchstart',
    (e) => {
      startY = el.scrollTop <= 0 && !isDesktop() ? e.touches[0].clientY : null
      active = false
    },
    { passive: true },
  )
  el.addEventListener(
    'touchmove',
    (e) => {
      if (startY === null) return
      const y = e.touches[0].clientY
      if (!active) {
        if (y - startY > 6 && el.scrollTop <= 0) {
          active = true
          begin(y)
        } else {
          if (y - startY < 0) startY = null
          return
        }
      }
      if (e.cancelable) e.preventDefault()
      track(y)
    },
    { passive: false },
  )
  const end = (e) => {
    if (active) release(e.changedTouches?.[0]?.clientY ?? lastY)
    startY = null
    active = false
  }
  el.addEventListener('touchend', end)
  el.addEventListener('touchcancel', end)
}

const panelStyle = computed(() =>
  dy.value ? { transform: `translate3d(0, ${dy.value}px, 0)` } : null,
)
const scrimStyle = computed(() => {
  if (!dy.value || !panel.value) return null
  return { opacity: Math.max(0, 1 - dy.value / panel.value.offsetHeight) }
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="mounted"
      class="ds-sheet-root"
      :class="{ 'is-open': visible, 'is-dragging': dragging }"
      @keydown.esc="close"
    >
      <div class="ds-sheet-scrim" :style="scrimStyle" @click="close"></div>
      <div
        ref="panel"
        class="ds-sheet-panel"
        :class="{ 'is-large': large }"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        tabindex="-1"
        :style="panelStyle"
      >
        <div class="ds-sheet-grab" @pointerdown="onGrabDown">
          <div class="ds-sheet-handle"></div>
          <div class="ds-sheet-head">
            <slot name="head">
              <h2 class="ds-sheet-title">{{ title }}</h2>
            </slot>
            <button
              type="button"
              class="ds-icon-btn ds-sm ds-filled"
              :aria-label="t('common.close')"
              @click="close"
            >
              <i class="ph ph-x"></i>
            </button>
          </div>
        </div>
        <div ref="body" class="ds-sheet-body" :class="{ 'ds-flush': flush }"><slot /></div>
        <div v-if="$slots.foot" class="ds-sheet-foot"><slot name="foot" /></div>
      </div>
    </div>
  </Teleport>
</template>
