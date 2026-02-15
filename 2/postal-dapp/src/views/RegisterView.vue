<template>
  <div class="register">
    <el-card class="register-card" shadow="hover">
      <template #header>
        <div class="card-header">
          <el-icon :size="32" color="#409eff"><User /></el-icon>
          <h2>Регистрация в системе</h2>
          <p class="subtitle">Заполните данные для создания аккаунта</p>
        </div>
      </template>
      
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        size="large"
        @submit.prevent="handleSubmit"
      >
        <el-form-item label="ФИО" prop="name">
          <el-input
            v-model="form.name"
            placeholder="Иванов Иван Иванович"
            :prefix-icon="User"
            clearable
          />
        </el-form-item>
        
        <el-form-item label="Домашний адрес" prop="homeAddress">
          <el-input
            v-model="form.homeAddress"
            placeholder="г. Ростов-на-Дону, ул. Ленина, 1"
            :prefix-icon="Location"
            clearable
            type="textarea"
            :rows="2"
          />
        </el-form-item>
        
        <el-alert
          v-if="userStore.error"
          :title="userStore.error"
          type="error"
          show-icon
          :closable="false"
          class="mb-2"
        />
        
        <el-form-item>
          <el-button
            type="primary"
            native-type="submit"
            :loading="userStore.isLoading"
            class="submit-btn"
          >
            <el-icon class="mr-1"><Check /></el-icon>
            Зарегистрироваться
          </el-button>
        </el-form-item>
        
        <div class="form-footer">
          <p>Уже зарегистрированы? <el-link type="primary" @click="$router.push('/')">Войти</el-link></p>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { User, Location, Check } from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()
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
    { required: true, message: 'Введите домашний адрес', trigger: 'blur' },
    { min: 10, max: 200, message: 'Длина от 10 до 200 символов', trigger: 'blur' }
  ]
}

async function handleSubmit() {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await userStore.register(form.name, form.homeAddress)
        ElMessage.success('Регистрация прошла успешно!')
        router.push('/')
      } catch (error: any) {
        ElMessage.error(error.message || 'Ошибка регистрации')
      }
    }
  })
}
</script>

<style scoped>
.register {
  max-width: 480px;
  margin: 0 auto;
  padding: 40px 20px;
}

.register-card {
  border-radius: 12px;
}

.card-header {
  text-align: center;
  padding: 20px 0;
}

.card-header h2 {
  margin: 16px 0 8px;
  font-size: 24px;
  color: #303133;
}

.subtitle {
  color: #909399;
  font-size: 14px;
}

.submit-btn {
  width: 100%;
  margin-top: 16px;
}

.form-footer {
  text-align: center;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #ebeef5;
  color: #606266;
}
</style>
