<template>
  <v-card class="stats-card" :color="color" variant="outlined">
    <v-card-text>
      <div class="d-flex align-center">
        <v-icon :icon="icon" size="32" :color="color" class="mr-4" />
        <div>
          <div class="text-caption text-grey">{{ title }}</div>
          <div class="text-h4 font-weight-bold">{{ value }}</div>
          <div v-if="subtitle" class="text-caption text-grey">{{ subtitle }}</div>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  value: string | number
  icon: string
  color: string
  subtitle?: string
}>()
</script>

<style scoped>
.stats-card {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stats-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}
</style>
