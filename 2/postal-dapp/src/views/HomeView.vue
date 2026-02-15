<template>
  <div class="home">
    <!-- Не подключен кошелек -->
    <template v-if="!userStore.isConnected">
      <el-result
        icon="info"
        title="Добро пожаловать в Почта-Сервис"
        sub-title="Подключите MetaMask для начала работы"
      >
        <template #extra>
          <el-button type="primary" size="large" @click="connectWallet">
            <el-icon class="mr-1"><Connection /></el-icon>
            Подключить MetaMask
          </el-button>
          <p class="mt-2 text-gray">
            Убедитесь, что MetaMask установлен и настроен на сеть localhost:8545 (chainId: 1337)
          </p>
        </template>
      </el-result>
    </template>
    
    <!-- Не зарегистрирован -->
    <template v-else-if="!userStore.isRegistered">
      <el-result
        icon="warning"
        title="Аккаунт не зарегистрирован"
        sub-title="Для использования системы необходимо зарегистрироваться"
      >
        <template #extra>
          <el-button type="primary" size="large" @click="$router.push('/register')">
            <el-icon class="mr-1"><User /></el-icon>
            Зарегистрироваться
          </el-button>
        </template>
      </el-result>
    </template>
    
    <!-- Главная панель -->
    <template v-else>
      <!-- Инициализация системы (только для админа) -->
      <el-alert
        v-if="userStore.isAdmin && !adminStore.systemInitialized"
        title="Система не инициализирована"
        description="Необходимо инициализировать систему с тестовыми данными"
        type="warning"
        show-icon
        :closable="false"
        class="mb-3"
      >
        <template #default>
          <el-button 
            type="primary" 
            class="mt-2"
            @click="showInitDialog = true"
            :loading="adminStore.isLoading"
          >
            Инициализировать систему
          </el-button>
        </template>
      </el-alert>
      
      <!-- Приветствие -->
      <el-row :gutter="24" class="mb-3">
        <el-col :span="24">
          <el-card class="welcome-card">
            <div class="welcome-content">
              <div>
                <h1 class="welcome-title">
                  Добро пожаловать, {{ userStore.user?.name }}!
                </h1>
                <p class="welcome-subtitle">
                  {{ roleDescription }}
                </p>
              </div>
              <el-avatar 
                :size="80" 
                :icon="UserFilled"
                :style="{ background: avatarColor }"
              />
            </div>
          </el-card>
        </el-col>
      </el-row>
      
      <!-- Статистика -->
      <el-row :gutter="24" class="mb-3">
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-icon" style="background: #409eff;">
              <el-icon :size="32" color="#fff"><Box /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ outgoingShipments.length }}</div>
              <div class="stat-label">Исходящие отправления</div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-icon" style="background: #67c23a;">
              <el-icon :size="32" color="#fff"><Inbox /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ incomingShipments.length }}</div>
              <div class="stat-label">Входящие отправления</div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-icon" style="background: #e6a23c;">
              <el-icon :size="32" color="#fff"><Money /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ pendingTransfers.length }}</div>
              <div class="stat-label">Ожидающие переводы</div>
            </div>
          </el-card>
        </el-col>
        
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card class="stat-card" shadow="hover">
            <div class="stat-icon" style="background: #909399;">
              <el-icon :size="32" color="#fff"><Bell /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ userStore.unreadNotifications }}</div>
              <div class="stat-label">Новые уведомления</div>
            </div>
          </el-card>
        </el-col>
      </el-row>
      
      <!-- Быстрые действия -->
      <el-row :gutter="24">
        <el-col :xs="24" :lg="12">
          <el-card class="action-card">
            <template #header>
              <div class="card-header">
                <span>Быстрые действия</span>
              </div>
            </template>
            <div class="action-buttons">
              <el-button 
                v-if="userStore.isEmployee"
                type="primary" 
                plain
                @click="$router.push('/create-shipment')"
              >
                <el-icon class="mr-1"><Plus /></el-icon>
                Создать отправление
              </el-button>
              <el-button type="success" plain @click="$router.push('/create-transfer')">
                <el-icon class="mr-1"><Money /></el-icon>
                Создать перевод
              </el-button>
              <el-button type="info" plain @click="$router.push('/shipments')">
                <el-icon class="mr-1"><List /></el-icon>
                Все отправления
              </el-button>
              <el-button type="warning" plain @click="$router.push('/transfers')">
                <el-icon class="mr-1"><Wallet /></el-icon>
                Мои переводы
              </el-button>
            </div>
          </el-card>
        </el-col>
        
        <el-col :xs="24" :lg="12">
          <el-card class="info-card">
            <template #header>
              <div class="card-header">
                <span>Информация о системе</span>
              </div>
            </template>
            <div class="info-list">
              <div class="info-item">
                <span class="info-label">Адрес кошелька:</span>
                <span class="info-value">{{ userStore.account }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Роль:</span>
                <el-tag :type="roleTagType" effect="dark">
                  {{ RoleNames[userStore.userRole] }}
                </el-tag>
              </div>
              <div v-if="userStore.isEmployee" class="info-item">
                <span class="info-label">Отделение:</span>
                <span class="info-value">{{ userStore.officeId }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">Баланс:</span>
                <span class="info-value highlight">
                  {{ userStore.formattedBalance }} WEST
                </span>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </template>
    
    <!-- Диалог инициализации системы -->
    <el-dialog
      v-model="showInitDialog"
      title="Инициализация системы"
      width="500px"
    >
      <p class="mb-2">
        Введите адреса для инициализации системы тестовыми данными:
      </p>
      <el-form :model="initForm" label-position="top">
        <el-form-item label="Сотрудник 1 (Петров)">
          <el-input 
            v-model="initForm.employee1" 
            placeholder="0x..."
          />
        </el-form-item>
        <el-form-item label="Сотрудник 2 (Антонов)">
          <el-input 
            v-model="initForm.employee2" 
            placeholder="0x..."
          />
        </el-form-item>
        <el-form-item label="Пользователь (Юрьев)">
          <el-input 
            v-model="initForm.user1" 
            placeholder="0x..."
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showInitDialog = false">Отмена</el-button>
        <el-button 
          type="primary" 
          @click="initializeSystem"
          :loading="adminStore.isLoading"
          :disabled="!isInitFormValid"
        >
          Инициализировать
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useAdminStore } from '@/stores/admin'
import { useShipmentsStore } from '@/stores/shipments'
import { useTransfersStore } from '@/stores/transfers'
import { Role, RoleNames } from '@/types/contract'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const adminStore = useAdminStore()
const shipmentsStore = useShipmentsStore()
const transfersStore = useTransfersStore()

const showInitDialog = ref(false)
const initForm = ref({
  employee1: '',
  employee2: '',
  user1: ''
})

const isInitFormValid = computed(() => {
  return initForm.value.employee1 && 
         initForm.value.employee2 && 
         initForm.value.user1
})

const roleDescription = computed(() => {
  switch (userStore.userRole) {
    case Role.Admin:
      return 'Вы имеете полный доступ к управлению системой'
    case Role.Employee:
      return 'Вы можете создавать и обрабатывать почтовые отправления'
    case Role.User:
      return 'Вы можете отправлять и получать отправления, совершать переводы'
    default:
      return ''
  }
})

const roleTagType = computed(() => {
  switch (userStore.userRole) {
    case Role.Admin:
      return 'danger'
    case Role.Employee:
      return 'warning'
    case Role.User:
      return 'success'
    default:
      return 'info'
  }
})

const avatarColor = computed(() => {
  switch (userStore.userRole) {
    case Role.Admin:
      return '#f56c6c'
    case Role.Employee:
      return '#e6a23c'
    case Role.User:
      return '#67c23a'
    default:
      return '#909399'
  }
})

const outgoingShipments = computed(() => shipmentsStore.outgoingShipments)
const incomingShipments = computed(() => shipmentsStore.incomingShipments)
const pendingTransfers = computed(() => [
  ...transfersStore.pendingIncoming,
  ...transfersStore.pendingOutgoing
])

async function connectWallet() {
  await userStore.init()
  if (!userStore.isConnected) {
    ElMessage.error('Не удалось подключиться к MetaMask. Убедитесь, что расширение установлено.')
  }
}

async function initializeSystem() {
  try {
    await adminStore.initSystem(
      initForm.value.employee1,
      initForm.value.employee2,
      initForm.value.user1
    )
    ElMessage.success('Система успешно инициализирована')
    showInitDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка инициализации системы')
  }
}

onMounted(async () => {
  if (userStore.isRegistered) {
    await Promise.all([
      shipmentsStore.loadAllShipments(),
      transfersStore.loadUserTransfers()
    ])
    
    if (userStore.isAdmin) {
      await adminStore.checkInitialization()
    }
  }
})
</script>

<style scoped>
.home {
  max-width: 1400px;
  margin: 0 auto;
}

.welcome-card {
  background: linear-gradient(135deg, #409eff 0%, #1677ff 100%);
  color: #fff;
}

.welcome-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.welcome-title {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #fff;
}

.welcome-subtitle {
  font-size: 16px;
  opacity: 0.9;
  color: #fff;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: #303133;
  line-height: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 4px;
}

.action-card, .info-card {
  height: 100%;
}

.card-header {
  font-size: 16px;
  font-weight: 600;
}

.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}

.info-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.info-label {
  color: #606266;
  font-size: 14px;
}

.info-value {
  color: #303133;
  font-weight: 500;
  font-family: monospace;
  font-size: 14px;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-value.highlight {
  color: #409eff;
  font-size: 16px;
  font-weight: 600;
}

.text-gray {
  color: #909399;
}

@media (max-width: 768px) {
  .welcome-content {
    flex-direction: column;
    text-align: center;
    gap: 16px;
  }
  
  .welcome-title {
    font-size: 22px;
  }
  
  .stat-card {
    margin-bottom: 16px;
  }
}
</style>
