<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useThemeStore } from '@/stores/theme'
import DsSeg from '@/components/v2/DsSeg.vue'

// `inline` renders the controls in place (inside the mobile menu); otherwise a
// palette button opens them in a dropdown. Both pick a mode (System / Light /
// Dark) and an accent colour.
defineProps({
  inline: { type: Boolean, default: false },
})

const { t } = useI18n()
const themeStore = useThemeStore()
const { accents, accent } = storeToRefs(themeStore)

const modeOptions = computed(() => [
  { value: 'system', label: t('common.themeSystem'), icon: 'ph ph-circle-half' },
  { value: 'light', label: t('common.themeLight'), icon: 'ph ph-sun' },
  { value: 'dark', label: t('common.themeDark'), icon: 'ph ph-moon' },
])
const mode = computed({
  get: () => themeStore.mode,
  set: (value) => themeStore.setMode(value),
})
const pickAccent = (key) => themeStore.setAccent(key)

const open = ref(false)
const root = ref(null)

const onClickOutside = (e) => {
  if (root.value && !root.value.contains(e.target)) open.value = false
}

onMounted(() => document.addEventListener('click', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('click', onClickOutside))
</script>

<template>
  <!-- Inline (mobile menu) -->
  <div v-if="inline" class="ts-inline">
    <div class="ts-label">{{ t('common.theme') }}</div>
    <DsSeg v-model="mode" :options="modeOptions" :label="t('common.theme')" class="ts-seg" />
    <div class="ts-sub">{{ t('common.accentColor') }}</div>
    <div class="ts-swatches" role="radiogroup" :aria-label="t('common.accentColor')">
      <button
        v-for="a in accents"
        :key="a.key"
        type="button"
        role="radio"
        :aria-checked="accent === a.key"
        :title="a.label"
        :aria-label="a.label"
        class="ts-swatch"
        :class="{ 'is-active': accent === a.key }"
        :style="{ backgroundColor: a.swatch }"
        @click="pickAccent(a.key)"
      >
        <i v-if="accent === a.key" class="ph ph-check"></i>
      </button>
    </div>
  </div>

  <!-- Compact dropdown (desktop header) -->
  <div v-else ref="root" class="ds-pop-wrap">
    <button
      type="button"
      class="ds-icon-btn"
      :aria-label="t('common.theme')"
      :title="t('common.theme')"
      :aria-expanded="open"
      @click.stop="open = !open"
    >
      <i class="ph ph-palette"></i>
    </button>

    <Transition name="ds-pop">
      <div v-if="open" class="ds-popover ts-popover">
        <div class="ds-pop-title">{{ t('common.theme') }}</div>
        <DsSeg v-model="mode" :options="modeOptions" :label="t('common.theme')" class="ts-seg" />
        <div class="ts-sub">{{ t('common.accentColor') }}</div>
        <div class="ts-swatches" role="radiogroup" :aria-label="t('common.accentColor')">
          <button
            v-for="a in accents"
            :key="a.key"
            type="button"
            role="radio"
            :aria-checked="accent === a.key"
            :title="a.label"
            :aria-label="a.label"
            class="ts-swatch ts-swatch-sm"
            :class="{ 'is-active': accent === a.key }"
            :style="{ backgroundColor: a.swatch }"
            @click="pickAccent(a.key)"
          >
            <i v-if="accent === a.key" class="ph ph-check"></i>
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
.ts-inline .ts-sub {
  margin-top: 4px;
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
  width: 280px;
  padding-bottom: 14px;
}
.ts-popover .ds-pop-title {
  margin-bottom: 10px;
}
.ts-popover .ts-sub {
  margin-top: 14px;
}
.ts-seg :deep(.ds-seg-btn) {
  gap: 6px;
}
.ts-seg :deep(.ds-seg-btn i) {
  font-size: 16px;
}
.ts-sub {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-3);
  margin-bottom: -2px;
}
.ts-swatch-sm {
  width: 28px;
  height: 28px;
}
.ts-swatch-sm.is-active {
  box-shadow:
    0 0 0 2px var(--bg-sheet),
    0 0 0 3.5px var(--accent);
}
</style>
