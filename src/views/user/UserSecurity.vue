<script setup>
import Password from 'primevue/password'
import Button from 'primevue/button'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { ref } from 'vue'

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
</script>

<template>
  <div class="w-full">
    <h1 class="text-3xl font-bold mb-8">{{ $t('userSecurity.title') }}</h1>

    <!-- Change Password Section -->
    <section class="p-6 bg-surface-700/50 rounded-lg">
      <h2 class="text-xl font-semibold mb-1">{{ $t('userSecurity.changePassword') }}</h2>
      <p class="text-surface-400 text-sm mb-6">
        {{ $t('userSecurity.changePasswordDesc') }}
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Current Password -->
        <div class="flex flex-col md:col-span-2">
          <label for="current-password" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSecurity.currentPassword') }}
          </label>
          <Password
            id="current-password"
            v-model="passwordForm.currentPassword"
            :feedback="false"
            toggleMask
            :placeholder="$t('userSecurity.enterCurrentPassword')"
            class="w-full"
            :pt="{
              root: { class: 'w-full' },
              input: { class: 'bg-surface-800 border-surface-600 text-white w-full' },
            }"
          />
        </div>

        <!-- New Password -->
        <div class="flex flex-col">
          <label for="new-password" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSecurity.newPassword') }}
          </label>
          <Password
            id="new-password"
            v-model="passwordForm.newPassword"
            toggleMask
            :placeholder="$t('userSecurity.enterNewPassword')"
            class="w-full"
            :pt="{
              root: { class: 'w-full' },
              input: { class: 'bg-surface-800 border-surface-600 text-white w-full' },
            }"
          />
        </div>

        <!-- Confirm Password -->
        <div class="flex flex-col">
          <label for="confirm-password" class="text-sm font-medium mb-2 text-surface-300">
            {{ $t('userSecurity.confirmNewPassword') }}
          </label>
          <Password
            id="confirm-password"
            v-model="passwordForm.confirmPassword"
            :feedback="false"
            toggleMask
            :placeholder="$t('userSecurity.reEnterNewPassword')"
            class="w-full"
            :pt="{
              root: { class: 'w-full' },
              input: { class: 'bg-surface-800 border-surface-600 text-white w-full' },
            }"
          />
        </div>
      </div>

      <!-- Password Requirements Info -->
      <div class="mt-4 p-4 bg-primary-900/20 border border-primary-500/50 rounded">
        <div class="flex items-start">
          <i class="pi pi-info-circle text-primary-400 mr-3 mt-1"></i>
          <div class="text-sm text-surface-300">
            <p class="font-medium mb-1">{{ $t('userSecurity.passwordRequirements') }}</p>
            <ul class="list-disc list-inside space-y-1 text-surface-400">
              <li>{{ $t('userSecurity.requirement1') }}</li>
              <li>{{ $t('userSecurity.requirement2') }}</li>
              <li>{{ $t('userSecurity.requirement3') }}</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="mt-6 flex justify-end">
        <Button
          :label="$t('userSecurity.changePasswordButton')"
          @click="changePassword"
          :loading="loading"
          :disabled="loading"
          class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
          icon="pi pi-check"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
:deep(.p-password) {
  width: 100%;
}

:deep(.p-password-input) {
  width: 100%;
  /* Themeable so the field follows light/dark mode instead of a fixed dark gray. */
  background-color: rgb(var(--color-surface-800)) !important;
}
</style>
