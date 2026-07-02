<script setup>
import InputSwitch from 'primevue/inputswitch'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import { ref } from 'vue'

const notificationSettings = ref({
  trading: {
    email: true,
    push: true,
    sms: false,
  },
  account: {
    email: true,
    push: true,
    sms: true,
  },
  marketing: {
    email: false,
    push: false,
    sms: false,
  },
  security: {
    email: true,
    push: true,
    sms: true,
  },
  updates: {
    email: true,
    push: false,
    sms: false,
  },
})

const saveSettings = () => {
  console.log('Saving notification settings:', notificationSettings.value)
  // Add API call logic here
}

const disableAll = () => {
  Object.keys(notificationSettings.value).forEach(category => {
    notificationSettings.value[category] = {
      email: false,
      push: false,
      sms: false,
    }
  })
}

const enableAll = () => {
  Object.keys(notificationSettings.value).forEach(category => {
    notificationSettings.value[category] = {
      email: true,
      push: true,
      sms: true,
    }
  })
}
</script>

<template>
  <div class="w-full">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-3xl font-bold">Notification Preferences</h1>
      <div class="flex gap-2">
        <Button
          label="Enable All"
          @click="enableAll"
          class="p-button-sm p-button-text text-primary-400"
        />
        <Button
          label="Disable All"
          @click="disableAll"
          class="p-button-sm p-button-text text-red-400"
        />
      </div>
    </div>

    <section class="mb-8 p-6 bg-surface-700/50 rounded-lg">
      <p class="text-surface-400 text-sm mb-6">
        Choose how you want to receive notifications for different types of activities on your account.
      </p>

      <!-- Trading Notifications -->
      <div class="mb-6">
        <h3 class="text-lg font-semibold mb-3 flex items-center">
          <i class="pi pi-chart-line mr-2 text-primary-400"></i>
          Trading Notifications
        </h3>
        <p class="text-sm text-surface-400 mb-4">
          Alerts about trades, orders, market changes, and portfolio updates.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-envelope mr-2 text-surface-400"></i>
              <span>Email</span>
            </div>
            <InputSwitch v-model="notificationSettings.trading.email" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-bell mr-2 text-surface-400"></i>
              <span>Push</span>
            </div>
            <InputSwitch v-model="notificationSettings.trading.push" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-mobile mr-2 text-surface-400"></i>
              <span>SMS</span>
            </div>
            <InputSwitch v-model="notificationSettings.trading.sms" />
          </div>
        </div>
      </div>

      <Divider />

      <!-- Account Activity -->
      <div class="mb-6">
        <h3 class="text-lg font-semibold mb-3 flex items-center">
          <i class="pi pi-user mr-2 text-green-400"></i>
          Account Activity
        </h3>
        <p class="text-sm text-surface-400 mb-4">
          Updates about your account settings, profile changes, and password resets.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-envelope mr-2 text-surface-400"></i>
              <span>Email</span>
            </div>
            <InputSwitch v-model="notificationSettings.account.email" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-bell mr-2 text-surface-400"></i>
              <span>Push</span>
            </div>
            <InputSwitch v-model="notificationSettings.account.push" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-mobile mr-2 text-surface-400"></i>
              <span>SMS</span>
            </div>
            <InputSwitch v-model="notificationSettings.account.sms" />
          </div>
        </div>
      </div>

      <Divider />

      <!-- Security Alerts -->
      <div class="mb-6">
        <h3 class="text-lg font-semibold mb-3 flex items-center">
          <i class="pi pi-shield mr-2 text-yellow-400"></i>
          Security Alerts
        </h3>
        <p class="text-sm text-surface-400 mb-4">
          Important security notifications about login attempts and account access.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-envelope mr-2 text-surface-400"></i>
              <span>Email</span>
            </div>
            <InputSwitch v-model="notificationSettings.security.email" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-bell mr-2 text-surface-400"></i>
              <span>Push</span>
            </div>
            <InputSwitch v-model="notificationSettings.security.push" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-mobile mr-2 text-surface-400"></i>
              <span>SMS</span>
            </div>
            <InputSwitch v-model="notificationSettings.security.sms" />
          </div>
        </div>
      </div>

      <Divider />

      <!-- Marketing Communications -->
      <div class="mb-6">
        <h3 class="text-lg font-semibold mb-3 flex items-center">
          <i class="pi pi-megaphone mr-2 text-primary-400"></i>
          Marketing Communications
        </h3>
        <p class="text-sm text-surface-400 mb-4">
          Promotional offers, newsletters, and product updates.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-envelope mr-2 text-surface-400"></i>
              <span>Email</span>
            </div>
            <InputSwitch v-model="notificationSettings.marketing.email" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-bell mr-2 text-surface-400"></i>
              <span>Push</span>
            </div>
            <InputSwitch v-model="notificationSettings.marketing.push" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-mobile mr-2 text-surface-400"></i>
              <span>SMS</span>
            </div>
            <InputSwitch v-model="notificationSettings.marketing.sms" />
          </div>
        </div>
      </div>

      <Divider />

      <!-- Platform Updates -->
      <div class="mb-6">
        <h3 class="text-lg font-semibold mb-3 flex items-center">
          <i class="pi pi-sync mr-2 text-primary-400"></i>
          Platform Updates
        </h3>
        <p class="text-sm text-surface-400 mb-4">
          New features, maintenance notifications, and system updates.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-envelope mr-2 text-surface-400"></i>
              <span>Email</span>
            </div>
            <InputSwitch v-model="notificationSettings.updates.email" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-bell mr-2 text-surface-400"></i>
              <span>Push</span>
            </div>
            <InputSwitch v-model="notificationSettings.updates.push" />
          </div>
          <div class="flex items-center justify-between p-3 bg-surface-800/50 rounded">
            <div class="flex items-center">
              <i class="pi pi-mobile mr-2 text-surface-400"></i>
              <span>SMS</span>
            </div>
            <InputSwitch v-model="notificationSettings.updates.sms" />
          </div>
        </div>
      </div>
    </section>

    <div class="flex justify-end pt-4 border-t border-surface-700">
      <Button
        label="Save Preferences"
        @click="saveSettings"
        class="bg-primary-600 hover:bg-primary-700 text-on-primary font-semibold"
        icon="pi pi-check"
      />
    </div>
  </div>
</template>

<style scoped>
:deep(.p-divider) {
  border-color: #4b5563;
}
</style>
