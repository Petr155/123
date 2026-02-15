<template>
  <v-dialog v-model="dialog" max-width="500" persistent>
    <v-card>
      <v-card-title class="text-h5 pa-4">
        <v-icon icon="mdi-play-circle" color="success" class="mr-2" />
        Начать голосование
      </v-card-title>

      <v-card-text>
        <v-form ref="form" v-model="isValid">
          <!-- Duration -->
          <v-text-field
            v-model="formData.duration"
            label="Длительность голосования"
            variant="outlined"
            type="number"
            min="60"
            step="60"
            suffix="секунд"
            hint="Например: 300 секунд = 5 минут"
            persistent-hint
            :rules="[
              v => !!v || 'Введите длительность',
              v => parseInt(v) >= 60 || 'Минимум 60 секунд'
            ]"
            required
          />

          <!-- Quorum Type -->
          <v-select
            v-model="formData.quorumType"
            :items="availableQuorumTypes"
            label="Тип кворума"
            variant="outlined"
            :rules="[v => v !== null || 'Выберите тип кворума']"
            required
          />

          <!-- Priority -->
          <v-text-field
            v-model="formData.priority"
            label="Приоритет"
            variant="outlined"
            type="number"
            min="0"
            hint="Чем выше число, тем выше приоритет"
            persistent-hint
          />

          <!-- Info -->
          <v-alert type="info" variant="tonal" class="mt-4">
            <div class="text-caption">
              <strong>Выбранное предложение:</strong> #{{ proposalId }}
            </div>
            <div class="text-caption">
              <strong>Тип предложения:</strong> {{ proposalTypeLabel }}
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
          color="success"
          variant="elevated"
          :loading="isSubmitting"
          :disabled="!isValid"
          @click="submit"
        >
          Начать голосование
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { QuorumType, ProposalType } from '@/types'

const props = defineProps<{
  modelValue: boolean
  proposalId: number
  proposalType: ProposalType
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: {
    duration: number
    quorumType: QuorumType
    priority: number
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
  duration: '300',
  quorumType: null as QuorumType | null,
  priority: '0'
})

const allQuorumTypes = [
  { title: 'Простое большинство (50% + 1)', value: 0 },
  { title: 'Супер большинство (2/3)', value: 1 },
  { title: 'Голоса по весу', value: 2 }
]

const availableQuorumTypes = computed(() => {
  // For investment proposals (A, B) - only WeightedVotes
  if (props.proposalType <= 1) {
    return allQuorumTypes.filter(t => t.value === 2)
  }
  // For other proposals - SimpleMajority or SuperMajority
  return allQuorumTypes.filter(t => t.value <= 1)
})

const proposalTypeLabel = computed(() => {
  const labels: Record<number, string> = {
    0: 'Инвестирование (A)',
    1: 'Добавление (B)',
    2: 'Добавление участника (C)',
    3: 'Исключение участника (D)',
    4: 'Управление PROFI (E)',
    5: 'Управление RTK (F)'
  }
  return labels[props.proposalType] || 'Неизвестно'
})

watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    resetForm()
  }
})

watch(() => props.proposalType, () => {
  // Reset quorum type when proposal type changes
  formData.value.quorumType = null
})

const resetForm = () => {
  formData.value = {
    duration: '300',
    quorumType: availableQuorumTypes.value.length === 1 
      ? availableQuorumTypes.value[0].value 
      : null,
    priority: '0'
  }
  form.value?.resetValidation()
}

const close = () => {
  dialog.value = false
}

const submit = async () => {
  if (!isValid.value || formData.value.quorumType === null) return

  isSubmitting.value = true
  
  emit('submit', {
    duration: parseInt(formData.value.duration),
    quorumType: formData.value.quorumType,
    priority: parseInt(formData.value.priority)
  })
  
  isSubmitting.value = false
  close()
}
</script>
