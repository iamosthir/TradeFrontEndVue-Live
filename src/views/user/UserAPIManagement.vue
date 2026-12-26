<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import DsSheet from '@/components/v2/DsSheet.vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

const apiKeys = ref([
  {
    id: 1,
    name: 'Production API Key',
    key: 'pk_live_51J...',
    permissions: ['read', 'trade'],
    created: '2024-01-15',
    lastUsed: '2024-10-28',
    status: 'active',
  },
  {
    id: 2,
    name: 'Development Key',
    key: 'pk_test_51J...',
    permissions: ['read'],
    created: '2024-02-20',
    lastUsed: '2024-10-25',
    status: 'active',
  },
  {
    id: 3,
    name: 'Old Trading Bot',
    key: 'pk_live_49H...',
    permissions: ['read', 'trade', 'withdraw'],
    created: '2023-08-10',
    lastUsed: '2024-05-12',
    status: 'inactive',
  },
])

const showCreateDialog = ref(false)
const showViewDialog = ref(false)
const selectedKey = ref(null)

const newApiKey = ref({
  name: '',
  permissions: [],
})

const availablePermissions = ref([
  { label: 'Read Account Data', value: 'read', description: 'View account balance and portfolio' },
  { label: 'Place Trades', value: 'trade', description: 'Execute buy and sell orders' },
  { label: 'Manage Orders', value: 'orders', description: 'Cancel and modify orders' },
  { label: 'Withdraw Funds', value: 'withdraw', description: 'Initiate withdrawals' },
  { label: 'Manage Webhooks', value: 'webhooks', description: 'Create and manage webhooks' },
])

const createApiKey = () => {
  const newKey = {
    id: apiKeys.value.length + 1,
    name: newApiKey.value.name,
    key: `pk_live_${Math.random().toString(36).substring(2, 15)}...`,
    permissions: newApiKey.value.permissions,
    created: new Date().toISOString().split('T')[0],
    lastUsed: 'Never',
    status: 'active',
  }
  apiKeys.value.push(newKey)
  showCreateDialog.value = false
  selectedKey.value = newKey
  showViewDialog.value = true
  resetNewKeyForm()
}

const resetNewKeyForm = () => {
  newApiKey.value = {
    name: '',
    permissions: [],
  }
}

const viewKey = (key) => {
  selectedKey.value = key
  showViewDialog.value = true
}

const revokeKey = (keyId) => {
  const index = apiKeys.value.findIndex((k) => k.id === keyId)
  if (index !== -1) {
    apiKeys.value[index].status = 'revoked'
  }
}

const deleteKey = (keyId) => {
  if (confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
    apiKeys.value = apiKeys.value.filter((k) => k.id !== keyId)
  }
}

const copyToClipboard = (text) => {
  navigator.clipboard.writeText(text)
  // You could add a toast notification here
  console.log('Copied to clipboard')
}

const getStatusSeverity = (status) => {
  return {
    active: 'success',
    inactive: 'warning',
    revoked: 'danger',
  }[status]
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. The keys, Create, View, Revoke, Delete and
// Copy are the functions above.
// ---------------------------------------------------------------------------
const { t, te } = useI18n()
const isDesktop = useIsDesktop()

const STATUS_TONE = { success: 'ds-pill-up', warning: 'ds-pill-warn', danger: 'ds-pill-down' }
const statusTone = (status) => STATUS_TONE[getStatusSeverity(status)] || ''
const statusLabel = (status) => {
  const key = `userApi.statuses.${status}`
  return te(key) ? t(key) : status
}
const permLabel = (perm) => {
  const key = `userApi.perms.${perm.value}.label`
  return te(key) ? t(key) : perm.label
}
const permDesc = (perm) => {
  const key = `userApi.perms.${perm.value}.desc`
  return te(key) ? t(key) : perm.description
}
// A new key's "last used" is the word Never
const lastUsedText = (value) => (value === 'Never' ? t('userApi.never') : value)

const DOCS = [
  { key: 'start', icon: 'ph-rocket-launch' },
  { key: 'reference', icon: 'ph-book-open-text' },
  { key: 'examples', icon: 'ph-code' },
  { key: 'webhooks', icon: 'ph-plugs-connected' },
]
const SECURE_TIPS = ['tip1', 'tip2', 'tip3', 'tip4']

// Cancel: the same two steps the old button ran inline (a template can't keep
// them on two lines without semicolons, which Prettier removes here)
const cancelCreate = () => {
  showCreateDialog.value = false
  resetNewKeyForm()
}
</script>

<template>
  <div class="ak" :class="{ 'is-desk': isDesktop }">
    <header class="ak-head ak-pad">
      <div>
        <h1 v-if="isDesktop" class="ds-h1">{{ t('user.apiManagement') }}</h1>
        <p class="ak-sub">{{ t('userApi.description') }}</p>
      </div>
      <button
        type="button"
        class="ds-btn ds-btn-primary ak-create"
        @click="showCreateDialog = true"
      >
        <i class="ph ph-plus"></i>
        <span class="ds-btn-label">{{ t('userApi.create') }}</span>
      </button>
    </header>

    <!-- Keys -->
    <section class="ak-sec" aria-labelledby="ak-keys">
      <h2 id="ak-keys" class="ds-group-label ak-label">{{ t('userApi.yourKeys') }}</h2>
      <div v-if="!apiKeys.length" class="ds-group">
        <div class="ds-empty">
          <div class="ds-empty-icon"><i class="ph ph-key"></i></div>
          <div class="ds-empty-title">{{ t('userApi.noKeys') }}</div>
        </div>
      </div>
      <div v-else class="ak-keys ak-pad">
        <article
          v-for="(apiKey, i) in apiKeys"
          :key="apiKey.id"
          class="ds-card ak-key ds-rise"
          :style="{ '--i': i }"
        >
          <div class="ak-key-top">
            <span class="ak-key-icon"><i class="ph ph-key"></i></span>
            <div class="ak-key-name">
              <h3>
                <bdi>{{ apiKey.name }}</bdi>
              </h3>
              <code class="ak-code">{{ apiKey.key }}</code>
            </div>
            <span class="ds-pill ds-pill-sm" :class="statusTone(apiKey.status)">{{
              statusLabel(apiKey.status)
            }}</span>
          </div>

          <div class="ak-perms" :aria-label="t('userApi.permissions')">
            <span v-for="perm in apiKey.permissions" :key="perm" class="ak-perm">{{ perm }}</span>
          </div>

          <dl class="ak-dates">
            <div>
              <dt>{{ t('userApi.created') }}</dt>
              <dd>
                <span class="ds-ltr">{{ apiKey.created }}</span>
              </dd>
            </div>
            <div>
              <dt>{{ t('userApi.lastUsed') }}</dt>
              <dd>
                <span class="ds-ltr">{{ lastUsedText(apiKey.lastUsed) }}</span>
              </dd>
            </div>
          </dl>

          <div class="ak-actions">
            <button
              type="button"
              class="ds-btn ds-btn-secondary ds-btn-sm"
              @click="viewKey(apiKey)"
            >
              <i class="ph ph-eye"></i>
              <span class="ds-btn-label">{{ t('userApi.view') }}</span>
            </button>
            <span class="ak-spacer"></span>
            <button
              v-if="apiKey.status === 'active'"
              type="button"
              class="ds-btn ds-btn-ghost ds-btn-sm ak-revoke"
              :title="t('userApi.revoke')"
              @click="revokeKey(apiKey.id)"
            >
              <i class="ph ph-prohibit"></i>
              <span class="ds-btn-label">{{ t('userApi.revoke') }}</span>
            </button>
            <button
              type="button"
              class="ds-icon-btn ds-sm ak-delete"
              :title="t('userApi.delete')"
              :aria-label="`${t('userApi.delete')}: ${apiKey.name}`"
              @click="deleteKey(apiKey.id)"
            >
              <i class="ph ph-trash"></i>
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Documentation -->
    <section class="ak-sec" aria-labelledby="ak-docs">
      <h2 id="ak-docs" class="ds-group-label ak-label">{{ t('userApi.docsTitle') }}</h2>
      <p class="ds-group-note ak-note">{{ t('userApi.docsDesc') }}</p>
      <div class="ds-group ak-docs">
        <a v-for="doc in DOCS" :key="doc.key" href="#" class="ds-row ds-press-row ak-doc">
          <span class="ds-row-icon is-accent"><i :class="['ph', doc.icon]"></i></span>
          <span class="ds-row-main">
            <span class="ds-row-title ak-block">{{ t(`userApi.docs.${doc.key}.title`) }}</span>
            <span class="ds-row-sub ak-block">{{ t(`userApi.docs.${doc.key}.desc`) }}</span>
          </span>
          <i class="ph ph-caret-right ds-row-chev ds-flip-rtl"></i>
        </a>
      </div>
    </section>

    <!-- Create -->
    <DsSheet v-model:open="showCreateDialog" :title="t('userApi.createTitle')">
      <div class="ds-stack-16">
        <div class="ds-field">
          <label for="key-name" class="ds-field-label">{{ t('userApi.keyName') }}</label>
          <div class="ds-input-wrap">
            <input
              id="key-name"
              v-model="newApiKey.name"
              class="ds-input"
              autocomplete="off"
              :placeholder="t('userApi.keyNamePlaceholder')"
            />
          </div>
          <p class="ds-field-help">{{ t('userApi.keyNameHelp') }}</p>
        </div>

        <fieldset class="ak-fieldset">
          <legend class="ds-field-label">{{ t('userApi.permissions') }}</legend>
          <div class="ds-group ak-perm-list">
            <label
              v-for="perm in availablePermissions"
              :key="perm.value"
              class="ds-row ak-perm-row"
              :class="{ 'is-on': newApiKey.permissions.includes(perm.value) }"
            >
              <input
                v-model="newApiKey.permissions"
                type="checkbox"
                class="ak-check-input"
                :value="perm.value"
              />
              <span class="ak-check" aria-hidden="true"><i class="ph ph-check"></i></span>
              <span class="ds-row-main">
                <span class="ds-row-title ak-block">{{ permLabel(perm) }}</span>
                <span class="ds-row-sub ak-block">{{ permDesc(perm) }}</span>
              </span>
            </label>
          </div>
        </fieldset>

        <div class="ds-banner">
          <i class="ph ph-warning"></i>
          <div>
            <div class="ds-banner-title">{{ t('userApi.warningTitle') }}</div>
            <div class="ds-banner-text">{{ t('userApi.warningText') }}</div>
          </div>
        </div>
      </div>
      <template #foot>
        <div class="ds-grid-2">
          <button type="button" class="ds-btn ds-btn-secondary ds-btn-lg" @click="cancelCreate">
            <span class="ds-btn-label">{{ t('userApi.cancel') }}</span>
          </button>
          <button
            type="button"
            class="ds-btn ds-btn-primary ds-btn-lg"
            :disabled="!newApiKey.name || newApiKey.permissions.length === 0"
            @click="createApiKey"
          >
            <i class="ph ph-check"></i>
            <span class="ds-btn-label">{{ t('userApi.createButton') }}</span>
          </button>
        </div>
      </template>
    </DsSheet>

    <!-- Details -->
    <DsSheet v-model:open="showViewDialog" :title="t('userApi.detailsTitle')">
      <div v-if="selectedKey" class="ds-stack-16">
        <div>
          <span class="ak-k">{{ t('userApi.keyName') }}</span>
          <p class="ak-detail-name">
            <bdi>{{ selectedKey.name }}</bdi>
          </p>
        </div>
        <div>
          <span class="ak-k">{{ t('userApi.apiKey') }}</span>
          <div class="ak-keybox">
            <code class="ak-keybox-code">{{ selectedKey.key }}</code>
            <button
              type="button"
              class="ds-icon-btn ds-sm ak-copy"
              :title="t('userApi.copy')"
              :aria-label="t('userApi.copy')"
              @click="copyToClipboard(selectedKey.key)"
            >
              <i class="ph ph-copy"></i>
            </button>
          </div>
          <p class="ds-field-help ak-copy-note">{{ t('userApi.copyNote') }}</p>
        </div>
        <div>
          <span class="ak-k">{{ t('userApi.permissions') }}</span>
          <div class="ak-perms">
            <span v-for="perm in selectedKey.permissions" :key="perm" class="ak-perm">{{
              perm
            }}</span>
          </div>
        </div>
        <dl class="ds-card ak-detail-kv">
          <div class="ds-kv">
            <dt>{{ t('userApi.created') }}</dt>
            <dd>
              <span class="ds-ltr">{{ selectedKey.created }}</span>
            </dd>
          </div>
          <div class="ds-kv">
            <dt>{{ t('userApi.lastUsed') }}</dt>
            <dd>
              <span class="ds-ltr">{{ lastUsedText(selectedKey.lastUsed) }}</span>
            </dd>
          </div>
        </dl>
        <div class="ds-banner ds-info">
          <i class="ph ph-shield-check"></i>
          <div>
            <div class="ds-banner-title">{{ t('userApi.secureTitle') }}</div>
            <ul class="ak-tips">
              <li v-for="tip in SECURE_TIPS" :key="tip">{{ t(`userApi.${tip}`) }}</li>
            </ul>
          </div>
        </div>
      </div>
      <template #foot>
        <button
          type="button"
          class="ds-btn ds-btn-secondary ds-btn-lg ds-btn-block"
          @click="showViewDialog = false"
        >
          <span class="ds-btn-label">{{ t('userApi.close') }}</span>
        </button>
      </template>
    </DsSheet>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.ak {
  display: flex;
  flex-direction: column;
  gap: 22px;
  padding-top: 8px;
}
.ak-pad {
  padding-inline: var(--gutter);
}
.ak-head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.ak-sub {
  font-size: 13px;
  line-height: 1.45;
  color: var(--text-2);
}
.ak-create {
  align-self: stretch;
}
.ak-label {
  margin: 0;
}
.ak-note {
  padding-top: 0;
  margin: -4px 0 10px;
}

/* Keys */
.ak-keys {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.ak-key {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px;
}
.ak-key-top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.ak-key-icon {
  flex: none;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border-radius: 11px;
  background: var(--fill);
  color: var(--text-2);
  font-size: 18px;
}
.ak-key-name {
  flex: 1;
  min-width: 0;
}
.ak-key-name h3 {
  font-size: 15px;
  font-weight: 620;
  overflow-wrap: anywhere;
}
.ak-code {
  display: block;
  margin-top: 2px;
  direction: ltr;
  text-align: start;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 12.5px;
  color: var(--text-3);
  overflow-wrap: anywhere;
}
[dir='rtl'] .ak-code {
  text-align: right;
}
.ak-perms {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ak-perm {
  padding: 3px 9px;
  border-radius: var(--r-pill);
  background: var(--accent-soft);
  color: var(--accent-text);
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 12px;
  font-weight: 550;
}
.ak-dates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.ak-dates dt {
  font-size: 12px;
  color: var(--text-3);
}
.ak-dates dd {
  margin: 2px 0 0;
  font-size: 13.5px;
  font-weight: 550;
}
.ak-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ak-spacer {
  flex: 1;
}
.ak-revoke {
  color: var(--warn);
}
.ak-delete {
  color: var(--down);
  background: var(--down-soft);
}

/* Docs */
.ak-doc {
  color: inherit;
  text-decoration: none;
}
.ak-block {
  display: block;
}

/* Create sheet */
.ak-fieldset {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}
.ak-fieldset legend {
  padding: 0;
  margin-bottom: 8px;
}
.ds-group.ak-perm-list {
  margin: 0;
  box-shadow: none;
}
.ak-perm-row {
  align-items: flex-start;
  cursor: pointer;
}
.ak-check-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.ak-check {
  flex: none;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  border: 2px solid var(--line-strong);
  color: transparent;
  font-size: 13px;
  transition:
    background-color var(--d-fast) ease,
    border-color var(--d-fast) ease;
}
.ak-perm-row.is-on .ak-check {
  background: var(--accent);
  border-color: var(--accent);
  color: var(--on-accent);
}
.ak-perm-row:has(.ak-check-input:focus-visible) .ak-check {
  box-shadow: 0 0 0 4px var(--accent-softer);
}
.ds-row + .ds-row.ak-perm-row::before {
  inset-inline-start: 50px;
}

/* Details sheet */
.ak-k {
  display: block;
  margin-bottom: 6px;
  font-size: 12.5px;
  font-weight: 550;
  color: var(--text-3);
}
.ak-detail-name {
  font-size: 17px;
  font-weight: 620;
}
.ak-keybox {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 10px 10px 14px;
  border-radius: var(--r-tile);
  background: var(--fill);
  direction: ltr;
}
.ak-keybox-code {
  flex: 1;
  min-width: 0;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 13.5px;
  overflow-wrap: anywhere;
}
.ak-copy {
  flex: none;
  background: var(--bg-raised);
}
.ak-copy-note {
  margin-top: 6px;
}
.ak-detail-kv {
  margin: 0;
  padding: 2px 16px;
  box-shadow: none;
}
.ak-tips {
  margin: 4px 0 0;
  padding-inline-start: 18px;
  list-style: disc;
  font-size: 13px;
  line-height: 1.6;
  color: var(--text-2);
}

/* ======================== Website layout ======================== */
.ak.is-desk {
  padding-top: 0;
  gap: 24px;
}
.ak.is-desk .ak-pad {
  padding-inline: 0;
}
.ak.is-desk .ak-head {
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}
.ak.is-desk .ak-sub {
  margin-top: 4px;
  font-size: 14px;
}
.ak.is-desk .ak-create {
  flex: none;
  align-self: auto;
}
.ak.is-desk .ak-label,
.ak.is-desk .ak-note {
  padding-inline: 4px;
}
.ak.is-desk .ak-keys {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.ak.is-desk .ak-key {
  padding: 18px 20px;
}
.ak.is-desk .ds-group {
  margin-inline: 0;
}
.ak.is-desk .ds-group.ak-docs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.ak.is-desk .ak-doc:nth-child(2)::before {
  display: none;
}
.ak.is-desk .ak-doc:nth-child(even) {
  border-inline-start: 1px solid var(--line);
}
</style>
