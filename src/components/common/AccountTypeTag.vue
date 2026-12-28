<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import ClientTypeBadge from '@/components/common/ClientTypeBadge.vue'

/**
 * "Account Type · [badge] Gold": the client type an admin assigned, as a tag.
 * Renders nothing when no type is set. Tinted with the type's colour if it has one.
 */
const props = defineProps({
  // { id, name, icon_type, icon_url, emoji, color } (authStore.clientType)
  type: { type: Object, default: null },
})

const { t } = useI18n()
const HEX = /^#([0-9a-f]{6})$/i
const tint = computed(() => (HEX.test(props.type?.color || '') ? props.type.color : null))
</script>

<template>
  <span v-if="type && type.name" class="at-tag" :style="tint ? { '--at-c': tint } : null">
    <span class="at-k">{{ t('common.accountType') }}</span>
    <span class="at-v">
      <ClientTypeBadge :type="type" size="xs" decorative />
      <bdi>{{ type.name }}</bdi>
    </span>
  </span>
</template>

<style scoped>
.at-tag {
  --at-c: var(--accent);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 26px;
  padding-inline: 10px 9px;
  border-radius: var(--r-pill);
  border: 1px solid color-mix(in srgb, var(--at-c) 34%, transparent);
  background: color-mix(in srgb, var(--at-c) 10%, transparent);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  max-width: 100%;
}
.at-k {
  color: var(--text-3);
  font-weight: 500;
}
.at-v {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding-inline-start: 8px;
  border-inline-start: 1px solid color-mix(in srgb, var(--at-c) 30%, transparent);
  color: var(--text);
  font-weight: 650;
}
.at-v bdi {
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
