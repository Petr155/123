<template>
  <el-container class="layout">
    <!-- Header -->
    <el-header class="layout-header" height="64px">
      <AppHeader />
    </el-header>
    
    <el-container>
      <!-- Sidebar (только для авторизованных) -->
      <el-aside 
        v-if="userStore.isRegistered" 
        class="layout-sidebar" 
        width="240px"
      >
        <AppSidebar />
      </el-aside>
      
      <!-- Main Content -->
      <el-main class="layout-main">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
    
    <!-- Toast Notifications -->
    <ToastNotifications />
  </el-container>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'
import ToastNotifications from './ToastNotifications.vue'

const userStore = useUserStore()

onMounted(async () => {
  await userStore.init()
})
</script>

<style scoped>
.layout {
  min-height: 100vh;
}

.layout-header {
  background: linear-gradient(135deg, #409eff 0%, #1677ff 100%);
  padding: 0;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.layout-sidebar {
  background: #fff;
  border-right: 1px solid #e4e7ed;
  position: fixed;
  top: 64px;
  left: 0;
  bottom: 0;
  z-index: 100;
  overflow-y: auto;
}

.layout-main {
  margin-left: v-bind('userStore.isRegistered ? "240px" : "0"');
  margin-top: 64px;
  padding: 24px;
  min-height: calc(100vh - 64px);
  background: #f5f7fa;
}

/* Адаптивность */
@media (max-width: 768px) {
  .layout-sidebar {
    width: 64px !important;
  }
  
  .layout-main {
    margin-left: 64px;
    padding: 16px;
  }
}

/* Переходы */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
