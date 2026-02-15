<template>
  <v-card class="proposal-card" :class="{ 'inactive': !proposal.isActive }" hover>
    <v-card-item>
      <template v-slot:prepend>
        <v-avatar :color="typeColor" size="40">
          <v-icon :icon="typeIcon" color="white" />
        </v-avatar>
      </template>
      
      <v-card-title class="text-wrap">
        {{ proposal.description }}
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
      <v-row>
        <v-col cols="6" sm="3">
          <div class="text-caption text-grey">ID</div>
          <div class="font-weight-medium">#{{ proposal.id }}</div>
        </v-col>
        <v-col cols="6" sm="3">
          <div class="text-caption text-grey">Тип</div>
          <div class="font-weight-medium">{{ typeLabel }}</div>
        </v-col>
        <v-col cols="6" sm="3">
          <div class="text-caption text-grey">Создатель</div>
          <div class="font-weight-medium">{{ shortAddress(proposal.proposer) }}</div>
        </v-col>
        <v-col cols="6" sm="3" v-if="hasAmount">
          <div class="text-caption text-grey">Сумма</div>
          <div class="font-weight-medium">{{ formattedAmount }} ETH</div>
        </v-col>
      </v-row>

      <v-divider class="my-3" />

      <div class="d-flex align-center justify-space-between">
        <div class="text-caption text-grey">
          <v-icon icon="mdi-clock-outline" size="small" class="mr-1" />
          {{ formattedDate }}
        </div>

        <div class="d-flex gap-2">
          <!-- Show voting button if voting is active -->
          <v-btn
            v-if="voting && voting.status === 1"
            :to="`/voting/${voting.id}`"
            color="success"
            size="small"
            variant="elevated"
            prepend-icon="mdi-vote"
          >
            Голосовать
          </v-btn>

          <!-- Show initiate voting button if no voting and user is proposer -->
          <v-btn
            v-else-if="canInitiate && !voting"
            color="primary"
            size="small"
            variant="elevated"
            prepend-icon="mdi-play-circle"
            @click="$emit('initiate', proposal.id)"
          >
            Начать голосование
          </v-btn>

          <!-- Show view button if voting exists but not active -->
          <v-btn
            v-else-if="voting"
            :to="`/voting/${voting.id}`"
            color="info"
            size="small"
            variant="outlined"
          >
            Просмотр
          </v-btn>

          <v-btn
            :to="`/proposals/${proposal.id}`"
            variant="text"
            size="small"
          >
            Подробнее
          </v-btn>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Proposal, Voting } from '@/types'
import dayjs from 'dayjs'

const props = defineProps<{
  proposal: Proposal
  voting?: Voting | null
  canInitiate?: boolean
}>()

defineEmits<{
  initiate: [proposalId: number]
}>()

const typeLabel = computed(() => {
  const labels: Record<number, string> = {
    0: 'Инвестиция (A)',
    1: 'Добавление (B)',
    2: 'Добавить участника (C)',
    3: 'Исключить участника (D)',
    4: 'PROFI токен (E)',
    5: 'RTK токен (F)'
  }
  return labels[props.proposal.proposalType] || 'Неизвестно'
})

const typeColor = computed(() => {
  const colors: Record<number, string> = {
    0: 'success',
    1: 'info',
    2: 'primary',
    3: 'error',
    4: 'warning',
    5: 'secondary'
  }
  return colors[props.proposal.proposalType] || 'grey'
})

const typeIcon = computed(() => {
  const icons: Record<number, string> = {
    0: 'mdi-rocket-launch',
    1: 'mdi-cash-plus',
    2: 'mdi-account-plus',
    3: 'mdi-account-remove',
    4: 'mdi-coin',
    5: 'mdi-currency-eur'
  }
  return icons[props.proposal.proposalType] || 'mdi-file-document'
})

const statusLabel = computed(() => {
  if (!props.proposal.isActive) return 'Завершено'
  if (props.voting) {
    const statusLabels: Record<number, string> = {
      0: 'Ожидает',
      1: 'Активно',
      2: 'Принято',
      3: 'Отклонено',
      4: 'Отменено'
    }
    return statusLabels[props.voting.status] || 'Неизвестно'
  }
  return 'Активно'
})

const statusColor = computed(() => {
  if (!props.proposal.isActive) return 'grey'
  if (props.voting) {
    const colors: Record<number, string> = {
      0: 'warning',
      1: 'success',
      2: 'primary',
      3: 'error',
      4: 'grey'
    }
    return colors[props.voting.status] || 'grey'
  }
  return 'success'
})

const hasAmount = computed(() => {
  return props.proposal.proposalType <= 1 && BigInt(props.proposal.amount) > 0
})

const formattedAmount = computed(() => {
  if (!props.proposal.amount) return '0'
  // Convert from wei to ETH
  const ethAmount = BigInt(props.proposal.amount) / BigInt(10) ** BigInt(18)
  return ethAmount.toString()
})

const formattedDate = computed(() => {
  return dayjs.unix(props.proposal.createdAt).format('DD.MM.YYYY HH:mm')
})

const shortAddress = (addr: string): string => {
  if (!addr || addr === '0x0000000000000000000000000000000000000000') return '-'
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}
</script>

<style scoped>
.proposal-card {
  transition: all 0.2s ease;
}

.proposal-card.inactive {
  opacity: 0.7;
}

.gap-2 {
  gap: 8px;
}
</style>
