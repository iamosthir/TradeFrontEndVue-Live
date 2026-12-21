<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useThemeStore } from '@/stores/theme'

// `inline` renders the swatches in a row (used inside the mobile menu);
// otherwise a compact palette button opens a dropdown of swatches.
defineProps({
  inline: { type: Boolean, default: false },
})

const themeStore = useThemeStore()
const { availableThemes, current } = storeToRefs(themeStore)

const open = ref(false)
const root = ref(null)

const select = (key) => {
  themeStore.setTheme(key)
  open.value = false
}

const onClickOutside = (e) => {
  if (root.value && !root.value.contains(e.target)) open.value = false
}

onMounted(() => document.addEventListener('click', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('click', onClickOutside))
</script>

<template>
  <!-- Inline swatch row (mobile menu) -->
  <div v-if="inline" class="ts-inline">
    <div class="ts-label">{{ $t('common.theme') }}</div>
    <div class="ts-swatches" role="radiogroup" :aria-label="$t('common.theme')">
      <button
        v-for="theme in availableThemes"
        :key="theme.key"
        type="button"
        role="radio"
        :aria-checked="current === theme.key"
        :title="theme.label"
        :aria-label="theme.label"
        class="ts-swatch"
        :class="{ 'is-active': current === theme.key }"
        :style="
          theme.swatchGradient
            ? { backgroundImage: theme.swatchGradient }
            : { backgroundColor: theme.swatch }
        "
        @click="select(theme.key)"
      >
        <i v-if="current === theme.key" class="ph ph-check"></i>
      </button>
    </div>
  </div>

  <!-- Compact dropdown (desktop header) -->
  <div v-else ref="root" class="ds-pop-wrap">
    <button
      type="button"
      class="ds-icon-btn"
      :aria-label="$t('common.theme')"
      :title="$t('common.theme')"
      :aria-expanded="open"
      @click.stop="open = !open"
    >
      <i class="ph ph-palette"></i>
    </button>

    <Transition name="ds-pop">
      <div v-if="open" class="ds-popover ts-popover">
        <div class="ds-pop-title">{{ $t('common.theme') }}</div>
        <div class="ts-grid" role="radiogroup" :aria-label="$t('common.theme')">
          <button
            v-for="theme in availableThemes"
            :key="theme.key"
            type="button"
            role="radio"
            :aria-checked="current === theme.key"
            :title="theme.label"
            class="ts-option"
            :class="{ 'is-active': current === theme.key }"
            @click="select(theme.key)"
          >
            <span
              class="ts-swatch ts-swatch-sm"
              :class="{ 'is-active': current === theme.key }"
              :style="
                theme.swatchGradient
                  ? { backgroundImage: theme.swatchGradient }
                  : { backgroundColor: theme.swatch }
              "
            ></span>
            <span class="ts-option-label">{{ theme.label }}</span>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.ts-inline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ts-label {
  font-size: 15px;
  font-weight: 500;
}
.ts-swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.ts-swatch {
  position: relative;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.12);
  transition:
    transform var(--d-press) var(--ease-out),
    box-shadow var(--d-fast) ease;
}
.ts-swatch:active {
  transform: scale(0.9);
}
.ts-swatch.is-active {
  box-shadow:
    0 0 0 2px var(--bg-raised),
    0 0 0 4px var(--accent);
}
/* Dark backing so the check reads on every swatch, the white Light one too */
.ts-swatch i {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: rgb(10 12 16 / 0.55);
  color: #fff;
  font-size: 12px;
}
.ts-popover {
  min-width: 240px;
}
.ts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px;
}
.ts-option {
  display: flex;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 8px;
  border-radius: 10px;
  font-size: 13.5px;
  color: var(--text-2);
  text-align: start;
  transition: background-color 120ms ease;
}
.ts-option:hover {
  background: var(--fill);
}
.ts-option.is-active {
  color: var(--text);
  font-weight: 600;
}
.ts-swatch-sm {
  width: 20px;
  height: 20px;
}
.ts-swatch-sm.is-active {
  box-shadow:
    0 0 0 2px var(--bg-sheet),
    0 0 0 3.5px var(--accent);
}
.ts-option-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
