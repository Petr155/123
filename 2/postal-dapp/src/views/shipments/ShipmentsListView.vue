<template>
  <div class="shipments-list">
    <!-- Заголовок и поиск -->
    <el-row :gutter="16" class="mb-3" align="middle">
      <el-col :xs="24" :md="12">
        <h1 class="page-title">
          <el-icon class="mr-1"><Box /></el-icon>
          Почтовые отправления
        </h1>
      </el-col>
      <el-col :xs="24" :md="12">
        <div class="search-bar">
          <el-input
            v-model="searchQuery"
            placeholder="Поиск по трек-номеру, адресу..."
            clearable
            :prefix-icon="Search"
            @input="handleSearch"
          />
          <el-select 
            v-model="statusFilter" 
            placeholder="Статус"
            clearable
            @change="handleStatusFilter"
          >
            <el-option
              v-for="(name, value) in ShipmentStatusNames"
              :key="value"
              :label="name"
              :value="Number(value)"
            />
          </el-select>
        </div>
      </el-col>
    </el-row>
    
    <!-- Таблица отправлений -->
    <el-card shadow="never">
      <el-tabs v-model="activeTab" type="border-card">
        <el-tab-pane label="Все отправления" name="all">
          <el-table
            v-loading="shipmentsStore.isLoading"
            :data="filteredShipments"
            stripe
            style="width: 100%"
            @row-click="handleRowClick"
            highlight-current-row
            class="clickable-rows"
          >
            <el-table-column prop="trackNumber" label="Трек-номер" min-width="180">
              <template #default="{ row }">
                <el-link type="primary" :underline="false">
                  {{ row.trackNumber }}
                </el-link>
              </template>
            </el-table-column>
            
            <el-table-column label="Тип" width="120">
              <template #default="{ row }">
                {{ ShipmentTypeNames[row.shipmentType] }}
              </template>
            </el-table-column>
            
            <el-table-column label="Класс" width="100">
              <template #default="{ row }">
                <el-tag size="small" effect="plain">
                  {{ ShipmentClassNames[row.classType] }}
                </el-tag>
              </template>
            </el-table-column>
            
            <el-table-column label="Отправитель" min-width="150">
              <template #default="{ row }">
                <el-tooltip :content="row.sender" placement="top">
                  <span class="address-short">{{ formatAddress(row.sender) }}</span>
                </el-tooltip>
              </template>
            </el-table-column>
            
            <el-table-column label="Получатель" min-width="150">
              <template #default="{ row }">
                <el-tooltip :content="row.receiver" placement="top">
                  <span class="address-short">{{ formatAddress(row.receiver) }}</span>
                </el-tooltip>
              </template>
            </el-table-column>
            
            <el-table-column label="Статус" width="130">
              <template #default="{ row }">
                <el-tag 
                  :type="ShipmentStatusColors[row.status] as any" 
                  effect="dark"
                  size="small"
                >
                  <el-icon class="mr-1" v-if="row.status === ShipmentStatus.Received">
                    <Check />
                  </el-icon>
                  <el-icon class="mr-1" v-else-if="row.status === ShipmentStatus.InTransit">
                    <Van />
                  </el-icon>
                  {{ ShipmentStatusNames[row.status] }}
                </el-tag>
              </template>
            </el-table-column>
            
            <el-table-column label="Стоимость" width="120" align="right">
              <template #default="{ row }">
                <span class="cost-value">
                  {{ formatCost(row.totalCost) }} WEST
                </span>
              </template>
            </el-table-column>
            
            <el-table-column label="Действия" width="120" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="canReceive(row)"
                  type="success"
                  size="small"
                  @click.stop="handleReceive(row)"
                >
                  Получить
                </el-button>
                <el-button
                  v-if="canRefuse(row)"
                  type="danger"
                  size="small"
                  @click.stop="handleRefuse(row)"
                >
                  Отказаться
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty 
            v-if="filteredShipments.length === 0 && !shipmentsStore.isLoading"
            description="Отправления не найдены"
          />
        </el-tab-pane>
        
        <el-tab-pane label="Исходящие" name="outgoing">
          <el-table
            :data="outgoingShipments"
            stripe
            style="width: 100%"
            @row-click="handleRowClick"
            highlight-current-row
            class="clickable-rows"
          >
            <el-table-column prop="trackNumber" label="Трек-номер" min-width="180">
              <template #default="{ row }">
                <el-link type="primary" :underline="false">
                  {{ row.trackNumber }}
                </el-link>
              </template>
            </el-table-column>
            <el-table-column label="Получатель" min-width="150">
              <template #default="{ row }">
                <span class="address-short">{{ formatAddress(row.receiver) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="Статус" width="130">
              <template #default="{ row }">
                <el-tag :type="ShipmentStatusColors[row.status] as any" effect="dark" size="small">
                  {{ ShipmentStatusNames[row.status] }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="Стоимость" width="120" align="right">
              <template #default="{ row }">
                <span class="cost-value">{{ formatCost(row.totalCost) }} WEST</span>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty 
            v-if="outgoingShipments.length === 0"
            description="Нет исходящих отправлений"
          />
        </el-tab-pane>
        
        <el-tab-pane label="Входящие" name="incoming">
          <el-table
            :data="incomingShipments"
            stripe
            style="width: 100%"
            @row-click="handleRowClick"
            highlight-current-row
            class="clickable-rows"
          >
            <el-table-column prop="trackNumber" label="Трек-номер" min-width="180">
              <template #default="{ row }">
                <el-link type="primary" :underline="false">
                  {{ row.trackNumber }}
                </el-link>
              </template>
            </el-table-column>
            <el-table-column label="Отправитель" min-width="150">
              <template #default="{ row }">
                <span class="address-short">{{ formatAddress(row.sender) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="Статус" width="130">
              <template #default="{ row }">
                <el-tag :type="ShipmentStatusColors[row.status] as any" effect="dark" size="small">
                  {{ ShipmentStatusNames[row.status] }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="Действия" width="180" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="canReceive(row)"
                  type="success"
                  size="small"
                  @click.stop="handleReceive(row)"
                >
                  Получить
                </el-button>
                <el-button
                  v-if="canRefuse(row)"
                  type="danger"
                  size="small"
                  @click.stop="handleRefuse(row)"
                >
                  Отказаться
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          
          <el-empty 
            v-if="incomingShipments.length === 0"
            description="Нет входящих отправлений"
          />
        </el-tab-pane>
      </el-tabs>
    </el-card>
    
    <!-- Диалог подтверждения получения -->
    <el-dialog
      v-model="showReceiveDialog"
      title="Подтверждение получения"
      width="400px"
    >
      <p>Вы уверены, что хотите получить отправление <strong>{{ selectedShipment?.trackNumber }}</strong>?</p>
      <template #footer>
        <el-button @click="showReceiveDialog = false">Отмена</el-button>
        <el-button type="success" @click="confirmReceive" :loading="processing">
          Подтвердить получение
        </el-button>
      </template>
    </el-dialog>
    
    <!-- Диалог подтверждения отказа -->
    <el-dialog
      v-model="showRefuseDialog"
      title="Подтверждение отказа"
      width="400px"
    >
      <el-alert
        title="Внимание!"
        description="При отказе от отправления средства будут возвращены отправителю."
        type="warning"
        show-icon
        :closable="false"
        class="mb-2"
      />
      <p>Вы уверены, что хотите отказаться от отправления <strong>{{ selectedShipment?.trackNumber }}</strong>?</p>
      <template #footer>
        <el-button @click="showRefuseDialog = false">Отмена</el-button>
        <el-button type="danger" @click="confirmRefuse" :loading="processing">
          Подтвердить отказ
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useShipmentsStore } from '@/stores/shipments'
import { 
  ShipmentStatus, 
  ShipmentTypeNames, 
  ShipmentClassNames, 
  ShipmentStatusNames,
  ShipmentStatusColors,
  type Shipment 
} from '@/types/contract'
import { ElMessage } from 'element-plus'
import { Search, Box, Check, Van } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()
const shipmentsStore = useShipmentsStore()

const activeTab = ref('all')
const searchQuery = ref('')
const statusFilter = ref<number | null>(null)
const showReceiveDialog = ref(false)
const showRefuseDialog = ref(false)
const selectedShipment = ref<Shipment | null>(null)
const processing = ref(false)

const filteredShipments = computed(() => {
  let list = shipmentsStore.shipmentsList
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    list = list.filter(s => 
      s.trackNumber.toLowerCase().includes(query) ||
      s.sender.toLowerCase().includes(query) ||
      s.receiver.toLowerCase().includes(query)
    )
  }
  
  if (statusFilter.value !== null) {
    list = list.filter(s => s.status === statusFilter.value)
  }
  
  return list
})

const outgoingShipments = computed(() => shipmentsStore.outgoingShipments)
const incomingShipments = computed(() => shipmentsStore.incomingShipments)

function formatAddress(address: string): string {
  return `${address.slice(0, 8)}...${address.slice(-6)}`
}

function formatCost(cost: string): string {
  return parseFloat(cost) / 1e18
}

function handleSearch() {
  // Поиск выполняется автоматически через computed
}

function handleStatusFilter() {
  // Фильтр выполняется автоматически через computed
}

function handleRowClick(row: Shipment) {
  router.push(`/shipment/${row.trackNumber}`)
}

function canReceive(shipment: Shipment): boolean {
  const account = userStore.account.toLowerCase()
  return shipment.receiver.toLowerCase() === account && 
         shipment.status === ShipmentStatus.Delivered
}

function canRefuse(shipment: Shipment): boolean {
  const account = userStore.account.toLowerCase()
  return shipment.receiver.toLowerCase() === account && 
         (shipment.status === ShipmentStatus.Delivered || 
          shipment.status === ShipmentStatus.InTransit ||
          shipment.status === ShipmentStatus.Sent)
}

function handleReceive(shipment: Shipment) {
  selectedShipment.value = shipment
  showReceiveDialog.value = true
}

function handleRefuse(shipment: Shipment) {
  selectedShipment.value = shipment
  showRefuseDialog.value = true
}

async function confirmReceive() {
  if (!selectedShipment.value) return
  
  processing.value = true
  try {
    await shipmentsStore.receiveShipment(selectedShipment.value.trackNumber)
    ElMessage.success('Отправление успешно получено')
    showReceiveDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка получения отправления')
  } finally {
    processing.value = false
  }
}

async function confirmRefuse() {
  if (!selectedShipment.value) return
  
  processing.value = true
  try {
    await shipmentsStore.refuseShipment(selectedShipment.value.trackNumber)
    ElMessage.success('Отправление отказано, средства возвращены отправителю')
    showRefuseDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка отказа от отправления')
  } finally {
    processing.value = false
  }
}

onMounted(async () => {
  await shipmentsStore.loadAllShipments()
})
</script>

<style scoped>
.shipments-list {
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

.search-bar {
  display: flex;
  gap: 12px;
}

.search-bar .el-input {
  flex: 1;
}

.search-bar .el-select {
  width: 150px;
}

.clickable-rows :deep(.el-table__row) {
  cursor: pointer;
}

.address-short {
  font-family: monospace;
  font-size: 13px;
  color: #606266;
}

.cost-value {
  font-weight: 600;
  color: #409eff;
}

@media (max-width: 768px) {
  .search-bar {
    flex-direction: column;
    margin-top: 16px;
  }
  
  .search-bar .el-select {
    width: 100%;
  }
}
</style>
