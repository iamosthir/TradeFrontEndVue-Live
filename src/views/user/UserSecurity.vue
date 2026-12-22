<script setup>
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { ref, reactive, computed } from 'vue'
import { useIsDesktop } from '@/composables/useBreakpoint'

const { t } = useI18n()
const toast = useToast()
const loading = ref(false)

const passwordForm = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const changePassword = async () => {
  // Validation
  if (
    !passwordForm.value.currentPassword ||
    !passwordForm.value.newPassword ||
    !passwordForm.value.confirmPassword
  ) {
    toast.add({
      severity: 'warn',
      summary: t('userSecurity.missingInformation'),
      detail: t('userSecurity.fillAllFields'),
      life: 3000,
    })
    return
  }

  if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
    toast.add({
      severity: 'error',
      summary: t('userSecurity.passwordsDoNotMatch'),
      detail: t('userSecurity.passwordsMustMatch'),
      life: 3000,
    })
    return
  }

  if (passwordForm.value.newPassword.length < 6) {
    toast.add({
      severity: 'error',
      summary: t('userSecurity.passwordTooShort'),
      detail: t('userSecurity.passwordMinLength'),
      life: 3000,
    })
    return
  }

  loading.value = true

  try {
    const resp = await window.API.post('/change-password', {
      current_password: passwordForm.value.currentPassword,
      new_password: passwordForm.value.newPassword,
      new_password_confirmation: passwordForm.value.confirmPassword,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('userSecurity.passwordChangeFailed'),
        detail: data.message || t('userSecurity.failedToChangePassword'),
        life: 4000,
      })
    } else {
      toast.add({
        severity: 'success',
        summary: t('userSecurity.success'),
        detail: t('userSecurity.passwordChangedSuccess'),
        life: 5000,
      })

      // Reset form
      passwordForm.value = {
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }
    }
  } catch (e) {
    console.error('Password change error:', e)
    toast.add({
      severity: 'error',
      summary: t('userSecurity.error'),
      detail: t('userSecurity.errorChangingPassword'),
      life: 4000,
    })
  } finally {
    loading.value = false
  }
}

// ---------------------------------------------------------------------------
// Design v2 — presentation only. Plain password fields with a show/hide
// button (as on sign in), and the requirements as a live checklist. The
// checks above still decide; this only shows how the new password is doing.
// ---------------------------------------------------------------------------
const isDesktop = useIsDesktop()

const fields = [
  {
    key: 'currentPassword',
    id: 'current-password',
    label: 'userSecurity.currentPassword',
    placeholder: 'userSecurity.enterCurrentPassword',
    autocomplete: 'current-password',
  },
  {
    key: 'newPassword',
    id: 'new-password',
    label: 'userSecurity.newPassword',
    placeholder: 'userSecurity.enterNewPassword',
    autocomplete: 'new-password',
  },
  {
    key: 'confirmPassword',
    id: 'confirm-password',
    label: 'userSecurity.confirmNewPassword',
    placeholder: 'userSecurity.reEnterNewPassword',
    autocomplete: 'new-password',
  },
]
const shown = reactive({ currentPassword: false, newPassword: false, confirmPassword: false })

const checks = computed(() => {
  const next = passwordForm.value.newPassword
  const confirm = passwordForm.value.confirmPassword
  return [
    { key: 'length', label: 'userSecurity.requirement1', ok: next.length >= 6 },
    {
      key: 'case',
      label: 'userSecurity.requirement2',
      ok: /[a-z]/.test(next) && /[A-Z]/.test(next),
      tip: true,
    },
    {
      key: 'mix',
      label: 'userSecurity.requirement3',
      ok: /\d/.test(next) && /[^A-Za-z0-9]/.test(next),
      tip: true,
    },
    { key: 'match', label: 'userSecurity.passwordsMustMatch', ok: !!confirm && next === confirm },
  ]
})
</script>

<template>
  <div class="sc" :class="{ 'is-desk': isDesktop }">
    <header v-if="isDesktop" class="ds-page-head sc-head">
      <h1 class="ds-h1">{{ $t('userSecurity.title') }}</h1>
    </header>

    <form class="sc-body" novalidate @submit.prevent="changePassword">
      <div class="sc-intro">
        <h2 class="ds-section-title">{{ $t('userSecurity.changePassword') }}</h2>
        <p class="sc-desc">{{ $t('userSecurity.changePasswordDesc') }}</p>
      </div>

      <div class="sc-fields">
        <div
          v-for="field in fields"
          :key="field.key"
          class="ds-field"
          :class="{ 'is-wide': field.key === 'currentPassword' }"
        >
          <label :for="field.id" class="ds-field-label">{{ $t(field.label) }}</label>
          <div class="ds-input-wrap">
            <i class="ph ph-lock-simple"></i>
            <input
              :id="field.id"
              v-model="passwordForm[field.key]"
              :type="shown[field.key] ? 'text' : 'password'"
              class="ds-input"
              :placeholder="$t(field.placeholder)"
              :autocomplete="field.autocomplete"
              :dir="passwordForm[field.key] ? 'ltr' : undefined"
            />
            <button
              type="button"
              class="ds-icon-btn ds-sm"
              :aria-label="shown[field.key] ? $t('auth.hidePassword') : $t('auth.showPassword')"
              :aria-pressed="shown[field.key]"
              :aria-controls="field.id"
              @click="shown[field.key] = !shown[field.key]"
            >
              <i :class="['ph', shown[field.key] ? 'ph-eye-slash' : 'ph-eye']"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Requirements, ticked as the new password is typed -->
      <section class="ds-card sc-checks" :aria-label="$t('userSecurity.passwordRequirements')">
        <div class="sc-checks-title">{{ $t('userSecurity.passwordRequirements') }}</div>
        <ul>
          <li
            v-for="item in checks"
            :key="item.key"
            :class="{ 'is-ok': item.ok, 'is-tip': item.tip }"
          >
            <i :class="['ph', item.ok ? 'ph-fill ph-check-circle' : 'ph-circle']"></i>
            <span>{{ $t(item.label) }}</span>
          </li>
        </ul>
      </section>

      <div class="sc-actions">
        <button
          type="submit"
          class="ds-btn ds-btn-primary ds-btn-lg sc-submit"
          :class="{ 'is-loading': loading }"
          :disabled="loading"
        >
          <i class="ph ph-check"></i>
          <span class="ds-btn-label">{{ $t('userSecurity.changePasswordButton') }}</span>
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
/* ======================== App layout ======================== */
.sc-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 8px var(--gutter) 0;
}
.sc-intro .ds-section-title {
  margin: 0;
}
.sc-desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-2);
}
.sc-fields {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.sc-fields .ds-input {
  text-align: start;
}
[dir='rtl'] .sc-fields .ds-input {
  text-align: right;
}
.sc-checks {
  padding: 14px 16px;
  box-shadow: none;
}
.sc-checks-title {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-2);
}
.sc-checks ul {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
}
.sc-checks li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13.5px;
  color: var(--text-2);
  transition: color var(--d-fast) ease;
}
.sc-checks li i {
  flex: none;
  margin-top: 1px;
  font-size: 17px;
  color: var(--text-3);
  transition: color var(--d-fast) ease;
}
.sc-checks li.is-ok {
  color: var(--text);
}
.sc-checks li.is-ok i {
  color: var(--up);
}
.sc-checks li.is-tip:not(.is-ok) {
  color: var(--text-3);
}
.sc-submit {
  width: 100%;
}

/* ======================== Website layout ======================== */
.sc.is-desk .sc-head {
  margin-bottom: 18px;
}
.sc.is-desk .sc-body {
  padding: 24px 26px;
  border-radius: var(--r-card);
  background: var(--bg-raised);
  border: 1px solid var(--line);
  box-shadow: var(--shadow-card);
}
html:not(.dark) .sc.is-desk .sc-body {
  border-color: rgb(16 20 28 / 0.05);
}
.sc.is-desk .sc-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px 20px;
}
.sc.is-desk .sc-fields .is-wide {
  grid-column: 1 / -1;
}
.sc.is-desk .sc-checks {
  background: var(--fill);
  border-color: transparent;
}
.sc.is-desk .sc-actions {
  display: flex;
  justify-content: flex-end;
}
.sc.is-desk .sc-submit {
  width: auto;
}
</style>
