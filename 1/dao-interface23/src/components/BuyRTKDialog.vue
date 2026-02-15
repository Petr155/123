<template>
  <v-dialog v-model="dialog" max-width="500" persistent>
    <v-card>
      <v-card-title class="text-h5 pa-4">
        <v-icon icon="mdi-currency-eth" color="success" class="mr-2" />
        Купить RTK токены
      </v-card-title>

      <v-card-text>
        <v-form ref="form" v-model="isValid">
          <!-- ETH Amount -->
          <v-text-field
            v-model="formData.ethAmount"
            label="Количество ETH"
            variant="outlined"
            type="number"
            min="0.001"
            step="0.001"
            suffix="ETH"
            hint="1 ETH = 1 RTK"
            persistent-hint
            :rules="[
              v => !!v || 'Введите количество ETH',
              v => parseFloat(v) > 0 || 'Количество должно быть больше 0',
              v => parseFloat(v) <= parseFloat(maxEth) || 'Недостаточно ETH'
            ]"
            required
          />

          <!-- RTK Amount Preview -->
          <v-alert type="info" variant="tonal" class="mt-4">
            <div class="text-caption">
              <strong>Вы получите:</strong> {{ rtkAmount }} RTK
            </div>
            <div class="text-caption">
              <strong>Курс:</strong> 1 ETH = 1 RTK
            </div>
          </v-alert>

          <!-- Balance Info -->
          <v-alert type="info" variant="tonal" class="mt-2">
            <div class="text-caption">
              <strong>Ваш баланс ETH:</strong> {{ maxEth }}
            </div>
          </v-alert>

          <!-- Warning -->
          <v-alert type="warning" variant="tonal" class="mt-2">
            <div class="text-caption">
              Убедитесь, что у вас достаточно ETH для покупки и оплаты газа.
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
          Купить RTK
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

const props = defineProps<{
  modelValue: boolean
  maxEth: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [ethAmount: string]
}>()

const dialog = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const form = ref<any>(null)
const isValid = ref(false)
const isSubmitting = ref(false)

const formData = ref({
  ethAmount: ''
})

const rtkAmount = computed(() => {
  if (!formData.value.ethAmount) return '0'
  return formData.value.ethAmount
})

watch(() => props.modelValue, (newVal) => {
  if (newVal) {
    resetForm()
  }
})

const resetForm = () => {
  formData.value = {
    ethAmount: ''
  }
  form.value?.resetValidation()
}

const close = () => {
  dialog.value = false
}

const submit = async () => {
  if (!isValid.value) return

  isSubmitting.value = true
  
  emit('submit', formData.value.ethAmount)
  
  isSubmitting.value = false
  close()
}
</script>
