<template>
  <div class="create-transfer">
    <el-page-header @back="$router.push('/transfers')" class="mb-3">
      <template #content>
        <span class="page-title">Создание перевода</span>
      </template>
    </el-page-header>
    
    <el-row :gutter="24">
      <el-col :xs="24" :lg="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>Параметры перевода</span>
            </div>
          </template>
          
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            size="large"
          >
            <el-form-item label="Адрес получателя" prop="receiver">
              <el-input
                v-model="form.receiver"
                placeholder="0x..."
                clearable
              >
                <template #append>
                  <el-button @click="pasteAddress">
                    <el-icon><Document /></el-icon>
                  </el-button>
                </template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="Сумма (WEST)" prop="amount">
              <el-input-number
                v-model="form.amount"
                :min="0.0001"
                :precision="4"
                :step="0.1"
                style="width: 100%"
                placeholder="0.00"
              />
            </el-form-item>
            
            <el-form-item label="Время жизни (дни)" prop="lifetimeDays">
              <el-slider
                v-model="form.lifetimeDays"
                :min="1"
                :max="30"
                show-stops
                show-input
              />
            </el-form-item>
            
            <!-- Предпросмотр -->
            <el-divider content-position="left">Предпросмотр</el-divider>
            
            <div class="preview">
              <div class="preview-item">
                <span>Сумма к списанию:</span>
                <span class="amount">{{ form.amount.toFixed(4) }} WEST</span>
              </div>
              <div class="preview-item">
                <span>Время жизни:</span>
                <span>{{ form.lifetimeDays }} дней</span>
              </div>
              <div class="preview-item">
                <span>Ваш баланс:</span>
                <span :class="hasEnoughBalance ? 'balance-ok' : 'balance-low'">
                  {{ userStore.formattedBalance }} WEST
                </span>
              </div>
            </div>
            
            <el-alert
              v-if="!hasEnoughBalance"
              title="Недостаточно средств"
              description="Пополните баланс для создания перевода"
              type="error"
              show-icon
              :closable="false"
              class="mt-2"
            />
            
            <el-alert
              v-if="transfersStore.error"
              :title="transfersStore.error"
              type="error"
              show-icon
              :closable="false"
              class="mt-2"
            />
            
            <el-form-item class="mt-3">
              <el-button
                type="primary"
                size="large"
                @click="handleSubmit"
                :loading="transfersStore.isLoading"
                :disabled="!hasEnoughBalance"
              >
                <el-icon class="mr-1"><Money /></el-icon>
                Создать перевод
              </el-button>
              <el-button size="large" @click="$router.push('/transfers')">
                Отмена
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="12">
        <el-card>
          <template #header>
            <span>Справка</span>
          </template>
          
          <div class="help-section">
            <h4>Как работают переводы</h4>
            <ol class="help-list">
              <li>Введите адрес получателя и сумму перевода</li>
              <li>Укажите время жизни перевода (1-30 дней)</li>
              <li>Средства будут заблокированы на вашем балансе</li>
              <li>Получатель может принять или отклонить перевод</li>
              <li>Вы можете отменить перевод до его принятия</li>
            </ol>
          </div>
          
          <el-divider />
          
          <div class="help-section">
            <h4>Важно</h4>
            <ul class="help-list">
              <li>Перевод можно отменить только до принятия получателем</li>
              <li>После истечения срока перевод становится недоступным</li>
              <li>Комиссия за перевод не взимается</li>
              <li>Убедитесь в правильности адреса получателя</li>
            </ul>
          </div>
          
          <el-divider />
          
          <div class="help-section">
            <h4>Время жизни</h4>
            <p class="help-text">
              Время жизни определяет, сколько дней получатель имеет на принятие решения. 
              В демонстрационном режиме 1 день = 5 секунд реального времени.
            </p>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- Диалог успешного создания -->
    <el-dialog
      v-model="showSuccessDialog"
      title="Перевод создан!"
      width="500px"
      :close-on-click-modal="false"
      :show-close="false"
    >
      <el-result
        icon="success"
        :title="`ID: ${createdTransferId}`"
        sub-title="Перевод успешно создан и ожидает действия получателя"
      >
        <template #extra>
          <p class="transfer-info">
            Сумма: <strong>{{ form.amount.toFixed(4) }} WEST</strong><br>
            Получатель: <strong>{{ formatAddress(form.receiver) }}</strong>
          </p>
        </template>
      </el-result>
      <template #footer>
        <el-button @click="showSuccessDialog = false; $router.push('/transfers')">
          К списку переводов
        </el-button>
        <el-button type="primary" @click="showSuccessDialog = false; resetForm()">
          Создать еще
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useTransfersStore } from '@/stores/transfers'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { Money, Document } from '@element-plus/icons-vue'
import { web3Service } from '@/services/web3.service'

const router = useRouter()
const userStore = useUserStore()
const transfersStore = useTransfersStore()
const formRef = ref<FormInstance>()

const form = reactive({
  receiver: '',
  amount: 1,
  lifetimeDays: 7
})

const rules: FormRules = {
  receiver: [
    { required: true, message: 'Введите адрес получателя', trigger: 'blur' },
    { 
      validator: (rule, value, callback) => {
        if (!web3Service.isValidAddress(value)) {
          callback(new Error('Неверный формат адреса Ethereum'))
        } else if (value.toLowerCase() === userStore.account.toLowerCase()) {
          callback(new Error('Нельзя отправить перевод самому себе'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  amount: [
    { 
      validator: (rule, value, callback) => {
        if (value <= 0) {
          callback(new Error('Сумма должна быть больше 0'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
  lifetimeDays: [
    { 
      validator: (rule, value, callback) => {
        if (value < 1) {
          callback(new Error('Время жизни должно быть не менее 1 дня'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
}

const hasEnoughBalance = computed(() => {
  const balance = parseFloat(userStore.formattedBalance)
  return balance >= form.amount
})

const showSuccessDialog = ref(false)
const createdTransferId = ref('')

function formatAddress(address: string): string {
  return `${address.slice(0, 8)}...${address.slice(-6)}`
}

async function pasteAddress() {
  try {
    const text = await navigator.clipboard.readText()
    form.receiver = text.trim()
  } catch {
    ElMessage.warning('Не удалось получить доступ к буферу обмена')
  }
}

async function handleSubmit() {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const transferId = await transfersStore.createTransfer(
          form.receiver,
          form.amount.toString(),
          form.lifetimeDays
        )
        createdTransferId.value = transferId
        showSuccessDialog.value = true
        ElMessage.success('Перевод успешно создан')
      } catch (error: any) {
        ElMessage.error(error.message || 'Ошибка создания перевода')
      }
    }
  })
}

function resetForm() {
  formRef.value?.resetFields()
  form.amount = 1
  form.lifetimeDays = 7
}
</script>

<style scoped>
.create-transfer {
  max-width: 1200px;
  margin: 0 auto;
}

.page-title {
  font-size: 20px;
  font-weight: 600;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.preview {
  background: #f5f7fa;
  padding: 20px;
  border-radius: 8px;
}

.preview-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px dashed #dcdfe6;
}

.preview-item:last-child {
  border-bottom: none;
}

.preview-item .amount {
  color: #409eff;
  font-weight: 600;
  font-size: 16px;
}

.balance-ok {
  color: #67c23a;
  font-weight: 600;
}

.balance-low {
  color: #f56c6c;
  font-weight: 600;
}

.help-section h4 {
  margin: 0 0 12px;
  color: #303133;
}

.help-list {
  margin: 0;
  padding-left: 20px;
  color: #606266;
}

.help-list li {
  margin-bottom: 8px;
}

.help-text {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
}

.transfer-info {
  text-align: center;
  color: #606266;
  line-height: 1.8;
}
</style>
