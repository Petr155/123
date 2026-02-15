<template>
  <div class="notifications-view">
    <el-page-header @back="$router.push('/')" class="mb-3">
      <template #content>
        <span class="page-title">
          <el-icon class="mr-1"><Bell /></el-icon>
          Уведомления
        </span>
      </template>
    </el-page-header>
    
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>Все уведомления</span>
          <div class="header-actions">
            <el-button 
              type="primary" 
              link
              @click="markAllRead"
              :disabled="unreadCount === 0"
            >
              Отметить все прочитанными
            </el-button>
            <el-button 
              type="danger" 
              link
              @click="clearAll"
              :disabled="notifications.length === 0"
            >
              Очистить все
            </el-button>
          </div>
        </div>
      </template>
      
      <el-timeline v-if="notifications.length > 0">
        <el-timeline-item
          v-for="(notification, index) in sortedNotifications"
          :key="index"
          :type="notification.read ? 'info' : 'primary'"
          :icon="notification.read ? '' : Bell"
        >
          <el-card 
            :class="['notification-card', { unread: !notification.read }]"
            shadow="hover"
            @click="markRead(index)"
          >
            <div class="notification-content">
              <div class="notification-header">
                <span class="notification-time">
                  {{ formatDate(notification.timestamp) }}
                </span>
                <el-tag 
                  v-if="!notification.read" 
                  type="primary" 
                  size="small"
                  effect="dark"
                >
                  Новое
                </el-tag>
              </div>
              <p class="notification-message">{{ notification.message }}</p>
            </div>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      
      <el-empty 
        v-else
        description="Уведомлений пока нет"
        :image-size="120"
      >
        <template #image>
          <el-icon :size="60" color="#dcdfe6"><Bell /></el-icon>
        </template>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'
import { Bell } from '@element-plus/icons-vue'

const userStore = useUserStore()

const notifications = ref(userStore.notifications)

const sortedNotifications = computed(() => {
  return [...notifications.value].sort((a, b) => 
    parseInt(b.timestamp) - parseInt(a.timestamp)
  )
})

const unreadCount = computed(() => 
  notifications.value.filter(n => !n.read).length
)

function formatDate(timestamp: string): string {
  const date = new Date(parseInt(timestamp) * 1000)
  return date.toLocaleString('ru-RU')
}

function markRead(index: number) {
  const originalIndex = notifications.value.findIndex(
    n => n.timestamp === sortedNotifications.value[index].timestamp &&
         n.message === sortedNotifications.value[index].message
  )
  if (originalIndex !== -1) {
    notifications.value[originalIndex].read = true
    userStore.markNotificationRead(originalIndex)
  }
}

function markAllRead() {
  notifications.value.forEach((n, i) => {
    n.read = true
    userStore.markNotificationRead(i)
  })
  ElMessage.success('Все уведомления отмечены прочитанными')
}

function clearAll() {
  notifications.value = []
  ElMessage.success('Все уведомления очищены')
}

onMounted(async () => {
  await userStore.loadNotifications()
  notifications.value = userStore.notifications
})
</script>

<style scoped>
.notifications-view {
  max-width: 1000px;
  margin: 0 auto;
}

.page-title {
  display: flex;
  align-items: center;
  font-size: 20px;
  font-weight: 600;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 16px;
}

.notification-card {
  cursor: pointer;
  transition: all 0.3s;
}

.notification-card:hover {
  transform: translateX(4px);
}

.notification-card.unread {
  border-left: 4px solid #409eff;
}

.notification-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notification-time {
  font-size: 12px;
  color: #909399;
}

.notification-message {
  margin: 0;
  color: #303133;
  line-height: 1.5;
}

@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .header-actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
