<template>
  <el-menu
    :default-active="$route.path"
    class="sidebar-menu"
    router
    :collapse="isCollapsed"
    :collapse-transition="false"
  >
    <!-- Главная -->
    <el-menu-item index="/">
      <el-icon><HomeFilled /></el-icon>
      <template #title>Главная</template>
    </el-menu-item>
    
    <!-- Отправления -->
    <el-sub-menu index="/shipments">
      <template #title>
        <el-icon><Box /></el-icon>
        <span>Отправления</span>
      </template>
      <el-menu-item index="/shipments">
        <el-icon><List /></el-icon>
        <span>Все отправления</span>
      </el-menu-item>
      <el-menu-item 
        v-if="userStore.isEmployee" 
        index="/create-shipment"
      >
        <el-icon><Plus /></el-icon>
        <span>Создать отправление</span>
      </el-menu-item>
    </el-sub-menu>
    
    <!-- Переводы -->
    <el-sub-menu index="/transfers">
      <template #title>
        <el-icon><Money /></el-icon>
        <span>Переводы</span>
      </template>
      <el-menu-item index="/transfers">
        <el-icon><List /></el-icon>
        <span>Мои переводы</span>
      </el-menu-item>
      <el-menu-item index="/create-transfer">
        <el-icon><Plus /></el-icon>
        <span>Создать перевод</span>
      </el-menu-item>
    </el-sub-menu>
    
    <!-- Администрирование (только для админа) -->
    <el-sub-menu v-if="userStore.isAdmin" index="/admin">
      <template #title>
        <el-icon><Setting /></el-icon>
        <span>Администрирование</span>
      </template>
      <el-menu-item index="/admin/employees">
        <el-icon><UserFilled /></el-icon>
        <span>Сотрудники</span>
      </el-menu-item>
    </el-sub-menu>
    
    <!-- Разделитель -->
    <el-divider />
    
    <!-- Уведомления -->
    <el-menu-item index="/notifications">
      <el-icon><Bell /></el-icon>
      <template #title>
        Уведомления
        <el-badge 
          v-if="userStore.unreadNotifications > 0"
          :value="userStore.unreadNotifications" 
          class="menu-badge"
        />
      </template>
    </el-menu-item>
    
    <!-- Профиль -->
    <el-menu-item index="/profile">
      <el-icon><User /></el-icon>
      <template #title>Профиль</template>
    </el-menu-item>
  </el-menu>
  
  <!-- Кнопка сворачивания -->
  <div class="collapse-btn" @click="toggleCollapse">
    <el-icon>
      <Fold v-if="!isCollapsed" />
      <Expand v-else />
    </el-icon>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const isCollapsed = ref(false)

function toggleCollapse() {
  isCollapsed.value = !isCollapsed.value
}
</script>

<style scoped>
.sidebar-menu {
  height: calc(100% - 40px);
  border-right: none;
  padding-top: 16px;
}

.el-menu-item, .el-sub-menu__title {
  height: 48px;
  line-height: 48px;
}

.menu-badge {
  margin-left: 8px;
}

.collapse-btn {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border-top: 1px solid #e4e7ed;
  color: #606266;
  transition: all 0.3s;
}

.collapse-btn:hover {
  background: #f5f7fa;
  color: #409eff;
}

.el-divider {
  margin: 8px 0;
}

/* Стили для свернутого меню */
:deep(.el-menu--collapse) {
  width: 64px;
}

:deep(.el-menu--collapse .el-sub-menu__title) {
  padding: 0 20px !important;
}
</style>
