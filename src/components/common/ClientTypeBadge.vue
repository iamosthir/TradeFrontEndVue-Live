<script setup>
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'

/**
 * Round badge for the client's account type (Gold, VIP, …), shown next to
 * their name. Drawn from the uploaded icon, the emoji, or a solid colour with
 * the type's initial. The type name appears in a tooltip on hover, on tap and
 * on keyboard focus.
 */
const props = defineProps({
  // { id, name, icon_type: 'image' | 'emoji' | 'color', icon_url, emoji, color }
  type: { type: Object, default: null },
  size: { type: String, default: 'sm' },
  // Inside a button or link: not focusable on its own and no tooltip, so the
  // control around it stays the only interactive element.
  decorative: { type: Boolean, default: false },
})

const SIZES = {
  xs: { box: 'w-4 h-4', emoji: 'text-[9px]', letter: 'text-[8px]' },
  sm: { box: 'w-5 h-5', emoji: 'text-[11px]', letter: 'text-[9px]' },
  md: { box: 'w-6 h-6', emoji: 'text-[13px]', letter: 'text-[10px]' },
  lg: { box: 'w-8 h-8', emoji: 'text-base', letter: 'text-xs' },
  xl: { box: 'w-12 h-12', emoji: 'text-2xl', letter: 'text-lg' },
}

const dims = computed(() => SIZES[props.size] || SIZES.sm)

const HEX = /^#([0-9a-f]{6})$/i
const color = computed(() => (HEX.test(props.type?.color || '') ? props.type.color : null))

// A broken icon URL falls back to the coloured initial rather than an empty circle.
const imageFailed = ref(false)
watch(
  () => props.type?.icon_url,
  () => {
    imageFailed.value = false
  },
)

const mode = computed(() => {
  const t = props.type
  if (!t) return null
  if (t.icon_type === 'image' && t.icon_url && !imageFailed.value) return 'image'
  if (t.icon_type === 'emoji' && t.emoji) return 'emoji'
  return 'color'
})

/** Dark or white text, whichever contrasts more with the fill (WCAG luminance). */
const textOn = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  const channel = (c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const luminance =
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  return luminance > 0.179 ? '#0f172a' : '#ffffff'
}

const badgeStyle = computed(() => {
  if (mode.value === 'color') {
    const fill = color.value || '#64748B'
    return { backgroundColor: fill, color: textOn(fill) }
  }
  return color.value ? { backgroundColor: color.value } : {}
})

const neutral = computed(() => mode.value !== 'color' && !color.value)
const initial = computed(() => (props.type?.name || '?').trim().charAt(0).toUpperCase())

// ---- Tooltip ---------------------------------------------------------------
//
// Rendered in <body> so no overflow-hidden parent can clip it. A mouse shows
// it on hover; a tap or keyboard focus shows it until focus moves away.

const tooltipId = `client-type-tip-${useId()}`
const anchor = ref(null)
const open = ref(false)
const position = ref({ top: 0, left: 0 })
let autoHide = null

const place = () => {
  const rect = anchor.value?.getBoundingClientRect()
  if (!rect) return
  position.value = { top: rect.top - 6, left: rect.left + rect.width / 2 }
}

const hide = () => {
  clearTimeout(autoHide)
  open.value = false
  window.removeEventListener('scroll', hide, true)
  window.removeEventListener('resize', hide)
}

const show = () => {
  place()
  if (open.value) return
  open.value = true
  window.addEventListener('scroll', hide, true)
  window.addEventListener('resize', hide)
}

const onPointerEnter = (event) => {
  if (event.pointerType === 'mouse') show()
}

const onPointerLeave = (event) => {
  // A mouse click focuses the badge too; only keyboard focus keeps the tip up.
  if (event.pointerType === 'mouse' && !anchor.value?.matches(':focus-visible')) hide()
}

const onTap = (event) => {
  // Touch and pen: keep it up for a moment, then let it go on its own.
  if (event.pointerType === 'mouse') return
  show()
  clearTimeout(autoHide)
  autoHide = setTimeout(hide, 2500)
}

onBeforeUnmount(hide)
</script>

<template>
  <span
    v-if="type"
    ref="anchor"
    role="img"
    :tabindex="decorative ? undefined : 0"
    :aria-label="type.name"
    :aria-describedby="open ? tooltipId : undefined"
    :style="badgeStyle"
    :class="[
      'ctb inline-grid shrink-0 select-none place-items-center overflow-hidden rounded-full align-middle',
      dims.box,
      neutral ? 'is-neutral' : '',
    ]"
    @pointerenter="!decorative && onPointerEnter($event)"
    @pointerleave="!decorative && onPointerLeave($event)"
    @pointerup="!decorative && onTap($event)"
    @focus="!decorative && show()"
    @blur="!decorative && hide()"
    @keydown.esc="hide"
  >
    <img
      v-if="mode === 'image'"
      :src="type.icon_url"
      alt=""
      class="w-full h-full object-cover"
      draggable="false"
      @error="imageFailed = true"
    />
    <span v-else-if="mode === 'emoji'" :class="['leading-none', dims.emoji]" aria-hidden="true">{{
      type.emoji
    }}</span>
    <span v-else :class="['font-bold leading-none', dims.letter]" aria-hidden="true">{{
      initial
    }}</span>

    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-100 ease-out"
        enter-from-class="opacity-0 translate-y-1"
        leave-active-class="transition duration-75 ease-in"
        leave-to-class="opacity-0"
      >
        <span
          v-if="open"
          :id="tooltipId"
          role="tooltip"
          class="fixed z-[2000] pointer-events-none"
          :style="{ top: `${position.top}px`, left: `${position.left}px` }"
        >
          <span class="ctb-tip block -translate-x-1/2 -translate-y-full whitespace-nowrap">
            {{ type.name }}
          </span>
        </span>
      </Transition>
    </Teleport>
  </span>
</template>

<style scoped>
.ctb {
  cursor: default;
  outline: none;
  box-shadow: 0 0 0 1px var(--line-strong);
}
.ctb.is-neutral {
  background: var(--fill);
}
.ctb:focus-visible {
  box-shadow: 0 0 0 2px var(--accent);
}
.ctb-tip {
  padding: 5px 9px;
  border-radius: 8px;
  background: var(--text);
  color: var(--bg);
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  box-shadow: var(--shadow-float);
}
</style>
