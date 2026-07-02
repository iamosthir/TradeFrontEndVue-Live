<script setup>
import { ref, computed } from 'vue'
import Card from 'primevue/card'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import { useToast } from 'primevue/usetoast'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const toast = useToast()
const authStore = useAuthStore()

// Get user data
const user = computed(() => authStore.user)

// Dialog visibility states
const bankDialogVisible = ref(false)
const usdtDialogVisible = ref(false)
const paypalDialogVisible = ref(false)
const visaDialogVisible = ref(false)
const whisDialogVisible = ref(false)

// Loading states
const bankLoading = ref(false)
const usdtLoading = ref(false)
const paypalLoading = ref(false)
const visaLoading = ref(false)
const whisLoading = ref(false)

// Form data
const bankForm = ref({
  bank_name: '',
  account_name: '',
  account_no: '',
  bank_address: '',
  bank_swift_code: '',
})

const usdtForm = ref({
  btc_address: '',
  eth_address: '',
  ltc_address: '',
  usdt_address: '',
})

const paypalForm = ref({
  paypal_email: '',
})

const visaForm = ref({
  visa_card: '',
})

const whisForm = ref({
  whis_user: '',
  whis_phone: '',
})

// Open edit dialogs and populate with existing data
const openBankDialog = () => {
  bankForm.value = {
    bank_name: user.value?.bank_name || '',
    account_name: user.value?.account_name || '',
    account_no: user.value?.account_no || '',
    bank_address: user.value?.bank_address || '',
    bank_swift_code: user.value?.bank_swift_code || '',
  }
  bankDialogVisible.value = true
}

const openUsdtDialog = () => {
  usdtForm.value = {
    btc_address: user.value?.btc_address || '',
    eth_address: user.value?.eth_address || '',
    ltc_address: user.value?.ltc_address || '',
    usdt_address: user.value?.usdt_address || '',
  }
  usdtDialogVisible.value = true
}

const openPaypalDialog = () => {
  paypalForm.value = {
    paypal_email: user.value?.paypal_email || '',
  }
  paypalDialogVisible.value = true
}

const openVisaDialog = () => {
  visaForm.value = {
    visa_card: user.value?.visa_card || '',
  }
  visaDialogVisible.value = true
}

const openWhisDialog = () => {
  whisForm.value = {
    whis_user: user.value?.whis_user || '',
    whis_phone: user.value?.whis_phone || '',
  }
  whisDialogVisible.value = true
}

// Update functions
const updateBankInfo = async () => {
  bankLoading.value = true

  try {
    const resp = await window.API.post('/updateacct', {
      id: user.value.id,
      ...bankForm.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('userPayment.error'),
        detail: data.message || t('userPayment.failedUpdateBank'),
        life: 4000,
      })
    } else {
      // Update local user data
      authStore.user = { ...user.value, ...bankForm.value }
      localStorage.setItem('user', JSON.stringify(authStore.user))

      toast.add({
        severity: 'success',
        summary: t('userPayment.success'),
        detail: data.message || t('userPayment.bankUpdatedSuccess'),
        life: 3000,
      })
      bankDialogVisible.value = false
    }
  } catch (e) {
    console.error('Bank update error:', e)
    toast.add({
      severity: 'error',
      summary: t('userPayment.error'),
      detail: e.response?.data?.message || t('userPayment.errorUpdatingBank'),
      life: 4000,
    })
  } finally {
    bankLoading.value = false
  }
}

const updateUsdtInfo = async () => {
  usdtLoading.value = true

  try {
    const resp = await window.API.post('/updateacct', {
      id: user.value.id,
      ...usdtForm.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('userPayment.error'),
        detail: data.message || t('userPayment.failedUpdateCrypto'),
        life: 4000,
      })
    } else {
      // Update local user data
      authStore.user = { ...user.value, ...usdtForm.value }
      localStorage.setItem('user', JSON.stringify(authStore.user))

      toast.add({
        severity: 'success',
        summary: t('userPayment.success'),
        detail: data.message || t('userPayment.cryptoUpdatedSuccess'),
        life: 3000,
      })
      usdtDialogVisible.value = false
    }
  } catch (e) {
    console.error('USDT update error:', e)
    toast.add({
      severity: 'error',
      summary: t('userPayment.error'),
      detail: e.response?.data?.message || t('userPayment.errorUpdatingCrypto'),
      life: 4000,
    })
  } finally {
    usdtLoading.value = false
  }
}

const updatePaypalInfo = async () => {
  paypalLoading.value = true

  try {
    const resp = await window.API.post('/updateacct', {
      id: user.value.id,
      ...paypalForm.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('userPayment.error'),
        detail: data.message || t('userPayment.failedUpdatePaypal'),
        life: 4000,
      })
    } else {
      // Update local user data
      authStore.user = { ...user.value, ...paypalForm.value }
      localStorage.setItem('user', JSON.stringify(authStore.user))

      toast.add({
        severity: 'success',
        summary: t('userPayment.success'),
        detail: data.message || t('userPayment.paypalUpdatedSuccess'),
        life: 3000,
      })
      paypalDialogVisible.value = false
    }
  } catch (e) {
    console.error('PayPal update error:', e)
    toast.add({
      severity: 'error',
      summary: t('userPayment.error'),
      detail: e.response?.data?.message || t('userPayment.errorUpdatingPaypal'),
      life: 4000,
    })
  } finally {
    paypalLoading.value = false
  }
}

const updateVisaInfo = async () => {
  visaLoading.value = true

  try {
    const resp = await window.API.post('/updateacct', {
      id: user.value.id,
      ...visaForm.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('userPayment.error'),
        detail: data.message || t('userPayment.failedUpdateCard'),
        life: 4000,
      })
    } else {
      // Update local user data
      authStore.user = { ...user.value, ...visaForm.value }
      localStorage.setItem('user', JSON.stringify(authStore.user))

      toast.add({
        severity: 'success',
        summary: t('userPayment.success'),
        detail: data.message || t('userPayment.cardUpdatedSuccess'),
        life: 3000,
      })
      visaDialogVisible.value = false
    }
  } catch (e) {
    console.error('Visa update error:', e)
    toast.add({
      severity: 'error',
      summary: t('userPayment.error'),
      detail: e.response?.data?.message || t('userPayment.errorUpdatingCard'),
      life: 4000,
    })
  } finally {
    visaLoading.value = false
  }
}

const updateWhisInfo = async () => {
  whisLoading.value = true

  try {
    const resp = await window.API.post('/updateacct', {
      id: user.value.id,
      ...whisForm.value,
    })

    const data = resp.data

    if (data.status === 'failed') {
      toast.add({
        severity: 'error',
        summary: t('userPayment.error'),
        detail: data.message || t('userPayment.failedUpdateWhis'),
        life: 4000,
      })
    } else {
      // Update local user data
      authStore.user = { ...user.value, ...whisForm.value }
      localStorage.setItem('user', JSON.stringify(authStore.user))

      toast.add({
        severity: 'success',
        summary: t('userPayment.success'),
        detail: data.message || t('userPayment.whisUpdatedSuccess'),
        life: 3000,
      })
      whisDialogVisible.value = false
    }
  } catch (e) {
    console.error('Whis Money update error:', e)
    toast.add({
      severity: 'error',
      summary: t('userPayment.error'),
      detail: e.response?.data?.message || t('userPayment.errorUpdatingWhis'),
      life: 4000,
    })
  } finally {
    whisLoading.value = false
  }
}
</script>

<template>
  <div class="w-full">
    <h1 class="text-3xl font-bold mb-8">{{ $t('userPayment.title') }}</h1>

    <section class="mb-8">
      <h2 class="text-xl font-semibold mb-4">{{ $t('userPayment.configureMethod') }}</h2>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Bank Transfer Card -->
        <Card
          class="bg-surface-700/50 border-2 border-surface-600 hover:border-primary-500 transition-colors"
        >
          <template #content>
            <div class="flex justify-between items-start">
              <div class="flex items-start gap-4 flex-1">
                <i class="pi pi-building text-4xl text-primary-400"></i>
                <div class="flex-1">
                  <h3 class="text-xl font-semibold mb-2">{{ $t('userPayment.bankTransfer') }}</h3>
                  <div class="space-y-1 text-sm text-surface-300">
                    <p v-if="user?.bank_name">
                      <span class="text-surface-400">{{ $t('userPayment.bank') }}:</span>
                      {{ user.bank_name }}
                    </p>
                    <p v-if="user?.account_name">
                      <span class="text-surface-400">{{ $t('userPayment.account') }}:</span>
                      {{ user.account_name }}
                    </p>
                    <p v-if="user?.account_no">
                      <span class="text-surface-400">{{ $t('userPayment.number') }}:</span>
                      {{ user.account_no }}
                    </p>
                    <p v-if="!user?.bank_name && !user?.account_name" class="text-surface-500 italic">
                      {{ $t('userPayment.notConfigured') }}
                    </p>
                  </div>
                </div>
              </div>
              <Button
                icon="pi pi-pencil"
                @click="openBankDialog"
                text
                rounded
                class="p-button-sm text-surface-400 hover:text-white"
              />
            </div>
          </template>
        </Card>

        <!-- USDT/Crypto Card -->
        <Card
          class="bg-surface-700/50 border-2 border-surface-600 hover:border-primary-500 transition-colors"
        >
          <template #content>
            <div class="flex justify-between items-start">
              <div class="flex items-start gap-4 flex-1">
                <i class="pi pi-wallet text-4xl text-green-400"></i>
                <div class="flex-1">
                  <h3 class="text-xl font-semibold mb-2">{{ $t('userPayment.crypto') }}</h3>
                  <div class="space-y-1 text-sm text-surface-300">
                    <p v-if="user?.usdt_address" class="truncate">
                      <span class="text-surface-400">USDT:</span>
                      {{ user.usdt_address.substring(0, 20) }}...
                    </p>
                    <p v-if="user?.btc_address" class="truncate">
                      <span class="text-surface-400">BTC:</span>
                      {{ user.btc_address.substring(0, 20) }}...
                    </p>
                    <p v-if="user?.eth_address" class="truncate">
                      <span class="text-surface-400">ETH:</span>
                      {{ user.eth_address.substring(0, 20) }}...
                    </p>
                    <p v-if="user?.ltc_address" class="truncate">
                      <span class="text-surface-400">LTC:</span>
                      {{ user.ltc_address.substring(0, 20) }}...
                    </p>
                    <p
                      v-if="
                        !user?.usdt_address &&
                        !user?.btc_address &&
                        !user?.eth_address &&
                        !user?.ltc_address
                      "
                      class="text-surface-500 italic"
                    >
                      {{ $t('userPayment.notConfigured') }}
                    </p>
                  </div>
                </div>
              </div>
              <Button
                icon="pi pi-pencil"
                @click="openUsdtDialog"
                text
                rounded
                class="p-button-sm text-surface-400 hover:text-white"
              />
            </div>
          </template>
        </Card>

        <!-- PayPal Card -->
        <Card
          class="bg-surface-700/50 border-2 border-surface-600 hover:border-primary-500 transition-colors"
        >
          <template #content>
            <div class="flex justify-between items-start">
              <div class="flex items-start gap-4 flex-1">
                <i class="pi pi-paypal text-4xl text-primary-400"></i>
                <div class="flex-1">
                  <h3 class="text-xl font-semibold mb-2">PayPal</h3>
                  <div class="space-y-1 text-sm text-surface-300">
                    <p v-if="user?.paypal_email">
                      <span class="text-surface-400">{{ $t('userPayment.email') }}:</span>
                      {{ user.paypal_email }}
                    </p>
                    <p v-if="!user?.paypal_email" class="text-surface-500 italic">
                      {{ $t('userPayment.notConfigured') }}
                    </p>
                  </div>
                </div>
              </div>
              <Button
                icon="pi pi-pencil"
                @click="openPaypalDialog"
                text
                rounded
                class="p-button-sm text-surface-400 hover:text-white"
              />
            </div>
          </template>
        </Card>

        <!-- Visa/Mastercard Card -->
        <Card
          class="bg-surface-700/50 border-2 border-surface-600 hover:border-orange-500 transition-colors"
        >
          <template #content>
            <div class="flex justify-between items-start">
              <div class="flex items-start gap-4 flex-1">
                <i class="pi pi-credit-card text-4xl text-orange-400"></i>
                <div class="flex-1">
                  <h3 class="text-xl font-semibold mb-2">{{ $t('userPayment.card') }}</h3>
                  <div class="space-y-1 text-sm text-surface-300">
                    <p v-if="user?.visa_card">
                      <span class="text-surface-400">{{ $t('userPayment.cardLabel') }}:</span> ****
                      **** ****
                      {{ user.visa_card.slice(-4) }}
                    </p>
                    <p v-if="!user?.visa_card" class="text-surface-500 italic">
                      {{ $t('userPayment.notConfigured') }}
                    </p>
                  </div>
                </div>
              </div>
              <Button
                icon="pi pi-pencil"
                @click="openVisaDialog"
                text
                rounded
                class="p-button-sm text-surface-400 hover:text-white"
              />
            </div>
          </template>
        </Card>

        <!-- Whis Money Card -->
        <Card
          class="bg-surface-700/50 border-2 border-surface-600 hover:border-yellow-500 transition-colors"
        >
          <template #content>
            <div class="flex justify-between items-start">
              <div class="flex items-start gap-4 flex-1">
                <i class="pi pi-money-bill text-4xl text-yellow-400"></i>
                <div class="flex-1">
                  <h3 class="text-xl font-semibold mb-2">{{ $t('userPayment.whis') }}</h3>
                  <div class="space-y-1 text-sm text-surface-300">
                    <p v-if="user?.whis_user">
                      <span class="text-surface-400">{{ $t('userPayment.whisUser') }}:</span>
                      {{ user.whis_user }}
                    </p>
                    <p v-if="user?.whis_phone">
                      <span class="text-surface-400">{{ $t('userPayment.whisPhone') }}:</span>
                      {{ user.whis_phone }}
                    </p>
                    <p v-if="!user?.whis_user && !user?.whis_phone" class="text-surface-500 italic">
                      {{ $t('userPayment.notConfigured') }}
                    </p>
                  </div>
                </div>
              </div>
              <Button
                icon="pi pi-pencil"
                @click="openWhisDialog"
                text
                rounded
                class="p-button-sm text-surface-400 hover:text-white"
              />
            </div>
          </template>
        </Card>
      </div>

      <!-- Info Box -->
      <div class="mt-6 p-4 bg-primary-900/20 border border-primary-500/50 rounded-lg">
        <div class="flex items-start">
          <i class="pi pi-info-circle text-primary-400 mr-3 mt-1"></i>
          <div class="text-sm text-surface-300">
            <p class="font-medium mb-1">{{ $t('userPayment.importantInfo') }}</p>
            <ul class="list-disc list-inside space-y-1 text-surface-400">
              <li>{{ $t('userPayment.info1') }}</li>
              <li>{{ $t('userPayment.info2') }}</li>
              <li>{{ $t('userPayment.info3') }}</li>
              <li>{{ $t('userPayment.info4') }}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- Bank Transfer Dialog -->
    <Dialog
      v-model:visible="bankDialogVisible"
      modal
      :header="$t('userPayment.bankTransferInfo')"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800 text-white' },
      }"
    >
      <div class="space-y-4 py-4">
        <div>
          <label for="bank_name" class="block text-sm font-medium mb-2">{{
            $t('userPayment.bankName')
          }}</label>
          <InputText
            id="bank_name"
            v-model="bankForm.bank_name"
            :placeholder="$t('userPayment.enterBankName')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="account_name" class="block text-sm font-medium mb-2">{{
            $t('userPayment.accountName')
          }}</label>
          <InputText
            id="account_name"
            v-model="bankForm.account_name"
            :placeholder="$t('userPayment.enterAccountName')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="account_no" class="block text-sm font-medium mb-2">{{
            $t('userPayment.accountNumber')
          }}</label>
          <InputText
            id="account_no"
            v-model="bankForm.account_no"
            :placeholder="$t('userPayment.enterAccountNumber')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="bank_address" class="block text-sm font-medium mb-2">{{
            $t('userPayment.bankAddress')
          }}</label>
          <InputText
            id="bank_address"
            v-model="bankForm.bank_address"
            :placeholder="$t('userPayment.enterBankAddress')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="bank_swift_code" class="block text-sm font-medium mb-2">{{
            $t('userPayment.swiftCode')
          }}</label>
          <InputText
            id="bank_swift_code"
            v-model="bankForm.bank_swift_code"
            :placeholder="$t('userPayment.enterSwiftCode')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>
      </div>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <Button
            :label="$t('common.cancel')"
            @click="bankDialogVisible = false"
            text
            class="p-button-secondary"
          />
          <Button
            :label="$t('common.save')"
            @click="updateBankInfo"
            :loading="bankLoading"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary"
            icon="pi pi-check"
          />
        </div>
      </template>
    </Dialog>

    <!-- USDT/Crypto Dialog -->
    <Dialog
      v-model:visible="usdtDialogVisible"
      modal
      :header="$t('userPayment.cryptoAddresses')"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800 text-white' },
      }"
    >
      <div class="space-y-4 py-4">
        <div>
          <label for="usdt_address" class="block text-sm font-medium mb-2">{{
            $t('userPayment.usdtAddress')
          }}</label>
          <InputText
            id="usdt_address"
            v-model="usdtForm.usdt_address"
            :placeholder="$t('userPayment.enterUsdtAddress')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="btc_address" class="block text-sm font-medium mb-2">{{
            $t('userPayment.btcAddress')
          }}</label>
          <InputText
            id="btc_address"
            v-model="usdtForm.btc_address"
            :placeholder="$t('userPayment.enterBtcAddress')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="eth_address" class="block text-sm font-medium mb-2">{{
            $t('userPayment.ethAddress')
          }}</label>
          <InputText
            id="eth_address"
            v-model="usdtForm.eth_address"
            :placeholder="$t('userPayment.enterEthAddress')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white p-3' },
            }"
          />
        </div>

        <div>
          <label for="ltc_address" class="block text-sm font-medium mb-2">{{
            $t('userPayment.ltcAddress')
          }}</label>
          <InputText
            id="ltc_address"
            v-model="usdtForm.ltc_address"
            :placeholder="$t('userPayment.enterLtcAddress')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>
      </div>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <Button
            :label="$t('common.cancel')"
            @click="usdtDialogVisible = false"
            text
            class="p-button-secondary"
          />
          <Button
            :label="$t('common.save')"
            @click="updateUsdtInfo"
            :loading="usdtLoading"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary"
            icon="pi pi-check"
          />
        </div>
      </template>
    </Dialog>

    <!-- PayPal Dialog -->
    <Dialog
      v-model:visible="paypalDialogVisible"
      modal
      :header="$t('userPayment.paypalInfo')"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800 text-white' },
      }"
    >
      <div class="space-y-4 py-4">
        <div>
          <label for="paypal_email" class="block text-sm font-medium mb-2">{{
            $t('userPayment.paypalEmail')
          }}</label>
          <InputText
            id="paypal_email"
            v-model="paypalForm.paypal_email"
            type="email"
            :placeholder="$t('userPayment.enterPaypalEmail')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>
      </div>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <Button
            :label="$t('common.cancel')"
            @click="paypalDialogVisible = false"
            text
            class="p-button-secondary"
          />
          <Button
            :label="$t('common.save')"
            @click="updatePaypalInfo"
            :loading="paypalLoading"
            class="bg-primary-600 hover:bg-primary-700 text-on-primary"
            icon="pi pi-check"
          />
        </div>
      </template>
    </Dialog>

    <!-- Visa/Mastercard Dialog -->
    <Dialog
      v-model:visible="visaDialogVisible"
      modal
      :header="$t('userPayment.cardInfo')"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800 text-white' },
      }"
    >
      <div class="space-y-4 py-4">
        <div>
          <label for="visa_card" class="block text-sm font-medium mb-2">{{
            $t('userPayment.cardNumber')
          }}</label>
          <InputText
            id="visa_card"
            v-model="visaForm.visa_card"
            :placeholder="$t('userPayment.enterCardNumber')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
          <p class="text-xs text-surface-400 mt-2">
            {{ $t('userPayment.cardNumberNote') }}
          </p>
        </div>
      </div>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <Button
            :label="$t('common.cancel')"
            @click="visaDialogVisible = false"
            text
            class="p-button-secondary"
          />
          <Button
            :label="$t('common.save')"
            @click="updateVisaInfo"
            :loading="visaLoading"
            class="bg-orange-600 hover:bg-orange-700 text-white"
            icon="pi pi-check"
          />
        </div>
      </template>
    </Dialog>

    <!-- Whis Money Dialog -->
    <Dialog
      v-model:visible="whisDialogVisible"
      modal
      :header="$t('userPayment.whisInfo')"
      :style="{ width: '600px' }"
      :pt="{
        root: { class: 'bg-surface-800 text-white' },
        header: { class: 'bg-surface-700 text-white border-b border-surface-600' },
        content: { class: 'bg-surface-800 text-white' },
      }"
    >
      <div class="space-y-4 py-4">
        <div>
          <label for="whis_user" class="block text-sm font-medium mb-2">{{
            $t('userPayment.whisUser')
          }}</label>
          <InputText
            id="whis_user"
            v-model="whisForm.whis_user"
            :placeholder="$t('userPayment.enterWhisUser')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>

        <div>
          <label for="whis_phone" class="block text-sm font-medium mb-2">{{
            $t('userPayment.whisPhone')
          }}</label>
          <InputText
            id="whis_phone"
            v-model="whisForm.whis_phone"
            :placeholder="$t('userPayment.enterWhisPhone')"
            class="w-full"
            :pt="{
              root: { class: 'bg-surface-900 border-surface-600 text-white w-full p-3' },
            }"
          />
        </div>
      </div>

      <template #footer>
        <div class="flex gap-3 justify-end">
          <Button
            :label="$t('common.cancel')"
            @click="whisDialogVisible = false"
            text
            class="p-button-secondary"
          />
          <Button
            :label="$t('common.save')"
            @click="updateWhisInfo"
            :loading="whisLoading"
            class="bg-yellow-600 hover:bg-yellow-700 text-white"
            icon="pi pi-check"
          />
        </div>
      </template>
    </Dialog>
  </div>
</template>

<style scoped>
:deep(.p-card-content) {
  padding: 1.5rem;
}
</style>
