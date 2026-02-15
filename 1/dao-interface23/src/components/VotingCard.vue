<template>
  <v-card class="voting-card" :class="{ 'active': isActive }" hover>
    <v-card-item>
      <template v-slot:prepend>
        <v-avatar :color="statusColor" size="40">
          <v-icon :icon="statusIcon" color="white" />
        </v-avatar>
      </template>
      
      <v-card-title>
        Голосование #{{ voting.id }}
      </v-card-title>
      
      <template v-slot:append>
        <v-chip
          :color="statusColor"
          size="small"
          variant="outlined"
        >
          {{ statusLabel }}
        </v-chip>
      </template>
    </v-card-item>

    <v-card-text>
      <!-- Proposal Info -->
      <div v-if="proposal" class="mb-4">
        <div class="text-caption text-grey">Предложение</div>
        <div class="font-weight-medium">{{ proposal.description }}</div>
      </div>

      <!-- Voting Progress -->
      <div class="mb-4">
        <div class="d-flex justify-space-between mb-1">
          <span class="text-caption text-success">
            <v-icon icon="mdi-thumb-up" size="small" class="mr-1" />
            За: {{ yesVotes }}
          </span>
          <span class="text-caption text-error">
            Против: {{ noVotes }}
            <v-icon icon="mdi-thumb-down" size="small" class="ml-1" />
          </span>
        </div>
        <v-progress-linear
          :model-value="yesPercentage"
          color="success"
          height="12"
          rounded
          striped
          :indeterminate="isActive"
        >
          <template v-slot:default>
            <span class="text-caption font-weight-bold">{{ yesPercentage.toFixed(1) }}%</span>
          </template>
        </v-progress-linear>
        <div class="text-center text-caption text-grey mt-1">
          Всего голосов: {{ totalVotes }}
        </div>
      </div>

      <!-- Time Info -->
      <v-row class="mb-2">
        <v-col cols="6">
          <div class="text-caption text-grey">Начало</div>
          <div class="font-weight-medium">{{ startTime }}</div>
        </v-col>
        <v-col cols="6">
          <div class="text-caption text-grey">Окончание</div>
          <div class="font-weight-medium">"{{ endTime }}</div>
        </v-col>
      </v-row>

      <!-- Quorum Type -->
      <div class="mb-4">
        <v-chip size="small" variant="outlined" color="info">
          <v-icon start icon="mdi-scale-balance" size="small" />
          {{ quorumLabel }}
        </v-chip>
      </div>

      <!-- Actions -->
      <div class="d-flex justify-end gap-2">
        <v-btn
          v-if="isActive"
          :to="`/voting/${voting.id}`"
          color="success"
          variant="elevated"
          prepend-icon="mdi-vote"
        >
          Голосовать
        </v-btn>
        <v-btn
          v-else-if="canFinalize"
          color="primary"
          variant="elevated"
          prepend-icon="mdi-check-circle"
          @click="$emit('finalize', voting.id)"
        >
          Завершить
        </v-btn>
        <v-btn
          :to="`/voting/${voting.id}`"
          variant="outlined"
          size="small"
        >
          Подробнее
        </v-btn>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Voting, Proposal } from '@/types'
import dayjs from 'dayjs'

const props = defineProps<{
  voting: Voting
  proposal?: Proposal | null
  canFinalize?: boolean
}>()

defineEmits<{
  finalize: [votingId: number]
}>()

const isActive = computed(() => {
  return props.voting.status === 1 && Date.now() / 1000 < props.voting.endTime
})

const yesVotes = computed(() => {
  return props.voting.yesVotes.toString()
})

const noVotes = computed(() => {
  return props.voting.noVotes.toString()
})

const totalVotes = computed(() => {
  return (BigInt(props.voting.yesVotes) + BigInt(props.voting.noVotes)).toString()
})

const yesPercentage = computed(() => {
  const total = BigInt(props.voting.yesVotes) + BigInt(props.voting.noVotes)
  if (total === BigInt(0)) return 0
  return Number((BigInt(props.voting.yesVotes) * BigInt(10000)) / total) / 100
})

const statusLabel = computed(() => {
  const labels: Record<number, string> = {
    0: 'Ожидает',
    1: 'Активно',
    2: 'Принято',
    3: 'Отклонено',
    4: 'Отменено'
  }
  return labels[props.voting.status] || 'Неизвестно'
})

const statusColor = computed(() => {
  const colors: Record<number, string> = {
    0: 'warning',
    1: 'success',
    2: 'primary',
    3: 'error',
    4: 'grey'
  }
  return colors[props.voting.status] || 'grey'
})

const statusIcon = computed(() => {
  const icons: Record<number, string> = {
    0: 'mdi-clock-outline',
    1: 'mdi-play-circle',
    2: 'mdi-check-circle',
    3: 'mdi-close-circle',
    4: 'mdi-cancel'
  }
  return icons[props.voting.status] || 'mdi-help-circle'
})

const quorumLabel = computed(() => {
  const labels: Record<number, string> = {
    0: 'Простое большинство',
    1: 'Супер большинство',
    2: 'По весу'
  }
  return labels[props.voting.quorumType] || 'Неизвестно'
})

const startTime = computed(() => {
  return dayjs.unix(props.voting.startTime).format('DD.MM.YY HH:mm')
})

const endTime = computed(() => {
  return dayjs.unix(props.voting.endTime).format('DD.MM.YY HH:mm')
})
</script>

<style scoped>
.voting-card {
  transition: all 0.2s ease;
}

.voting-card.active {
  border: 1px solid rgba(76, 175, 80, 0.5);
}

.gap-2 {
  gap: 8px;
}
</style>
