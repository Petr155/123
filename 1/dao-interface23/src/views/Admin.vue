<template>
  <v-container>
    <!-- Header -->
    <v-row class="mb-6">
      <v-col cols="12">
        <h1 class="text-h4 font-weight-bold">
          <v-icon icon="mdi-shield-crown" color="warning" class="mr-2" />
          Управление
        </h1>
        <p class="text-body-1 text-grey mt-2">
          Административные функции для управления контрактами
        </p>
      </v-col>
    </v-row>

    <!-- Access Denied -->
    <v-row v-if="!web3Store.isOwner">
      <v-col cols="12">
        <v-alert type="error" variant="outlined">
          <v-icon icon="mdi-lock" size="32" class="mr-4" />
          <div>
            <div class="text-h6">Доступ запрещен</div>
            <div>Эта страница доступна только владельцу контрактов.</div>
          </div>
        </v-alert>
      </v-col>
    </v-row>

    <!-- Admin Functions -->
    <template v-else>
      <v-row>
        <!-- Mint PROFI -->
        <v-col cols="12" md="6">
          <v-card>
            <v-card-title>
              <v-icon icon="mdi-coin" color="primary" class="mr-2" />
              Выпустить PROFI
            </v-card-title>
            <v-card-text>
              <v-form ref="mintForm" v-model="mintFormValid">
                <v-text-field
                  v-model="mintData.address"
                  label="Адрес получателя"
                  variant="outlined"
                  placeholder="0x..."
                  :rules="[
                    v => !!v || 'Введите адрес',
                    v => /^0x[a-fA-F0-9]{40}$/.test(v) || 'Неверный формат адреса'
                  ]"
                  required
                />
                <v-text-field
                  v-model="mintData.amount"
                  label="Количество"
                  variant="outlined"
                  type="number"
                  min="0"
                  step="0.001"
                  suffix="PROFI"
                  :rules="[
                    v => !!v || 'Введите количество',
                    v => parseFloat(v) > 0 || 'Количество должно быть больше 0'
                  ]"
                  required
                />
              </v-form>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn
                color="primary"
                variant="elevated"
                :loading="isMinting"
                :disabled="!mintFormValid"
                @click="handleMint"
              >
                Выпустить
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>

        <!-- Set Conversion Rate -->
        <v-col cols="12" md="6">
          <v-card>
            <v-card-title>
              <v-icon icon="mdi-swap-horizontal" color="success" class="mr-2" />
              Изменить курс RTK/PROFI
            </v-card-title>
            <v-card-text>
              <v-form ref="rateForm" v-model="rateFormValid">
                <v-row>
                  <v-col cols="6">
                    <v-text-field
                      v-model="rateData.numerator"
                      label="Числитель"
                      variant="outlined"
                      type="number"
                      min="1"
                      :rules="[v => !!v || 'Введите числитель']"
                      required
                    />
                  </v-col>
                  <v-col cols="6">
                    <v-text-field
                      v-model="rateData.denominator"
                      label="Знаменатель"
                      variant="outlined"
                      type="number"
                      min="1"
                      :rules="[v => !!v || 'Введите знаменатель']"
                      required
                    />
                  </v-col>
                </v-row>
                <v-alert type="info" variant="tonal" class="mt-2">
                  <div class="text-caption">
                    Текущий курс: 1 RTK = {{ currentRate }} PROFI
                  </div>
                  <div class="text-caption">
                    Новый курс: 1 RTK = {{ newRate }} PROFI
                  </div>
                </v-alert>
              </v-form>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn
                color="success"
                variant="elevated"
                :loading="isSettingRate"
                :disabled="!rateFormValid"
                @click="handleSetRate"
              >
                Изменить курс
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>

        <!-- Withdraw ETH -->
        <v-col cols="12" md="6">
          <v-card>
            <v-card-title>
              <v-icon icon="mdi-currency-eth" color="info" class="mr-2" />
              Вывести ETH
            </v-card-title>
            <v-card-text>
              <p class="text-body-2 text-grey mb-4">
                Вывести все накопленные ETH с контракта RTK Token на адрес владельца.
              </p>
              <v-alert type="warning" variant="tonal">
                <div class="text-caption">
                  Внимание: Эта операция необратима. Все ETH будут переведены на ваш адрес.
                </div>
              </v-alert>
            </v-card-text>
            <v-card-actions>
              <v-spacer />
              <v-btn
                color="info"
                variant="elevated"
                :loading="isWithdrawing"
                @click="handleWithdraw"
              >
                Вывести ETH
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>

        <!-- Contract Info -->
        <v-col cols="12" md="6">
          <v-card>
            <v-card-title>
              <v-icon icon="mdi-information" color="secondary" class="mr-2" />
              Информация о контрактах
            </v-card-title>
            <v-card-text>
              <v-list density="compact">
                <v-list-item>
                  <template v-slot:prepend>
                    <v-icon icon="mdi-coin" color="primary" />
                  </template>
                  <v-list-item-title>PROFI Token</v-list-item-title>
                  <v-list-item-subtitle>
                    <v-chip size="small" variant="outlined">
                      {{ shortAddress(CONTRACT_ADDRESSES.PROFI_TOKEN) }}
                    </v-chip>
                  </v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <template v-slot:prepend>
                    <v-icon icon="mdi-currency-eur" color="success" />
                  </template>
                  <v-list-item-title>RTK Token</v-list-item-title>
                  <v-list-item-subtitle>
                    <v-chip size="small" variant="outlined">
                      {{ shortAddress(CONTRACT_ADDRESSES.RTK_TOKEN) }}
                    </v-chip>
                  </v-list-item-subtitle>
                </v-list-item>
                <v-list-item>
                  <template v-slot:prepend>
                    <v-icon icon="mdi-domain" color="info" />
                  </template>
                  <v-list-item-title>Venture DAO</v-list-item-title>
                  <v-list-item-subtitle>
                    <v-chip size="small" variant="outlined">
                      {{ shortAddress(CONTRACT_ADDRESSES.VENTURE_DAO) }}
                    </v-chip>
                  </v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useWeb3Store } from '@/stores/web3'
import { useDAOStore } from '@/stores/dao'
import { CONTRACT_ADDRESSES } from '@/config'
import { useToast } from 'vue-toastification'

const web3Store = useWeb3Store()
const daoStore = useDAOStore()
const toast = useToast()

// Mint form
const mintForm = ref<any>(null)
const mintFormValid = ref(false)
const isMinting = ref(false)
const mintData = ref({
  address: '',
  amount: ''
})

// Rate form
const rateForm = ref<any>(null)
const rateFormValid = ref(false)
const isSettingRate = ref(false)
const rateData = ref({
  numerator: '1',
  denominator: '2'
})
const currentRate = ref('0.5')

// Withdraw
const isWithdrawing = ref(false)

// Computed
const newRate = computed(() => {
  const num = parseFloat(rateData.value.numerator)
  const den = parseFloat(rateData.value.denominator)
  if (den === 0) return '0'
  return (num / den).toFixed(4)
})

// Methods
const shortAddress = (addr: string): string => {
  if (!addr || addr === '0x0000000000000000000000000000000000000000') return 'Не задан'
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const handleMint = async () => {
  if (!mintFormValid.value) return

  isMinting.value = true
  try {
    await daoStore.mintProfi(mintData.value.address, mintData.value.amount)
    toast.success('PROFI токены успешно выпущены!')
    mintData.value = { address: '', amount: '' }
    mintForm.value?.reset()
  } catch (error: any) {
    toast.error(error.message || 'Ошибка выпуска токенов')
  } finally {
    isMinting.value = false
  }
}

const handleSetRate = async () => {
  if (!rateFormValid.value) return

  isSettingRate.value = true
  try {
    await daoStore.setConversionRate(
      parseInt(rateData.value.numerator),
      parseInt(rateData.value.denominator)
    )
    toast.success('Курс конвертации успешно изменен!')
    await loadCurrentRate()
  } catch (error: any) {
    toast.error(error.message || 'Ошибка изменения курса')
  } finally {
    isSettingRate.value = false
  }
}

const handleWithdraw = async () => {
  if (!confirm('Вы уверены, что хотите вывести все ETH с контракта?')) return

  isWithdrawing.value = true
  try {
    await daoStore.withdrawETH()
    toast.success('ETH успешно выведены!')
  } catch (error: any) {
    toast.error(error.message || 'Ошибка вывода ETH')
  } finally {
    isWithdrawing.value = false
  }
}

const loadCurrentRate = async () => {
  if (!web3Store.rtkTokenContract) return

  try {
    const rate = await web3Store.rtkTokenContract.methods.getConversionRate().call()
    const num = Number(rate.numerator)
    const den = Number(rate.denominator)
    currentRate.value = den === 0 ? '0' : (num / den).toFixed(4)
    rateData.value.numerator = num.toString()
    rateData.value.denominator = den.toString()
  } catch (error) {
    console.error('Error loading conversion rate:', error)
  }
}

onMounted(async () => {
  await loadCurrentRate()
})
</script>
