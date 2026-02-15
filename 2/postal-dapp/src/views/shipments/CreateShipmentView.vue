<template>
  <div class="create-shipment">
    <el-page-header @back="$router.push('/shipments')" class="mb-3">
      <template #content>
        <span class="page-title">Создание отправления</span>
      </template>
    </el-page-header>
    
    <el-row :gutter="24">
      <el-col :xs="24" :lg="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>Форма создания отправления</span>
              <el-tag type="warning" effect="plain">Только для сотрудников</el-tag>
            </div>
          </template>
          
          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            size="large"
          >
            <el-divider content-position="left">Участники</el-divider>
            
            <el-row :gutter="16">
              <el-col :xs="24" :md="12">
                <el-form-item label="Адрес отправителя" prop="sender">
                  <el-input
                    v-model="form.sender"
                    placeholder="0x..."
                    clearable
                  />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :md="12">
                <el-form-item label="Адрес получателя" prop="receiver">
                  <el-input
                    v-model="form.receiver"
                    placeholder="0x..."
                    clearable
                  />
                </el-form-item>
              </el-col>
            </el-row>
            
            <el-divider content-position="left">Параметры отправления</el-divider>
            
            <el-row :gutter="16">
              <el-col :xs="24" :md="8">
                <el-form-item label="Тип" prop="shipmentType">
                  <el-select v-model="form.shipmentType" style="width: 100%">
                    <el-option
                      v-for="(name, value) in ShipmentTypeNames"
                      :key="value"
                      :label="name"
                      :value="Number(value)"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :md="8">
                <el-form-item label="Класс" prop="classType">
                  <el-select v-model="form.classType" style="width: 100%">
                    <el-option
                      v-for="(name, value) in ShipmentClassNames"
                      :key="value"
                      :label="name"
                      :value="Number(value)"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :xs="24" :md="8">
                <el-form-item label="Вес (граммы)" prop="weight">
                  <el-input-number
                    v-model="form.weight"
                    :min="1"
                    :max="10000"
                    style="width: 100%"
                  />
                </el-form-item>
              </el-col>
            </el-row>
            
            <el-form-item label="Объявленная ценность (WEST)" prop="declaredValue">
              <el-input-number
                v-model="form.declaredValue"
                :min="0"
                :precision="2"
                :step="0.1"
                style="width: 100%"
              />
            </el-form-item>
            
            <el-divider content-position="left">Адрес назначения</el-divider>
            
            <el-row :gutter="16">
              <el-col :xs="24" :md="12">
                <el-form-item label="Индекс" prop="destIndex">
                  <el-select
                    v-model="form.destIndex"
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
              </el-col>
              <el-col :xs="24" :md="12">
                <el-form-item label="Город" prop="destCity">
                  <el-input v-model="form.destCity" placeholder="Например: Ростов-на-Дону" />
                </el-form-item>
              </el-col>
            </el-row>
            
            <el-row :gutter="16">
              <el-col :xs="24" :md="12">
                <el-form-item label="Улица" prop="destStreet">
                  <el-input v-model="form.destStreet" placeholder="Например: ул. Ленина" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :md="12">
                <el-form-item label="Дом" prop="destHouse">
                  <el-input v-model="form.destHouse" placeholder="Например: 10" />
                </el-form-item>
              </el-col>
            </el-row>
            
            <el-divider content-position="left">Адрес отправления</el-divider>
            
            <el-row :gutter="16">
              <el-col :xs="24" :md="8">
                <el-form-item label="Город" prop="sourceCity">
                  <el-input v-model="form.sourceCity" placeholder="Например: Таганрог" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :md="8">
                <el-form-item label="Улица" prop="sourceStreet">
                  <el-input v-model="form.sourceStreet" placeholder="Например: ул. Чехова" />
                </el-form-item>
              </el-col>
              <el-col :xs="24" :md="8">
                <el-form-item label="Дом" prop="sourceHouse">
                  <el-input v-model="form.sourceHouse" placeholder="Например: 5" />
                </el-form-item>
              </el-col>
            </el-row>
            
            <!-- Предварительный расчет стоимости -->
            <el-divider content-position="left">Расчет стоимости</el-divider>
            
            <div class="cost-preview">
              <div class="cost-row">
                <span>Стоимость доставки ({{ ShipmentClassNames[form.classType] }}):</span>
                <span>{{ calculateDeliveryCost() }} WEST</span>
              </div>
              <div class="cost-row">
                <span>Страховка (10% от ценности):</span>
                <span>{{ (form.declaredValue * 0.1).toFixed(4) }} WEST</span>
              </div>
              <div class="cost-row total">
                <span>Итого к оплате:</span>
                <span class="total-amount">{{ calculateTotalCost() }} WEST</span>
              </div>
            </div>
            
            <el-alert
              v-if="shipmentsStore.error"
              :title="shipmentsStore.error"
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
                :loading="shipmentsStore.isLoading"
              >
                <el-icon class="mr-1"><Box /></el-icon>
                Создать отправление
              </el-button>
              <el-button size="large" @click="$router.push('/shipments')">
                Отмена
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
      
      <el-col :xs="24" :lg="8">
        <el-card>
          <template #header>
            <span>Справка</span>
          </template>
          
          <div class="help-section">
            <h4>Тарифы на доставку</h4>
            <el-table :data="tariffs" size="small">
              <el-table-column prop="class" label="Класс" />
              <el-table-column prop="cost" label="Стоимость за кг" />
              <el-table-column prop="days" label="Срок" />
            </el-table>
          </div>
          
          <el-divider />
          
          <div class="help-section">
            <h4>Ограничения</h4>
            <ul class="help-list">
              <li>Максимальный вес: 10 кг (10000 г)</li>
              <li>Страховка: 10% от объявленной ценности</li>
              <li>Отправитель должен быть зарегистрирован</li>
              <li>У отправителя должен быть достаточный баланс</li>
            </ul>
          </div>
          
          <el-divider />
          
          <div class="help-section">
            <h4>Ваше отделение</h4>
            <p class="office-info">
              <strong>{{ userStore.officeId }}</strong>
            </p>
          </div>
        </el-card>
      </el-col>
    </el-row>
    
    <!-- Диалог успешного создания -->
    <el-dialog
      v-model="showSuccessDialog"
      title="Отправление создано!"
      width="500px"
      :close-on-click-modal="false"
      :show-close="false"
    >
      <el-result
        icon="success"
        :title="`Трек-номер: ${createdTrackNumber}`"
        sub-title="Отправление успешно создано и зарегистрировано в системе"
      />
      <template #footer>
        <el-button @click="showSuccessDialog = false; $router.push('/shipments')">
          К списку отправлений
        </el-button>
        <el-button type="primary" @click="showSuccessDialog = false; resetForm()">
          Создать еще
        </el-button>
        <el-button type="success" @click="$router.push(`/shipment/${createdTrackNumber}`)">
          Просмотреть детали
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useUserStore } from '@/stores/user'
import { useShipmentsStore } from '@/stores/shipments'
import { 
  ShipmentType, 
  ShipmentClass, 
  ShipmentTypeNames, 
  ShipmentClassNames,
  type ShipmentInput 
} from '@/types/contract'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { Box } from '@element-plus/icons-vue'
import { web3Service } from '@/services/web3.service'

const userStore = useUserStore()
const shipmentsStore = useShipmentsStore()
const formRef = ref<FormInstance>()

const form = reactive({
  sender: '',
  receiver: '',
  shipmentType: ShipmentType.Package,
  classType: ShipmentClass.Third,
  weight: 500,
  declaredValue: 0,
  destIndex: '',
  destCity: '',
  destStreet: '',
  destHouse: '',
  sourceCity: '',
  sourceStreet: '',
  sourceHouse: ''
})

const rules: FormRules = {
  sender: [
    { required: true, message: 'Введите адрес отправителя', trigger: 'blur' },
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
  receiver: [
    { required: true, message: 'Введите адрес получателя', trigger: 'blur' },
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
  destIndex: [{ required: true, message: 'Выберите индекс', trigger: 'change' }],
  destCity: [{ required: true, message: 'Введите город', trigger: 'blur' }],
  destStreet: [{ required: true, message: 'Введите улицу', trigger: 'blur' }],
  destHouse: [{ required: true, message: 'Введите дом', trigger: 'blur' }],
  sourceCity: [{ required: true, message: 'Введите город', trigger: 'blur' }],
  sourceStreet: [{ required: true, message: 'Введите улицу', trigger: 'blur' }],
  sourceHouse: [{ required: true, message: 'Введите дом', trigger: 'blur' }]
}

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

const tariffs = [
  { class: '1 класс', cost: '0.5 WEST', days: '5 дней' },
  { class: '2 класс', cost: '0.3 WEST', days: '10 дней' },
  { class: '3 класс', cost: '0.1 WEST', days: '15 дней' }
]

const showSuccessDialog = ref(false)
const createdTrackNumber = ref('')

function calculateDeliveryCost(): string {
  const weightKg = form.weight / 1000
  let costPerKg = 0.1 // 3 класс
  if (form.classType === ShipmentClass.First) costPerKg = 0.5
  else if (form.classType === ShipmentClass.Second) costPerKg = 0.3
  return (weightKg * costPerKg).toFixed(4)
}

function calculateTotalCost(): string {
  const delivery = parseFloat(calculateDeliveryCost())
  const insurance = form.declaredValue * 0.1
  return (delivery + insurance).toFixed(4)
}

async function handleSubmit() {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const input: ShipmentInput = {
          sender: form.sender,
          receiver: form.receiver,
          shipmentType: form.shipmentType,
          classType: form.classType,
          weight: form.weight.toString(),
          declaredValue: web3Service.toWei(form.declaredValue.toString()),
          destIndex: form.destIndex,
          destCity: form.destCity,
          destStreet: form.destStreet,
          destHouse: form.destHouse,
          sourceCity: form.sourceCity,
          sourceStreet: form.sourceStreet,
          sourceHouse: form.sourceHouse
        }
        
        const trackNumber = await shipmentsStore.createShipment(input)
        createdTrackNumber.value = trackNumber
        showSuccessDialog.value = true
        ElMessage.success('Отправление успешно создано')
      } catch (error: any) {
        ElMessage.error(error.message || 'Ошибка создания отправления')
      }
    }
  })
}

function resetForm() {
  formRef.value?.resetFields()
  form.weight = 500
  form.declaredValue = 0
  form.shipmentType = ShipmentType.Package
  form.classType = ShipmentClass.Third
}
</script>

<style scoped>
.create-shipment {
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

.cost-preview {
  background: #f5f7fa;
  padding: 20px;
  border-radius: 8px;
  margin: 20px 0;
}

.cost-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px dashed #dcdfe6;
}

.cost-row.total {
  border-bottom: none;
  border-top: 2px solid #409eff;
  margin-top: 8px;
  padding-top: 16px;
  font-weight: 600;
  font-size: 16px;
}

.total-amount {
  color: #409eff;
  font-size: 20px;
  font-weight: 700;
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

.office-info {
  font-size: 18px;
  color: #409eff;
  margin: 0;
}
</style>
