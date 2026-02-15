<template>
  <div class="transfer-detail">
    <el-page-header @back="$router.push('/transfers')" class="mb-3">
      <template #content>
        <span class="page-title">Детали перевода</span>
      </template>
    </el-page-header>
    
    <el-skeleton v-if="loading" :rows="8" animated />
    
    <template v-else-if="transfer">
      <el-row :gutter="24">
        <el-col :xs="24" :lg="16">
          <el-card class="mb-3">
            <template #header>
              <div class="card-header">
                <span>Информация о переводе</span>
                <el-tag 
                  :type="TransferStatusColors[transfer.status] as any" 
                  effect="dark"
                  size="large"
                >
                  {{ TransferStatusNames[transfer.status] }}
                </el-tag>
              </div>
            </template>
            
            <div class="transfer-id">
              <span class="label">ID перевода:</span>
              <span class="value">{{ transfer.id }}</span>
              <el-button type="primary" link @click="copyId">
                <el-icon><CopyDocument /></el-icon>
              </el-button>
            </div>
            
            <el-descriptions :column="1" border class="mt-2">
              <el-descriptions-item label="Отправитель">
                <el-tooltip :content="transfer.sender">
                  <span>{{ transfer.sender }}</span>
                </el-tooltip>
              </el-descriptions-item>
              
              <el-descriptions-item label="Получатель">
                <el-tooltip :content="transfer.receiver">
                  <span>{{ transfer.receiver }}</span>
                </el-tooltip>
              </el-descriptions-item>
              
              <el-descriptions-item label="Сумма">
                <span class="amount">{{ formatAmount(transfer.amount) }} WEST</span>
              </el-descriptions-item>
              
              <el-descriptions-item label="Срок жизни">
                {{ transfer.lifetimeDays }} дней
              </el-descriptions-item>
              
              <el-descriptions-item label="Создан">
                {{ formatDate(transfer.createdAt) }}
              </el-descriptions-item>
              
              <el-descriptions-item label="Истекает">
                <span :class="isExpired ? 'expired' : 'active'">
                  {{ formatDate(transfer.expiryTime) }}
                  <el-tag v-if="isExpired" type="danger" size="small" class="ml-2">Истек</el-tag>
                </span>
              </el-descriptions-item>
            </el-descriptions>
            
            <!-- Прогресс времени -->
            <div v-if="transfer.status === TransferStatus.Pending && !isExpired" class="time-progress mt-3">
              <div class="time-header">
                <span>Оставшееся время:</span>
                <span :class="timeClass">{{ remainingTime }}</span>
              </div>
              <el-progress 
                :percentage="progressPercentage" 
                :status="progressStatus"
                :stroke-width="12"
              />
            </div>
            
            <!-- Действия -->
            <el-divider />
            <div class="actions">
              <template v-if="isIncoming">
                <el-button
                  v-if="canAccept"
                  type="success"
                  size="large"
                  @click="showAcceptDialog = true"
                >
                  <el-icon class="mr-1"><Check /></el-icon>
                  Принять перевод
                </el-button>
                <el-button
                  v-if="canReject"
                  type="danger"
                  size="large"
                  @click="showRejectDialog = true"
                >
                  <el-icon class="mr-1"><Close /></el-icon>
                  Отклонить перевод
                </el-button>
              </template>
              <template v-else>
                <el-button
                  v-if="canCancel"
                  type="warning"
                  size="large"
                  @click="showCancelDialog = true"
                >
                  <el-icon class="mr-1"><CircleClose /></el-icon>
                  Отменить перевод
                </el-button>
              </template>
            </div>
          </el-card>
        </el-col>
        
        <el-col :xs="24" :lg="8">
          <el-card>
            <template #header>
              <span>Справка</span>
            </template>
            
            <div class="help-section">
              <h4>Статусы переводов</h4>
              <ul class="status-list">
                <li>
                  <el-tag type="warning" size="small">Ожидает</el-tag>
                  <span>Перевод ожидает действия получателя</span>
                </li>
                <li>
                  <el-tag type="success" size="small">Принят</el-tag>
                  <span>Перевод принят получателем</span>
                </li>
                <li>
                  <el-tag type="danger" size="small">Отклонен</el-tag>
                  <span>Перевод отклонен, средства возвращены</span>
                </li>
                <li>
                  <el-tag type="info" size="small">Отменен</el-tag>
                  <span>Перевод отменен отправителем</span>
                </li>
              </ul>
            </div>
            
            <el-divider />
            
            <div class="help-section">
              <h4>Важно</h4>
              <p class="help-text">
                Перевод можно принять или отклонить только в течение срока жизни. 
                После истечения срока перевод становится недоступным.
              </p>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </template>
    
    <el-result
      v-else
      icon="error"
      title="Перевод не найден"
      sub-title="Проверьте ID перевода и попробуйте снова"
    >
      <template #extra>
        <el-button type="primary" @click="$router.push('/transfers')">
          К списку переводов
        </el-button>
      </template>
    </el-result>
    
    <!-- Диалоги -->
    <el-dialog v-model="showAcceptDialog" title="Принятие перевода" width="400px">
      <p>Вы уверены, что хотите принять перевод на <strong>{{ formatAmount(transfer?.amount || '0') }} WEST</strong>?</p>
      <p class="mt-2">Сумма будет зачислена на ваш баланс.</p>
      <template #footer>
        <el-button @click="showAcceptDialog = false">Отмена</el-button>
        <el-button type="success" @click="confirmAccept" :loading="processing">
          Принять
        </el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="showRejectDialog" title="Отклонение перевода" width="400px">
      <el-alert
        title="Внимание!"
        description="При отклонении перевода средства будут возвращены отправителю."
        type="warning"
        show-icon
        :closable="false"
        class="mb-2"
      />
      <p>Вы уверены, что хотите отклонить перевод?</p>
      <template #footer>
        <el-button @click="showRejectDialog = false">Отмена</el-button>
        <el-button type="danger" @click="confirmReject" :loading="processing">
          Отклонить
        </el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="showCancelDialog" title="Отмена перевода" width="400px">
      <p>Вы уверены, что хотите отменить перевод?</p>
      <p class="mt-2">Средства в размере <strong>{{ formatAmount(transfer?.amount || '0') }} WEST</strong> будут возвращены на ваш баланс.</p>
      <template #footer>
        <el-button @click="showCancelDialog = false">Отмена</el-button>
        <el-button type="warning" @click="confirmCancel" :loading="processing">
          Отменить перевод
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useTransfersStore } from '@/stores/transfers'
import { 
  TransferStatus, 
  TransferStatusNames, 
  TransferStatusColors,
  type MoneyTransfer 
} from '@/types/contract'
import { ElMessage } from 'element-plus'
import { CopyDocument, Check, Close, CircleClose } from '@element-plus/icons-vue'

const route = useRoute()
const userStore = useUserStore()
const transfersStore = useTransfersStore()

const transferId = route.params.id as string
const loading = ref(true)
const showAcceptDialog = ref(false)
const showRejectDialog = ref(false)
const showCancelDialog = ref(false)
const processing = ref(false)

const transfer = computed(() => transfersStore.getTransfer(transferId))

const isIncoming = computed(() => {
  if (!transfer.value) return false
  return transfer.value.receiver.toLowerCase() === userStore.account.toLowerCase()
})

const isExpired = computed(() => {
  if (!transfer.value) return false
  return transfersStore.isTransferExpired(transfer.value)
})

const canAccept = computed(() => {
  if (!transfer.value) return false
  return transfer.value.status === TransferStatus.Pending && !isExpired.value && isIncoming.value
})

const canReject = computed(() => {
  if (!transfer.value) return false
  return transfer.value.status === TransferStatus.Pending && !isExpired.value && isIncoming.value
})

const canCancel = computed(() => {
  if (!transfer.value) return false
  const isOutgoing = transfer.value.sender.toLowerCase() === userStore.account.toLowerCase()
  return transfer.value.status === TransferStatus.Pending && isOutgoing
})

const remainingTime = computed(() => {
  if (!transfer.value) return ''
  const seconds = transfersStore.getRemainingTime(transfer.value)
  return transfersStore.formatRemainingTime(seconds)
})

const progressPercentage = computed(() => {
  if (!transfer.value) return 0
  const totalSeconds = parseInt(transfer.value.lifetimeDays) * 5 // 1 день = 5 сек
  const remaining = transfersStore.getRemainingTime(transfer.value)
  return Math.round((remaining / totalSeconds) * 100)
})

const progressStatus = computed(() => {
  const percentage = progressPercentage.value
  if (percentage < 20) return 'exception'
  if (percentage < 50) return 'warning'
  return ''
})

const timeClass = computed(() => {
  const percentage = progressPercentage.value
  if (percentage < 20) return 'time-critical'
  if (percentage < 50) return 'time-warning'
  return 'time-normal'
})

function formatAmount(amount: string): string {
  return (parseFloat(amount) / 1e18).toFixed(4)
}

function formatDate(timestamp: string): string {
  const date = new Date(parseInt(timestamp) * 1000)
  return date.toLocaleString('ru-RU')
}

function copyId() {
  navigator.clipboard.writeText(transferId)
  ElMessage.success('ID скопирован')
}

async function confirmAccept() {
  processing.value = true
  try {
    await transfersStore.acceptTransfer(transferId)
    ElMessage.success('Перевод принят')
    showAcceptDialog.value = false
    await loadTransfer()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function confirmReject() {
  processing.value = true
  try {
    await transfersStore.rejectTransfer(transferId)
    ElMessage.success('Перевод отклонен')
    showRejectDialog.value = false
    await loadTransfer()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function confirmCancel() {
  processing.value = true
  try {
    await transfersStore.cancelTransfer(transferId)
    ElMessage.success('Перевод отменен')
    showCancelDialog.value = false
    await loadTransfer()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function loadTransfer() {
  loading.value = true
  await transfersStore.loadTransfer(transferId)
  loading.value = false
}

onMounted(loadTransfer)
</script>

<style scoped>
.transfer-detail {
  max-width: 1400px;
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

.transfer-id {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
}

.transfer-id .label {
  color: #606266;
}

.transfer-id .value {
  font-family: monospace;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  word-break: break-all;
}

.amount {
  font-size: 18px;
  font-weight: 700;
  color: #67c23a;
}

.expired {
  color: #f56c6c;
}

.active {
  color: #67c23a;
}

.time-progress {
  background: #f5f7fa;
  padding: 16px;
  border-radius: 8px;
}

.time-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
}

.time-normal {
  color: #67c23a;
  font-weight: 600;
}

.time-warning {
  color: #e6a23c;
  font-weight: 600;
}

.time-critical {
  color: #f56c6c;
  font-weight: 600;
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.help-section h4 {
  margin: 0 0 12px;
  color: #303133;
}

.status-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.status-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.status-list span {
  color: #606266;
  font-size: 14px;
}

.help-text {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
}
</style>
