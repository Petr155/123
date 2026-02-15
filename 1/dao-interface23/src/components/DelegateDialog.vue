<template>
  <v-dialog v-model="dialog" max-width="500" persistent>
    <v-card>
      <v-card-title class="text-h5 pa-4">
        <v-icon icon="mdi-handshake" color="success" class="mr-2" />
        Делегировать голос
      </v-card-title>

      <v-card-text>
        <v-form ref="form" v-model="isValid">
          <!-- Delegatee Selection -->
          <v-select
            v-model="formData.delegatee"
            :items="memberItems"
            label="Выберите делегата"
            variant="outlined"
            :rules="[v => !!v || 'Выберите делегата']"
            required
          >
            <template v-slot:item="{ props, item }">
              <v-list-item v-bind="props">
                <template v-slot:prepend>
                  <v-avatar size="32" color="primary">
                    <v-icon icon="mdi-account" size="small" />
                  </v-avatar>
                </template>
                <v-list-item-title>{{ item.title }}</v-list-item-title>
                <v-list-item-subtitle>{{ item.value }}</v-list-item-subtitle>
              </v-list-item>
            </template>
          </v-select>

          <!-- RTK Amount -->
          <v-text-field
            v-model="formData.rtkAmount"
            label="Количество RTK токенов"
            variant="outlined"
            type="number"
            min="6"
            step="1"
            :suffix="`RTK (макс: ${maxRtk})`"
            hint="Минимум 6 RTK = 3 PROFI = 1 голос (при курсе 1/2)"
            persistent-hint
            :rules="[
              v => !!v || 'Введите количество токенов',
              v => parseFloat(v) > 0 || 'Количество должно быть больше 0',
              v => parseFloat(v) <= parseFloat(maxRtk) || 'Недостаточно токенов'
            ]"
            required
          />

          <!-- Conversion Info -->
          <v-alert type="info" variant="tonal" class="mt-4">
            <div class="text-caption">
              <strong>Конвертация RTK в PROFI:</strong> {{ convertedProfi }} PROFI
            </div>
            <div class="text-caption">
              <strong>Сила голоса:</strong> {{ votePower }} голосов
            </div>
            <div class="text-caption">
              <strong>Текущий курс:</strong> 1 RTK = 0.5 PROFI
            </div>
          </v-alert>

          <!-- Warning -->
          <v-alert type="warning" variant="tonal" class="mt-2">
            <div class="text-caption">
              RTK токены будут списаны и делегированный голос автоматически добавлен за вариант "Да".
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
          Делегировать
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const props = defineProps<{
  modelValue: boolean
  members: string[]
  maxRtk: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [data: {
    delegatee: string
    rtkAmount: string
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
  delegatee: '',
  rtkAmount: ''
})

const memberItems = computed(() => {
  return props.members.map(addr => ({
    title: `${addr.slice(0, 6)}...${addr.slice(-4)}`,
    value: addr
  }))
})

const convertedProfi = computed(() => {
  if (!formData.value.rtkAmount) return '0'
  // 1 RTK = 0.5 PROFI
  return (parseFloat(formData.value.rtkAmount) * 0.5).toFixed(4)
})

const votePower = computed(() => {
  if (!formData.value.rtkAmount) return 0
  // 1 RTK = 0.5 PROFI, 3 PROFI = 1 vote
  return Math.floor(parseFloat(formData.value.rtkAmount) * 0.5 / 3)
})

watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    resetForm()
  }
})

const resetForm = () => {
  formData.value = {
    delegatee: '',
    rtkAmount: ''
  }
  form.value?.resetValidation()
}

const close = () => {
  dialog.value = false
}

const submit = async () => {
  if (!isValid.value) return

  isSubmitting.value = true
  
  emit('submit', {
    delegatee: formData.value.delegatee,
    rtkAmount: formData.value.rtkAmount
  })
  
  isSubmitting.value = false
  close()
}
</script>
