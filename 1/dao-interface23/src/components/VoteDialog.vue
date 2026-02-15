<template>
  <v-dialog v-model="dialog" max-width="500" persistent>
    <v-card>
      <v-card-title class="text-h5 pa-4">
        <v-icon icon="mdi-vote" color="primary" class="mr-2" />
        Проголосовать
      </v-card-title>

      <v-card-text>
        <v-form ref="form" v-model="isValid">
          <!-- Vote Option -->
          <v-radio-group
            v-model="formData.option"
            label="Ваш голос"
            :rules="[v => v !== null || 'Выберите вариант']"
            required
          >
            <v-radio
              label="За"
              :value="1"
              color="success"
            >
              <template v-slot:label>
                <v-icon icon="mdi-thumb-up" color="success" class="mr-2" />
                За
              </template>
            </v-radio>
            <v-radio
              label="Против"
              :value="2"
              color="error"
            >
              <template v-slot:label>
                <v-icon icon="mdi-thumb-down" color="error" class="mr-2" />
                Против
              </template>
            </v-radio>
          </v-radio-group>

          <!-- Token Amount -->
          <v-text-field
            v-model="formData.tokenAmount"
            label="Количество PROFI токенов"
            variant="outlined"
            type="number"
            min="3"
            step="3"
            :suffix="`PROFI (макс: ${maxTokens})`"
            hint="Минимум 3 PROFI = 1 голос"
            persistent-hint
            :rules="[
              v => !!v || 'Введите количество токенов',
              v => parseFloat(v) >= 3 || 'Минимум 3 PROFI',
              v => parseFloat(v) <= parseFloat(maxTokens) || 'Недостаточно токенов'
            ]"
            required
          />

          <!-- Vote Power Info -->
          <v-alert type="info" variant="tonal" class="mt-4">
            <div class="text-caption">
              <strong>Сила вашего голоса:</strong> {{ votePower }} голосов
            </div>
            <div class="text-caption">
              <strong>Курс:</strong> 3 PROFI = 1 голос
            </div>
          </v-alert>

          <!-- Warning -->
          <v-alert type="warning" variant="tonal" class="mt-2">
            <div class="text-caption">
              Токены будут заблокированы на контракте до завершения голосования.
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
          Проголосовать
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { VoteOption } from '@/types'

const props = defineProps<{
  modelValue: boolean
  maxTokens: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: {
    option: VoteOption
    tokenAmount: string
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
  option: null as VoteOption | null,
  tokenAmount: ''
})

const votePower = computed(() => {
  if (!formData.value.tokenAmount) return 0
  return Math.floor(parseFloat(formData.value.tokenAmount) / 3)
})

watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    resetForm()
  }
})

const resetForm = () => {
  formData.value = {
    option: null,
    tokenAmount: ''
  }
  form.value?.resetValidation()
}

const close = () => {
  dialog.value = false
}

const submit = async () => {
  if (!isValid.value || formData.value.option === null) return

  isSubmitting.value = true
  
  emit('submit', {
    option: formData.value.option,
    tokenAmount: formData.value.tokenAmount
  })
  
  isSubmitting.value = false
  close()
}
</script>
