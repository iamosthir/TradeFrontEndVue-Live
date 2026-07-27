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
  <div v-if="inline" class="flex flex-col space-y-3">
    <h4 class="text-sm font-bold text-surface-400">{{ $t('common.theme') }}</h4>
    <div class="flex flex-wrap items-center gap-3">
      <button
        v-for="theme in availableThemes"
        :key="theme.key"
        type="button"
        :title="theme.label"
        :aria-label="theme.label"
        class="w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none"
        :class="
          current === theme.key
            ? 'border-primary-500 ring-2 ring-primary-500/40'
            : 'border-surface-600 hover:border-surface-400'
        "
        :style="theme.swatchGradient ? { backgroundImage: theme.swatchGradient } : { backgroundColor: theme.swatch }"
        @click="select(theme.key)"
      >
        <i v-if="current === theme.key" class="pi pi-check text-xs text-white drop-shadow"></i>
      </button>
    </div>
  </div>

  <!-- Compact dropdown (desktop header) -->
  <div v-else ref="root" class="relative">
    <button
      type="button"
      class="text-surface-300 hover:text-white transition-colors w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-700"
      :aria-label="$t('common.theme')"
      :title="$t('common.theme')"
      @click.stop="open = !open"
    >
      <i class="pi pi-palette text-lg"></i>
    </button>

    <transition
      enter-active-class="transition ease-out duration-150"
      enter-from-class="opacity-0 translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-1"
    >
      <div
        v-if="open"
        class="absolute right-0 rtl:right-auto rtl:left-0 mt-2 z-50 bg-surface-800 border border-surface-700 rounded-lg shadow-xl p-3 w-44"
      >
        <p class="text-xs font-semibold text-surface-400 mb-2 px-1">{{ $t('common.theme') }}</p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="theme in availableThemes"
            :key="theme.key"
            type="button"
            :title="theme.label"
            :aria-label="theme.label"
            class="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 focus:outline-none flex items-center justify-center"
            :class="
              current === theme.key
                ? 'border-primary-500 ring-2 ring-primary-500/40'
                : 'border-surface-600 hover:border-surface-400'
            "
            :style="theme.swatchGradient ? { backgroundImage: theme.swatchGradient } : { backgroundColor: theme.swatch }"
            @click="select(theme.key)"
          >
            <i v-if="current === theme.key" class="pi pi-check text-[10px] text-white drop-shadow"></i>
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>
