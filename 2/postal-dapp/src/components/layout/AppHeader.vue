<template>
  <div class="header">
    <!-- Logo -->
    <div class="header-logo" @click="$router.push('/')">
      <el-icon :size="28" color="#fff"><MessageBox /></el-icon>
      <span class="logo-text">Почта-Сервис</span>
    </div>
    
    <!-- Right Section -->
    <div class="header-right">
      <!-- Баланс (только для авторизованных) -->
      <template v-if="userStore.isRegistered">
        <el-tooltip content="Ваш баланс WEST" placement="bottom">
          <div class="balance-badge">
            <el-icon :size="18"><Wallet /></el-icon>
            <span class="balance-text">{{ userStore.formattedBalance }} WEST</span>
            <el-button 
              type="warning" 
              size="small" 
              class="deposit-btn"
              @click="handleDeposit"
              :loading="userStore.isLoading"
            >
              +10
            </el-button>
          </div>
        </el-tooltip>
        
        <!-- Уведомления -->
        <el-badge 
          :value="userStore.unreadNotifications" 
          :hidden="userStore.unreadNotifications === 0"
          class="notification-badge"
        >
          <el-button 
            circle 
            type="info" 
            plain
            @click="$router.push('/notifications')"
          >
            <el-icon><Bell /></el-icon>
          </el-button>
        </el-badge>
      </template>
      
      <!-- Адрес кошелька -->
      <div class="wallet-info">
        <el-icon :size="18"><Wallet /></el-icon>
        <span class="wallet-address">
          {{ formatAddress(userStore.account) }}
        </span>
        <el-tag 
          v-if="userStore.isRegistered" 
          :type="roleTagType"
          size="small"
          effect="dark"
        >
          {{ roleName }}
        </el-tag>
        <el-tag v-else type="info" size="small">Не подключен</el-tag>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { Role, RoleNames } from '@/types/contract'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()

const roleName = computed(() => {
  return RoleNames[userStore.userRole] || 'Неизвестно'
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

function formatAddress(address: string): string {
  if (!address) return 'Не подключен'
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

async function handleDeposit() {
  try {
    await userStore.deposit()
    ElMessage.success('Баланс успешно пополнен на 10 WEST')
  } catch (error: any) {
    ElMessage.error(error.message || 'Ошибка пополнения баланса')
  }
}
</script>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  padding: 0 24px;
  color: #fff;
}

.header-logo {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.header-logo:hover {
  opacity: 0.9;
}

.logo-text {
  font-size: 20px;
  font-weight: 600;
  color: #fff;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.balance-badge {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.15);
  padding: 6px 12px;
  border-radius: 20px;
  backdrop-filter: blur(10px);
}

.balance-text {
  font-weight: 500;
  color: #fff;
}

.deposit-btn {
  margin-left: 4px;
  font-size: 12px;
  padding: 2px 8px;
}

.notification-badge {
  margin: 0 8px;
}

.wallet-info {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.1);
  padding: 8px 16px;
  border-radius: 20px;
}

.wallet-address {
  font-family: monospace;
  font-size: 14px;
}

@media (max-width: 768px) {
  .header {
    padding: 0 16px;
  }
  
  .logo-text {
    font-size: 16px;
  }
  
  .wallet-address {
    display: none;
  }
  
  .balance-text {
    display: none;
  }
}
</style>
