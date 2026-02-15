<template>
  <div class="employees-view">
    <!-- Заголовок -->
    <el-row :gutter="16" class="mb-3" align="middle">
      <el-col :xs="24" :md="12">
        <h1 class="page-title">
          <el-icon class="mr-1"><UserFilled /></el-icon>
          Управление сотрудниками
        </h1>
      </el-col>
      <el-col :xs="24" :md="12" class="text-right">
        <el-button type="primary" @click="showAddDialog = true">
          <el-icon class="mr-1"><Plus /></el-icon>
          Добавить сотрудника
        </el-button>
      </el-col>
    </el-row>
    
    <!-- Таблица сотрудников -->
    <el-card shadow="never">
      <el-table
        v-loading="adminStore.isLoading"
        :data="adminStore.employeesList"
        stripe
        style="width: 100%"
      >
        <el-table-column label="Адрес" min-width="200">
          <template #default="{ row }">
            <el-tooltip :content="row.address">
              <span class="address">{{ row.address }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        
        <el-table-column prop="user.name" label="ФИО" min-width="180" />
        
        <el-table-column prop="user.homeAddress" label="Адрес" min-width="200">
          <template #default="{ row }">
            <span class="address-text">{{ row.user.homeAddress }}</span>
          </template>
        </el-table-column>
        
        <el-table-column label="Отделение" width="150">
          <template #default="{ row }">
            <el-tag type="warning" effect="plain">
              {{ row.employee.officeId }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="Баланс" width="150" align="right">
          <template #default="{ row }">
            <span class="balance">{{ formatBalance(row.user.balance) }} WEST</span>
          </template>
        </el-table-column>
        
        <el-table-column label="Действия" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              link
              @click="handleChangeOffice(row)"
            >
              Изменить ПО
            </el-button>
            <el-button
              type="danger"
              size="small"
              link
              @click="handleRemove(row)"
            >
              Удалить
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <el-empty 
        v-if="adminStore.employeesList.length === 0 && !adminStore.isLoading"
        description="Сотрудники не найдены"
      />
    </el-card>
    
    <!-- Диалог добавления сотрудника -->
    <el-dialog
      v-model="showAddDialog"
      title="Добавление сотрудника"
      width="500px"
    >
      <el-form
        ref="addFormRef"
        :model="addForm"
        :rules="addRules"
        label-position="top"
      >
        <el-form-item label="Адрес кошелька" prop="address">
          <el-input
            v-model="addForm.address"
            placeholder="0x..."
            clearable
          />
        </el-form-item>
        
        <el-form-item label="ФИО" prop="name">
          <el-input
            v-model="addForm.name"
            placeholder="Иванов Иван Иванович"
            clearable
          />
        </el-form-item>
        
        <el-form-item label="Домашний адрес" prop="homeAddress">
          <el-input
            v-model="addForm.homeAddress"
            placeholder="г. Ростов-на-Дону, ул. Ленина, 1"
            type="textarea"
            :rows="2"
          />
        </el-form-item>
        
        <el-form-item label="Индекс отделения" prop="officeIndex">
          <el-select
            v-model="addForm.officeIndex"
            filterable
            placeholder="Выберите индекс"
            style="width: 100%"
          >
            <el-option
              v-for="item in postalIndexes"
              :key="item.value"
              :label="`${item.value} - ${item.label}`"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">Отмена</el-button>
        <el-button 
          type="primary" 
          @click="confirmAdd"
          :loading="adminStore.isLoading"
        >
          Добавить
        </el-button>
      </template>
    </el-dialog>
    
    <!-- Диалог изменения отделения -->
    <el-dialog
      v-model="showChangeOfficeDialog"
      title="Изменение отделения"
      width="400px"
    >
      <p class="mb-2">
        Сотрудник: <strong>{{ selectedEmployee?.user.name }}</strong><br>
        Текущее отделение: <strong>{{ selectedEmployee?.employee.officeId }}</strong>
      </p>
      <el-form label-position="top">
        <el-form-item label="Новый индекс отделения">
          <el-select
            v-model="newOfficeIndex"
            filterable
            placeholder="Выберите индекс"
            style="width: 100%"
          >
            <el-option
              v-for="item in postalIndexes"
              :key="item.value"
              :label="`${item.value} - ${item.label}`"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showChangeOfficeDialog = false">Отмена</el-button>
        <el-button 
          type="primary" 
          @click="confirmChangeOffice"
          :loading="adminStore.isLoading"
        >
          Изменить
        </el-button>
      </template>
    </el-dialog>
    
    <!-- Диалог подтверждения удаления -->
    <el-dialog
      v-model="showRemoveDialog"
      title="Подтверждение удаления"
      width="400px"
    >
      <el-alert
        title="Внимание!"
        description="Это действие нельзя отменить. Сотрудник потеряет доступ к системе."
        type="warning"
        show-icon
        :closable="false"
        class="mb-2"
      />
      <p>
        Вы уверены, что хотите удалить сотрудника 
        <strong>{{ selectedEmployee?.user.name }}</strong>?
      </p>
      <template #footer>
        <el-button @click="showRemoveDialog = false">Отмена</el-button>
        <el-button 
          type="danger" 
          @click="confirmRemove"
          :loading="adminStore.isLoading"
        >
          Удалить
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useAdminStore } from '@/stores/admin'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { UserFilled, Plus } from '@element-plus/icons-vue'
import { web3Service } from '@/services/web3.service'

const adminStore = useAdminStore()

// Диалоги
const showAddDialog = ref(false)
const showChangeOfficeDialog = ref(false)
const showRemoveDialog = ref(false)
const selectedEmployee = ref<any>(null)
const newOfficeIndex = ref('')

// Форма добавления
const addFormRef = ref<FormInstance>()
const addForm = reactive({
  address: '',
  name: '',
  homeAddress: '',
  officeIndex: ''
})

const addRules: FormRules = {
  address: [
    { required: true, message: 'Введите адрес', trigger: 'blur' },
    { 
      validator: (rule, value, callback) => {
        if (!web3Service.isValidAddress(value)) {
          callback(new Error('Неверный формат адреса'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  name: [
    { required: true, message: 'Введите ФИО', trigger: 'blur' },
    { min: 3, max: 100, message: 'Длина от 3 до 100 символов', trigger: 'blur' }
  ],
  homeAddress: [
    { required: true, message: 'Введите адрес', trigger: 'blur' },
    { min: 10, max: 200, message: 'Длина от 10 до 200 символов', trigger: 'blur' }
  ],
  officeIndex: [
    { required: true, message: 'Выберите индекс', trigger: 'change' }
  ]
}

// Почтовые индексы
const postalIndexes = [
  { value: '344000', label: 'Ростов-на-Дону (главное)' },
  { value: '347900', label: 'Таганрог (главное)' },
  { value: '347901', label: 'Таганрог (Почтамт №1)' },
  { value: '347902', label: 'Таганрог (Почтамт №2)' },
  { value: '347903', label: 'Таганрог (Почтамт №3)' },
  { value: '346770', label: 'Батайск (главное)' },
  { value: '346771', label: 'Батайск (Почтамт №1)' },
  { value: '346772', label: 'Батайск (Почтамт №2)' },
  { value: '346773', label: 'Батайск (Почтамт №3)' },
  { value: '343760', label: 'Волгодонск (главное)' },
  { value: '343761', label: 'Волгодонск (Почтамт №1)' },
  { value: '343762', label: 'Волгодонск (Почтамт №2)' },
  { value: '343763', label: 'Волгодонск (Почтамт №3)' },
  { value: '346780', label: 'Азов (главное)' },
  { value: '346781', label: 'Азов (Почтамт №1)' },
  { value: '346782', label: 'Азов (Почтамт №2)' },
  { value: '346783', label: 'Азов (Почтамт №3)' }
]

function formatBalance(balance: string): string {
  return (parseFloat(balance) / 1e18).toFixed(2)
}

function handleChangeOffice(employee: any) {
  selectedEmployee.value = employee
  newOfficeIndex.value = employee.employee.officeId.replace('RR', '')
  showChangeOfficeDialog.value = true
}

function handleRemove(employee: any) {
  selectedEmployee.value = employee
  showRemoveDialog.value = true
}

async function confirmAdd() {
  if (!addFormRef.value) return
  
  await addFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await adminStore.addEmployee(
          addForm.address,
          addForm.name,
          addForm.homeAddress,
          addForm.officeIndex
        )
        ElMessage.success('Сотрудник успешно добавлен')
        showAddDialog.value = false
        addFormRef.value?.resetFields()
      } catch (error: any) {
        ElMessage.error(error.message || 'Ошибка добавления сотрудника')
      }
    }
  })
}

async function confirmChangeOffice() {
  if (!selectedEmployee.value || !newOfficeIndex.value) return
  
  try {
    await adminStore.changeEmployeeOffice(
      selectedEmployee.value.address,
      newOfficeIndex.value
    )
    ElMessage.success('Отделение изменено')
    showChangeOfficeDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка изменения отделения')
  }
}

async function confirmRemove() {
  if (!selectedEmployee.value) return
  
  try {
    await adminStore.removeEmployee(selectedEmployee.value.address)
    ElMessage.success('Сотрудник удален')
    showRemoveDialog.value = false
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка удаления сотрудника')
  }
}

onMounted(async () => {
  await adminStore.loadEmployees()
})
</script>

<style scoped>
.employees-view {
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

.text-right {
  text-align: right;
}

.address {
  font-family: monospace;
  font-size: 13px;
  color: #606266;
}

.address-text {
  font-size: 13px;
  color: #606266;
}

.balance {
  font-weight: 600;
  color: #409eff;
}

@media (max-width: 768px) {
  .text-right {
    text-align: left;
    margin-top: 16px;
  }
}
</style>
