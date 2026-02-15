<template>
  <div class="transfers-list">
    <!-- Заголовок -->
    <el-row :gutter="16" class="mb-3" align="middle">
      <el-col :xs="24" :md="12">
        <h1 class="page-title">
          <el-icon class="mr-1"><Money /></el-icon>
          Денежные переводы
        </h1>
      </el-col>
      <el-col :xs="24" :md="12" class="text-right">
        <el-button type="primary" @click="$router.push('/create-transfer')">
          <el-icon class="mr-1"><Plus /></el-icon>
          Создать перевод
        </el-button>
      </el-col>
    </el-row>
    
    <!-- Табы с переводами -->
    <el-card shadow="never">
      <el-tabs v-model="activeTab" type="border-card">
        <!-- Входящие -->
        <el-tab-pane label="Входящие" name="incoming">
          <template #label>
            <span>Входящие</span>
            <el-badge 
              v-if="transfersStore.pendingIncoming.length > 0"
              :value="transfersStore.pendingIncoming.length"
              class="tab-badge"
            />
          </template>
          
          <el-table
            v-loading="transfersStore.isLoading"
            :data="incomingTransfers"
            stripe
            style="width: 100%"
            @row-click="handleRowClick"
            highlight-current-row
            class="clickable-rows"
          >
            <el-table-column prop="id" label="ID перевода" min-width="200">
              <template #default="{ row }">
                <el-link type="primary" :underline="false">
                  {{ row.id }}
                </el-link>
              </template>
            </el-table-column>
            
            <el-table-column label="Отправитель" min-width="150">
              <template #default="{ row }">
                <span class="address-short">{{ formatAddress(row.sender) }}</span>
              </template>
            </el-table-column>
            
            <el-table-column label="Сумма" width="150" align="right">
              <template #default="{ row }">
                <span class="amount-value">{{ formatAmount(row.amount) }} WEST</span>
              </template>
            </el-table-column>
            
            <el-table-column label="Статус" width="130">
              <template #default="{ row }">
                <el-tag 
                  :type="TransferStatusColors[row.status] as any" 
                  effect="dark"
                  size="small"
                >
                  {{ TransferStatusNames[row.status] }}
                </el-tag>
              </template>
            </el-table-column>
            
            <el-table-column label="Осталось времени" width="150">
              <template #default="{ row }">
                <span v-if="row.status === TransferStatus.Pending" :class="getTimeClass(row)">
                  {{ getRemainingTime(row) }}
                </span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            
            <el-table-column label="Действия" width="180" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="canAccept(row)"
                  type="success"
                  size="small"
                  @click.stop="handleAccept(row)"
                >
                  Принять
                </el-button>
                <el-button
                  v-if="canReject(row)"
                  type="danger"
                  size="small"
                  @click.stop="handleReject(row)"
                >
                  Отклонить
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty 
            v-if="incomingTransfers.length === 0 && !transfersStore.isLoading"
            description="Нет входящих переводов"
          />
        </el-tab-pane>
        
        <!-- Исходящие -->
        <el-tab-pane label="Исходящие" name="outgoing">
          <template #label>
            <span>Исходящие</span>
            <el-badge 
              v-if="transfersStore.pendingOutgoing.length > 0"
              :value="transfersStore.pendingOutgoing.length"
              class="tab-badge"
            />
          </template>
          
          <el-table
            :data="outgoingTransfers"
            stripe
            style="width: 100%"
            @row-click="handleRowClick"
            highlight-current-row
            class="clickable-rows"
          >
            <el-table-column prop="id" label="ID перевода" min-width="200">
              <template #default="{ row }">
                <el-link type="primary" :underline="false">
                  {{ row.id }}
                </el-link>
              </template>
            </el-table-column>
            
            <el-table-column label="Получатель" min-width="150">
              <template #default="{ row }">
                <span class="address-short">{{ formatAddress(row.receiver) }}</span>
              </template>
            </el-table-column>
            
            <el-table-column label="Сумма" width="150" align="right">
              <template #default="{ row }">
                <span class="amount-value">{{ formatAmount(row.amount) }} WEST</span>
              </template>
            </el-table-column>
            
            <el-table-column label="Статус" width="130">
              <template #default="{ row }">
                <el-tag 
                  :type="TransferStatusColors[row.status] as any" 
                  effect="dark"
                  size="small"
                >
                  {{ TransferStatusNames[row.status] }}
                </el-tag>
              </template>
            </el-table-column>
            
            <el-table-column label="Срок жизни" width="120">
              <template #default="{ row }">
                {{ row.lifetimeDays }} дн.
              </template>
            </el-table-column>
            
            <el-table-column label="Действия" width="120" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="canCancel(row)"
                  type="warning"
                  size="small"
                  @click.stop="handleCancel(row)"
                >
                  Отменить
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty 
            v-if="outgoingTransfers.length === 0"
            description="Нет исходящих переводов"
          />
        </el-tab-pane>
      </el-tabs>
    </el-card>
    
    <!-- Диалоги подтверждения -->
    <el-dialog v-model="showAcceptDialog" title="Принятие перевода" width="400px">
      <p>Вы уверены, что хотите принять перевод на <strong>{{ formatAmount(selectedTransfer?.amount || '0') }} WEST</strong>?</p>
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
      <p>Вы уверены, что хотите отменить перевод? Средства будут возвращены на ваш баланс.</p>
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
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useTransfersStore } from '@/stores/transfers'
import { 
  TransferStatus, 
  TransferStatusNames, 
  TransferStatusColors,
  type MoneyTransfer 
} from '@/types/contract'
import { ElMessage } from 'element-plus'
import { Money, Plus } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()
const transfersStore = useTransfersStore()

const activeTab = ref('incoming')
const showAcceptDialog = ref(false)
const showRejectDialog = ref(false)
const showCancelDialog = ref(false)
const selectedTransfer = ref<MoneyTransfer | null>(null)
const processing = ref(false)

const incomingTransfers = computed(() => transfersStore.incomingTransfers)
const outgoingTransfers = computed(() => transfersStore.outgoingTransfers)

function formatAddress(address: string): string {
  return `${address.slice(0, 8)}...${address.slice(-6)}`
}

function formatAmount(amount: string): string {
  return (parseFloat(amount) / 1e18).toFixed(4)
}

function canAccept(transfer: MoneyTransfer): boolean {
  if (transfer.status !== TransferStatus.Pending) return false
  return !transfersStore.isTransferExpired(transfer)
}

function canReject(transfer: MoneyTransfer): boolean {
  if (transfer.status !== TransferStatus.Pending) return false
  return !transfersStore.isTransferExpired(transfer)
}

function canCancel(transfer: MoneyTransfer): boolean {
  const account = userStore.account.toLowerCase()
  return transfer.status === TransferStatus.Pending && 
         transfer.sender.toLowerCase() === account
}

function getRemainingTime(transfer: MoneyTransfer): string {
  const seconds = transfersStore.getRemainingTime(transfer)
  return transfersStore.formatRemainingTime(seconds)
}

function getTimeClass(transfer: MoneyTransfer): string {
  const seconds = transfersStore.getRemainingTime(transfer)
  if (seconds < 300) return 'time-critical' // менее 5 минут
  if (seconds < 3600) return 'time-warning' // менее часа
  return 'time-normal'
}

function handleRowClick(row: MoneyTransfer) {
  router.push(`/transfer/${row.id}`)
}

function handleAccept(transfer: MoneyTransfer) {
  selectedTransfer.value = transfer
  showAcceptDialog.value = true
}

function handleReject(transfer: MoneyTransfer) {
  selectedTransfer.value = transfer
  showRejectDialog.value = true
}

function handleCancel(transfer: MoneyTransfer) {
  selectedTransfer.value = transfer
  showCancelDialog.value = true
}

async function confirmAccept() {
  if (!selectedTransfer.value) return
  processing.value = true
  try {
    await transfersStore.acceptTransfer(selectedTransfer.value.id)
    ElMessage.success('Перевод принят')
    showAcceptDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка принятия перевода')
  } finally {
    processing.value = false
  }
}

async function confirmReject() {
  if (!selectedTransfer.value) return
  processing.value = true
  try {
    await transfersStore.rejectTransfer(selectedTransfer.value.id)
    ElMessage.success('Перевод отклонен')
    showRejectDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка отклонения перевода')
  } finally {
    processing.value = false
  }
}

async function confirmCancel() {
  if (!selectedTransfer.value) return
  processing.value = true
  try {
    await transfersStore.cancelTransfer(selectedTransfer.value.id)
    ElMessage.success('Перевод отменен')
    showCancelDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка отмены перевода')
  } finally {
    processing.value = false
  }
}

onMounted(async () => {
  await transfersStore.loadUserTransfers()
})
</script>

<style scoped>
.transfers-list {
  max-width: 1400px;
  margin: 0 auto;
}

.page-title {
  display: flex;
  align-items: center;
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.tab-badge {
  margin-left: 8px;
}

.clickable-rows :deep(.el-table__row) {
  cursor: pointer;
}

.address-short {
  font-family: monospace;
  font-size: 13px;
  color: #606266;
}

.amount-value {
  font-weight: 600;
  color: #67c23a;
}

.time-normal {
  color: #67c23a;
}

.time-warning {
  color: #e6a23c;
}

.time-critical {
  color: #f56c6c;
  font-weight: 600;
}

.text-right {
  text-align: right;
}

@media (max-width: 768px) {
  .text-right {
    text-align: left;
    margin-top: 16px;
  }
}
</style>
