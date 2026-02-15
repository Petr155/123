<template>
  <div class="profile-view">
    <el-page-header @back="$router.push('/')" class="mb-3">
      <template #content>
        <span class="page-title">Профиль пользователя</span>
      </template>
    </el-page-header>
    
    <el-row :gutter="24">
      <el-col :xs="24" :lg="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>Личные данные</span>
              <el-tag :type="roleTagType" effect="dark">
                {{ RoleNames[userStore.userRole] }}
              </el-tag>
            </div>
          </template>
          
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            size="large"
          >
            <el-form-item label="Адрес кошелька">
              <el-input
                :model-value="userStore.account"
                disabled
              >
                <template #append>
                  <el-button @click="copyAddress">
                    <el-icon><CopyDocument /></el-icon>
                  </el-button>
                </template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="ФИО" prop="name">
              <el-input
                v-model="form.name"
                placeholder="Иванов Иван Иванович"
                clearable
              />
            </el-form-item>
            
            <el-form-item label="Домашний адрес" prop="homeAddress">
              <el-input
                v-model="form.homeAddress"
                placeholder="г. Ростов-на-Дону, ул. Ленина, 1"
                type="textarea"
                :rows="2"
              />
            </el-form-item>
            
            <el-form-item v-if="userStore.isEmployee" label="Отделение">
              <el-input
                :model-value="userStore.officeId"
                disabled
              />
            </el-form-item>
            
            <el-divider />
            
            <el-form-item>
              <el-button
                type="primary"
                @click="handleSubmit"
                :loading="userStore.isLoading"
              >
                <el-icon class="mr-1"><Check /></el-icon>
                Сохранить изменения
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="8">
        <el-card class="mb-3">
          <template #header>
            <span>Статистика</span>
          </template>
          
          <div class="stats">
            <div class="stat-item">
              <span class="stat-label">Баланс:</span>
              <span class="stat-value">{{ userStore.formattedBalance }} WEST</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Отправлений:</span>
              <span class="stat-value">{{ outgoingCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Получено:</span>
              <span class="stat-value">{{ incomingCount }}</span>
            </div>
            <div class="stat-item">
              <span class="stat-label">Переводов:</span>
              <span class="stat-value">{{ transfersCount }}</span>
            </div>
          </div>
        </el-card>
        
        <el-card>
          <template #header>
            <span>Информация</span>
          </template>
          
          <div class="info">
            <p>Дата регистрации: {{ registrationDate }}</p>
            <p class="mt-2">Роль в системе определяется администратором.</p>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useShipmentsStore } from '@/stores/shipments'
import { useTransfersStore } from '@/stores/transfers'
import { Role, RoleNames } from '@/types/contract'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { CopyDocument, Check } from '@element-plus/icons-vue'

const userStore = useUserStore()
const shipmentsStore = useShipmentsStore()
const transfersStore = useTransfersStore()

const formRef = ref<FormInstance>()

const form = reactive({
  name: '',
  homeAddress: ''
})

const rules: FormRules = {
  name: [
    { required: true, message: 'Введите ФИО', trigger: 'blur' },
    { min: 3, max: 100, message: 'Длина от 3 до 100 символов', trigger: 'blur' }
  ],
  homeAddress: [
    { required: true, message: 'Введите адрес', trigger: 'blur' },
    { min: 10, max: 200, message: 'Длина от 10 до 200 символов', trigger: 'blur' }
  ]
}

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

const outgoingCount = computed(() => shipmentsStore.outgoingShipments.length)
const incomingCount = computed(() => shipmentsStore.incomingShipments.length)
const transfersCount = computed(() => transfersStore.transfersList.length)

const registrationDate = computed(() => {
  if (!userStore.user) return '-'
  // В реальном приложении здесь должна быть дата регистрации
  return 'Недавно'
})

function copyAddress() {
  navigator.clipboard.writeText(userStore.account)
  ElMessage.success('Адрес скопирован')
}

async function handleSubmit() {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await userStore.updateProfile(form.name, form.homeAddress)
        ElMessage.success('Профиль обновлен')
      } catch (error: any) {
        ElMessage.error(error.message || 'Ошибка обновления профиля')
      }
    }
  })
}

onMounted(async () => {
  // Загружаем текущие данные
  if (userStore.user) {
    form.name = userStore.user.name
    form.homeAddress = userStore.user.homeAddress
  }
  
  // Загружаем статистику
  await Promise.all([
    shipmentsStore.loadAllShipments(),
    transfersStore.loadUserTransfers()
  ])
})
</script>

<style scoped>
.profile-view {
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

.stats {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}

.stat-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.stat-label {
  color: #606266;
}

.stat-value {
  font-weight: 600;
  color: #409eff;
}

.info {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
}
</style>
