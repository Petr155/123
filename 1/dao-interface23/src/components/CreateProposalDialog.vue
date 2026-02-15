<template>
  <v-dialog v-model="dialog" max-width="600" persistent>
    <v-card>
      <v-card-title class="text-h5 pa-4">
        <v-icon icon="mdi-plus-circle" color="primary" class="mr-2" />
        Создать предложение
      </v-card-title>

      <v-card-text>
        <v-form ref="form" v-model="isValid">
          <!-- Proposal Type -->
          <v-select
            v-model="formData.proposalType"
            :items="proposalTypes"
            label="Тип предложения"
            variant="outlined"
            :rules="[v => v !== null || 'Выберите тип предложения']"
            required
          />

          <!-- Description -->
          <v-textarea
            v-model="formData.description"
            label="Описание предложения"
            variant="outlined"
            rows="3"
            :rules="[v => !!v || 'Введите описание']"
            required
          />

          <!-- Target Address -->
          <v-text-field
            v-model="formData.targetAddress"
            label="Целевой адрес"
            variant="outlined"
            placeholder="0x..."
            :rules="[
              v => !!v || 'Введите адрес',
              v => /^0x[a-fA-F0-9]{40}$/.test(v) || 'Неверный формат адреса'
            ]"
            required
          />

          <!-- Amount (for investment types) -->
          <v-text-field
            v-if="showAmountField"
            v-model="formData.amount"
            label="Сумма (ETH)"
            variant="outlined"
            type="number"
            min="0"
            step="0.001"
            suffix="ETH"
            :rules="[
              v => !!v || 'Введите сумму',
              v => parseFloat(v) > 0 || 'Сумма должна быть больше 0'
            ]"
            required
          />

          <!-- Info alert -->
          <v-alert
            v-if="formData.proposalType !== null"
            type="info"
            variant="tonal"
            class="mt-4"
          >
            <div class="text-caption">
              <strong>Допустимые типы кворума:</strong>
              {{ allowedQuorumTypes }}
            </div>
          </v-alert>
        </v-form>
      </v-card-text>

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          variant="text"
          @click="close"
          :disabled="isSubmitting"
        >
          Отмена
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          :loading="isSubmitting"
          :disabled="!isValid"
          @click="submit"
        >
          Создать
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { ProposalType } from '@/types'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: {
    proposalType: ProposalType
    description: string
    targetAddress: string
    amount: string
  }]
}>()

const dialog = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const form = ref<any>(null)
const isValid = ref(false)
const isSubmitting = ref(false)

const formData = ref({
  proposalType: null as ProposalType | null,
  description: '',
  targetAddress: '',
  amount: ''
})

const proposalTypes = [
  { title: 'Инвестирование в новый стартап (A)', value: 0 },
  { title: 'Добавление инвестиций (B)', value: 1 },
  { title: 'Добавление участника (C)', value: 2 },
  { title: 'Исключение участника (D)', value: 3 },
  { title: 'Управление PROFI токеном (E)', value: 4 },
  { title: 'Управление RTK токеном (F)', value: 5 }
]

const showAmountField = computed(() => {
  return formData.value.proposalType !== null && formData.value.proposalType <= 1
})

const allowedQuorumTypes = computed(() => {
  if (formData.value.proposalType === null) return ''
  
  // Types A, B - only WeightedVotes
  if (formData.value.proposalType <= 1) {
    return 'Только "Голоса по весу"'
  }
  // Types C, D, E, F - SimpleMajority or SuperMajority
  return '"Простое большинство" или "Супер большинство"'
})

watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    resetForm()
  }
})

const resetForm = () => {
  formData.value = {
    proposalType: null,
    description: '',
    targetAddress: '',
    amount: ''
  }
  form.value?.resetValidation()
}

const close = () => {
  dialog.value = false
}

const submit = async () => {
  if (!isValid.value || formData.value.proposalType === null) return

  isSubmitting.value = true
  
  emit('submit', {
    proposalType: formData.value.proposalType,
    description: formData.value.description,
    targetAddress: formData.value.targetAddress,
    amount: formData.value.amount || '0'
  })
  
  isSubmitting.value = false
  close()
}
</script>
