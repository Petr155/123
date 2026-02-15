<template>
  <div class="not-found">
    <el-result
      icon="error"
      title="404"
      sub-title="Страница не найдена"
    >
      <template #icon>
        <el-icon :size="120" color="#f56c6c"><CircleClose /></el-icon>
      </template>
      <template #extra>
        <p class="description">
          Запрашиваемая страница не существует или была удалена.
        </p>
        <el-button type="primary" @click="$router.push('/')">
          <el-icon class="mr-1"><HomeFilled /></el-icon>
          На главную
        </el-button>
      </template>
    </el-result>
  </div>
</template>

<script setup lang="ts">
import { CircleClose, HomeFilled } from '@element-plus/icons-vue'
</script>

<style scoped>
.not-found {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}

.description {
  color: #909399;
  margin-bottom: 24px;
}
</style>
