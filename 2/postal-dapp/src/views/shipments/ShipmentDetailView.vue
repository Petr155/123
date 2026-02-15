<template>
  <div class="shipment-detail">
    <!-- Заголовок -->
    <el-page-header @back="$router.push('/shipments')" class="mb-3">
      <template #content>
        <span class="page-title">Детали отправления</span>
      </template>
    </el-page-header>
    
    <el-skeleton v-if="loading" :rows="10" animated />
    
    <template v-else-if="shipment">
      <!-- Основная информация -->
      <el-row :gutter="24">
        <el-col :xs="24" :lg="16">
          <el-card class="mb-3">
            <template #header>
              <div class="card-header">
                <span>Информация об отправлении</span>
                <el-tag 
                  :type="ShipmentStatusColors[shipment.status] as any" 
                  effect="dark"
                  size="large"
                >
                  {{ ShipmentStatusNames[shipment.status] }}
                </el-tag>
              </div>
            </template>
            
            <div class="track-number">
              <span class="label">Трек-номер:</span>
              <span class="value">{{ shipment.trackNumber }}</span>
              <el-button 
                type="primary" 
                link
                @click="copyTrackNumber"
              >
                <el-icon><CopyDocument /></el-icon>
              </el-button>
            </div>
            
            <el-descriptions :column="2" border class="mt-2">
              <el-descriptions-item label="Тип">
                {{ ShipmentTypeNames[shipment.shipmentType] }}
              </el-descriptions-item>
              <el-descriptions-item label="Класс">
                {{ ShipmentClassNames[shipment.classType] }}
              </el-descriptions-item>
              <el-descriptions-item label="Вес">
                {{ formatWeight(shipment.weight) }}
              </el-descriptions-item>
              <el-descriptions-item label="Срок доставки">
                {{ shipment.deliveryDays }} дней
              </el-descriptions-item>
              <el-descriptions-item label="Отправитель" :span="2">
                <el-tooltip :content="shipment.sender">
                  <span>{{ shipment.sender }}</span>
                </el-tooltip>
              </el-descriptions-item>
              <el-descriptions-item label="Получатель" :span="2">
                <el-tooltip :content="shipment.receiver">
                  <span>{{ shipment.receiver }}</span>
                </el-tooltip>
              </el-descriptions-item>
              <el-descriptions-item label="Адрес отправления" :span="2">
                {{ shipment.sourceAddress }}
              </el-descriptions-item>
              <el-descriptions-item label="Адрес назначения" :span="2">
                {{ shipment.destAddress }}
              </el-descriptions-item>
            </el-descriptions>
            
            <!-- Стоимость -->
            <el-divider />
            <div class="cost-breakdown">
              <div class="cost-item">
                <span>Стоимость доставки:</span>
                <span>{{ formatCost(shipment.deliveryCost) }} WEST</span>
              </div>
              <div class="cost-item">
                <span>Страховка (10%):</span>
                <span>{{ formatCost(calculateInsurance(shipment)) }} WEST</span>
              </div>
              <div class="cost-item total">
                <span>Итого:</span>
                <span class="total-value">{{ formatCost(shipment.totalCost) }} WEST</span>
              </div>
            </div>
            
            <!-- Действия -->
            <el-divider />
            <div class="actions">
              <el-button
                v-if="canReceive"
                type="success"
                size="large"
                @click="showReceiveDialog = true"
              >
                <el-icon class="mr-1"><Check /></el-icon>
                Получить отправление
              </el-button>
              <el-button
                v-if="canRefuse"
                type="danger"
                size="large"
                @click="showRefuseDialog = true"
              >
                <el-icon class="mr-1"><Close /></el-icon>
                Отказаться от отправления
              </el-button>
              <el-button
                v-if="canDeliver"
                type="primary"
                size="large"
                @click="showDeliverDialog = true"
              >
                <el-icon class="mr-1"><Van /></el-icon>
                Доставить в отделение
              </el-button>
            </div>
          </el-card>
          
          <!-- История транзита -->
          <el-card>
            <template #header>
              <div class="card-header">
                <span>История перемещения</span>
                <el-button 
                  v-if="canAddTransit"
                  type="primary"
                  size="small"
                  @click="showTransitDialog = true"
                >
                  <el-icon class="mr-1"><Plus /></el-icon>
                  Добавить точку
                </el-button>
              </div>
            </template>
            
            <el-timeline v-if="transits.length > 0">
              <el-timeline-item
                v-for="(transit, index) in transits"
                :key="index"
                :type="index === 0 ? 'primary' : ''"
                :icon="index === 0 ? Check : ''"
              >
                <div class="transit-item">
                  <div class="transit-header">
                    <span class="transit-office">{{ transit.officeId }}</span>
                    <span class="transit-time">{{ formatDate(transit.timestamp) }}</span>
                  </div>
                  <div class="transit-details">
                    <span>Сотрудник: {{ formatAddress(transit.employee) }}</span>
                    <span>Вес: {{ formatWeight(transit.weight) }}</span>
                  </div>
                </div>
              </el-timeline-item>
            </el-timeline>
            
            <el-empty v-else description="История транзита пуста" />
          </el-card>
        </el-col>
        
        <!-- Боковая панель -->
        <el-col :xs="24" :lg="8">
          <el-card class="mb-3">
            <template #header>
              <span>Статус отправления</span>
            </template>
            
            <el-steps :active="statusStep" direction="vertical">
              <el-step title="Отправлено" description="Отправление принято в отделении" />
              <el-step title="В пути" description="Отправление в процессе доставки" />
              <el-step title="Доставлено" description="Отправление в отделении получателя" />
              <el-step title="Получено" description="Отправление получено адресатом" />
            </el-steps>
          </el-card>
          
          <el-card>
            <template #header>
              <span>Информация о времени</span>
            </template>
            
            <div class="time-info">
              <div class="time-item">
                <span class="time-label">Создано:</span>
                <span class="time-value">{{ formatDate(shipment.createdAt) }}</span>
              </div>
              <div v-if="shipment.completedAt !== '0'" class="time-item">
                <span class="time-label">Завершено:</span>
                <span class="time-value">{{ formatDate(shipment.completedAt) }}</span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </template>
    
    <el-result
      v-else
      icon="error"
      title="Отправление не найдено"
      sub-title="Проверьте трек-номер и попробуйте снова"
    >
      <template #extra>
        <el-button type="primary" @click="$router.push('/shipments')">
          К списку отправлений
        </el-button>
      </template>
    </el-result>
    
    <!-- Диалоги -->
    <el-dialog v-model="showReceiveDialog" title="Получение отправления" width="400px">
      <p>Подтвердите получение отправления <strong>{{ shipment?.trackNumber }}</strong></p>
      <template #footer>
        <el-button @click="showReceiveDialog = false">Отмена</el-button>
        <el-button type="success" @click="confirmReceive" :loading="processing">
          Подтвердить
        </el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="showRefuseDialog" title="Отказ от отправления" width="400px">
      <el-alert
        title="Внимание!"
        description="Средства будут возвращены отправителю"
        type="warning"
        show-icon
        :closable="false"
        class="mb-2"
      />
      <p>Вы уверены, что хотите отказаться от отправления?</p>
      <template #footer>
        <el-button @click="showRefuseDialog = false">Отмена</el-button>
        <el-button type="danger" @click="confirmRefuse" :loading="processing">
          Отказаться
        </el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="showDeliverDialog" title="Доставка отправления" width="400px">
      <p>Отметить отправление <strong>{{ shipment?.trackNumber }}</strong> как доставленное?</p>
      <template #footer>
        <el-button @click="showDeliverDialog = false">Отмена</el-button>
        <el-button type="primary" @click="confirmDeliver" :loading="processing">
          Доставлено
        </el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="showTransitDialog" title="Добавление точки транзита" width="400px">
      <el-form :model="transitForm" label-position="top">
        <el-form-item label="Текущий вес (граммы)">
          <el-input-number 
            v-model="transitForm.weight" 
            :min="1" 
            :max="10000"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showTransitDialog = false">Отмена</el-button>
        <el-button type="primary" @click="confirmAddTransit" :loading="processing">
          Добавить
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useShipmentsStore } from '@/stores/shipments'
import { 
  ShipmentStatus, 
  ShipmentTypeNames, 
  ShipmentClassNames, 
  ShipmentStatusNames,
  ShipmentStatusColors,
  type TransitPoint 
} from '@/types/contract'
import { ElMessage } from 'element-plus'
import { CopyDocument, Check, Close, Van, Plus } from '@element-plus/icons-vue'

const route = useRoute()
const userStore = useUserStore()
const shipmentsStore = useShipmentsStore()

const trackNumber = route.params.trackNumber as string
const loading = ref(true)
const transits = ref<TransitPoint[]>([])
const showReceiveDialog = ref(false)
const showRefuseDialog = ref(false)
const showDeliverDialog = ref(false)
const showTransitDialog = ref(false)
const processing = ref(false)
const transitForm = ref({ weight: 100 })

const shipment = computed(() => shipmentsStore.getShipment(trackNumber))

const statusStep = computed(() => {
  if (!shipment.value) return 0
  switch (shipment.value.status) {
    case ShipmentStatus.Sent: return 1
    case ShipmentStatus.InTransit: return 2
    case ShipmentStatus.Delivered: return 3
    case ShipmentStatus.Received: return 4
    default: return 0
  }
})

const canReceive = computed(() => {
  if (!shipment.value) return false
  const account = userStore.account.toLowerCase()
  return shipment.value.receiver.toLowerCase() === account && 
         shipment.value.status === ShipmentStatus.Delivered
})

const canRefuse = computed(() => {
  if (!shipment.value) return false
  const account = userStore.account.toLowerCase()
  return shipment.value.receiver.toLowerCase() === account && 
         (shipment.value.status === ShipmentStatus.Delivered || 
          shipment.value.status === ShipmentStatus.InTransit ||
          shipment.value.status === ShipmentStatus.Sent)
})

const canDeliver = computed(() => {
  if (!shipment.value) return false
  return userStore.isEmployee && 
         (shipment.value.status === ShipmentStatus.Sent || 
          shipment.value.status === ShipmentStatus.InTransit)
})

const canAddTransit = computed(() => {
  if (!shipment.value) return false
  return userStore.isEmployee && 
         shipment.value.status !== ShipmentStatus.Received && 
         shipment.value.status !== ShipmentStatus.Refused
})

function formatAddress(address: string): string {
  return `${address.slice(0, 8)}...${address.slice(-6)}`
}

function formatWeight(weight: string): string {
  const grams = parseInt(weight)
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} кг`
  }
  return `${grams} г`
}

function formatCost(cost: string): string {
  return (parseFloat(cost) / 1e18).toFixed(4)
}

function calculateInsurance(shipment: any): string {
  const total = parseFloat(shipment.totalCost)
  const delivery = parseFloat(shipment.deliveryCost)
  return (total - delivery).toString()
}

function formatDate(timestamp: string): string {
  const date = new Date(parseInt(timestamp) * 1000)
  return date.toLocaleString('ru-RU')
}

function copyTrackNumber() {
  navigator.clipboard.writeText(trackNumber)
  ElMessage.success('Трек-номер скопирован')
}

async function confirmReceive() {
  processing.value = true
  try {
    await shipmentsStore.receiveShipment(trackNumber)
    ElMessage.success('Отправление получено')
    showReceiveDialog.value = false
    await loadData()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function confirmRefuse() {
  processing.value = true
  try {
    await shipmentsStore.refuseShipment(trackNumber)
    ElMessage.success('Отправление отказано')
    showRefuseDialog.value = false
    await loadData()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function confirmDeliver() {
  processing.value = true
  try {
    await shipmentsStore.deliverShipment(trackNumber)
    ElMessage.success('Отправление доставлено')
    showDeliverDialog.value = false
    await loadData()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function confirmAddTransit() {
  processing.value = true
  try {
    await shipmentsStore.addTransitPoint(trackNumber, transitForm.value.weight.toString())
    ElMessage.success('Точка транзита добавлена')
    showTransitDialog.value = false
    await loadData()
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка')
  } finally {
    processing.value = false
  }
}

async function loadData() {
  loading.value = true
  await shipmentsStore.loadShipment(trackNumber)
  transits.value = await shipmentsStore.loadShipmentTransits(trackNumber)
  loading.value = false
}

onMounted(loadData)
</script>

<style scoped>
.shipment-detail {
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

.track-number {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
}

.track-number .label {
  color: #606266;
}

.track-number .value {
  font-family: monospace;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.cost-breakdown {
  padding: 16px;
}

.cost-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px dashed #e4e7ed;
}

.cost-item.total {
  border-bottom: none;
  border-top: 2px solid #409eff;
  margin-top: 8px;
  padding-top: 16px;
  font-weight: 600;
  font-size: 16px;
}

.total-value {
  color: #409eff;
  font-size: 18px;
}

.actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.transit-item {
  padding: 8px;
}

.transit-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.transit-office {
  font-weight: 600;
  color: #409eff;
}

.transit-time {
  color: #909399;
  font-size: 12px;
}

.transit-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 13px;
  color: #606266;
}

.time-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.time-item {
  display: flex;
  justify-content: space-between;
}

.time-label {
  color: #606266;
}

.time-value {
  color: #303133;
  font-weight: 500;
}
</style>
