<script setup>
/**
 * On/off switch.  <DsSwitch v-model="enabled" :label="t('…')" />
 * `label` is the accessible name when there is no visible <label for>.
 */
defineProps({
  modelValue: { type: Boolean, default: false },
  label: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <button
    type="button"
    class="ds-switch"
    role="switch"
    :aria-checked="String(modelValue)"
    :aria-label="label || undefined"
    @click="emit('update:modelValue', !modelValue)"
  ></button>
</template>
