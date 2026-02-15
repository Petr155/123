<template>
  <v-container>
    <!-- Loading -->
    <v-row v-if="isLoading">
      <v-col cols="12" class="text-center py-8">
        <v-progress-circular indeterminate color="primary" size="64" />
      </v-col>
    </v-row>

    <!-- Not Found -->
    <v-row v-else-if="!voting">
      <v-col cols="12" class="text-center py-8">
        <v-icon icon="mdi-alert-circle" size="64" color="warning" />
        <h2 class="text-h5 mt-4">Голосование не найдено</h2>
        <v-btn color="primary" to="/proposals" class="mt-4">
          К списку предложений
        </v-btn>
      </v-col>
    </v-row>

    <!-- Voting Detail -->
    <template v-else>
      <!-- Header -->
      <v-row class="mb-4">
        <v-col cols="12">
          <v-btn
            variant="text"
            prepend-icon="mdi-arrow-left"
            to="/proposals"
            class="mb-4"
          >
            Назад к списку
          </v-btn>
          <div class="d-flex align-center flex-wrap">
            <v-avatar :color="statusColor" size="56" class="mr-4">
              <v-icon :icon="statusIcon" size="32" color="white" />
            </v-avatar>
            <div class="flex-grow-1">
              <h1 class="text-h4 font-weight-bold">
                Голосование #{{ voting.id }}
              </h1>
              <div class="d-flex align-center flex-wrap gap-2 mt-2">
                <v-chip :color="statusColor" variant="outlined">
                  {{ statusLabel }}
                </v-chip>
                <v-chip color="info" variant="outlined">
                  {{ quorumLabel }}
                </v-chip>
              </div>
            </div>
          </div>
        </v-col>
      </v-row>

      <!-- Content -->
      <v-row>
        <!-- Main Content -->
        <v-col cols="12" lg="8">
          <!-- Proposal Info -->
          <v-card v-if="proposal" class="mb-4">
            <v-card-title>Предложение</v-card-title>
            <v-card-text>
              <p class="text-body-1">{{ proposal.description }}</p>
              <div class="d-flex gap-2 mt-4">
                <v-chip size="small" color="primary" variant="outlined">
                  {{ proposalTypeLabel }}
                </v-chip>
                <v-chip size="small" variant="outlined">
                  #{{ proposal.id }}
                </v-chip>
              </div>
            </v-card-text>
          </v-card>

          <!-- Voting Progress -->
          <v-card class="mb-4">
            <v-card-title>Результаты голосования</v-card-title>
            <v-card-text>
              <!-- Progress Bars -->
              <div class="mb-6">
                <div class="d-flex justify-space-between mb-2">
                  <span class="text-success font-weight-bold">
                    <v-icon icon="mdi-thumb-up" class="mr-1" />
                    За
                  </span>
                  <span class="text-success font-weight-bold">{{ yesVotes }}</span>
                </div>
                <v-progress-linear
                  :model-value="yesPercentage"
                  color="success"
                  height="24"
                  rounded
                  striped
                  :indeterminate="isActive"
                >
                  <template v-slot:default>
                    <span class="text-caption font-weight-bold">
                      {{ yesPercentage.toFixed(1) }}%
                    </span>
                  </template>
                </v-progress-linear>
              </div>

              <div class="mb-6">
                <div class="d-flex justify-space-between mb-2">
                  <span class="text-error font-weight-bold">
                    <v-icon icon="mdi-thumb-down" class="mr-1" />
                    Против
                  </span>
                  <span class="text-error font-weight-bold">{{ noVotes }}</span>
                </div>
                <v-progress-linear
                  :model-value="noPercentage"
                  color="error"
                  height="24"
                  rounded
                  striped
                  :indeterminate="isActive"
                >
                  <template v-slot:default>
                    <span class="text-caption font-weight-bold">
                      {{ noPercentage.toFixed(1) }}%
                    </span>
                  </template>
                </v-progress-linear>
              </div>

              <!-- Stats -->
              <v-row>
                <v-col cols="6" sm="3">
                  <div class="text-center">
                    <div class="text-h4 font-weight-bold text-success">{{ yesVotes }}</div>
                    <div class="text-caption text-grey">За</div>
                  </div>
                </v-col>
                <v-col cols="6" sm="3">
                  <div class="text-center">
                    <div class="text-h4 font-weight-bold text-error">{{ noVotes }}</div>
                    <div class="text-caption text-grey">Против</div>
                  </div>
                </v-col>
                <v-col cols="6" sm="3">
                  <div class="text-center">
                    <div class="text-h4 font-weight-bold">{{ totalVotes }}</div>
                    <div class="text-caption text-grey">Всего</div>
                  </div>
                </v-col>
                <v-col cols="6" sm="3">
                  <div class="text-center">
                    <div class="text-h4 font-weight-bold">{{ votersCount }}</div>
                    <div class="text-caption text-grey">Голосовавших</div>
                  </div>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>

          <!-- User Vote Info -->
          <v-card v-if="userVote && userVote.option !== 0" class="mb-4">
            <v-card-title>
              <v-icon icon="mdi-check-circle" color="success" class="mr-2" />
              Ваш голос
            </v-card-title>
            <v-card-text>
              <v-row>
                <v-col cols="6">
                  <div class="text-caption text-grey">Выбор</div>
                  <div class="text-h6" :class="userVote.option === 1 ? 'text-success' : 'text-error'">
                    {{ userVote.option === 1 ? 'За' : 'Против' }}
                  </div>
                </v-col>
                <v-col cols="6">
                  <div class="text-caption text-grey">Токенов вложено</div>
                  <div class="text-h6">{{ formatTokenAmount(userVote.tokens) }} PROFI</div>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>

          <!-- Actions -->
          <v-card v-if="isActive" class="mb-4">
            <v-card-title>Действия</v-card-title>
            <v-card-text>
              <v-row>
                <!-- Vote Button (for members) -->
                <v-col v-if="web3Store.canVote && (!userVote || userVote.option === 0)" cols="12" sm="6">
                  <v-btn
                    color="primary"
                    variant="elevated"
                    prepend-icon="mdi-vote"
                    block
                    @click="showVoteDialog = true"
                  >
                    Проголосовать
                  </v-btn>
                </v-col>

                <!-- Delegate Button (for non-members) -->
                <v-col v-if="!web3Store.isMember && parseFloat(web3Store.balances.rtk) > 0" cols="12" sm="6">
                  <v-btn
                    color="success"
                    variant="elevated"
                    prepend-icon="mdi-handshake"
                    block
                    @click="showDelegateDialog = true"
                  >
                    Делегировать
                  </v-btn>
                </v-col>

                <!-- Buy RTK Button -->
                <v-col v-if="!web3Store.isMember" cols="12" sm="6">
                  <v-btn
                    color="info"
                    variant="outlined"
                    prepend-icon="mdi-currency-eth"
                    block
                    @click="showBuyDialog = true"
                  >
                    Купить RTK
                  </v-btn>
                </v-col>

                <!-- Cancel Voting Button (for initiator) -->
                <v-col v-if="canCancelVoting" cols="12" sm="6">
                  <v-btn
                    color="error"
                    variant="outlined"
                    prepend-icon="mdi-cancel"
                    block
                    @click="handleCancelVoting"
                  >
                    Отменить голосование
                  </v-btn>
                </v-col>
              </v-row>
            </v-card-text>
          </v-card>

          <!-- Finalize Button -->
          <v-card v-else-if="canFinalize" class="mb-4">
            <v-card-text class="text-center py-4">
              <v-icon icon="mdi-clock-check" size="48" color="success" />
              <h3 class="text-h6 mt-4">Голосование завершено</h3>
              <p class="text-body-2 text-grey">
                Время голосования истекло. Вы можете завершить голосование и подвести итоги.
              </p>
              <v-btn
                color="success"
                prepend-icon="mdi-check-circle"
                class="mt-4"
                @click="handleFinalizeVoting"
              >
                Завершить голосование
              </v-btn>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Sidebar -->
        <v-col cols="12" lg="4">
          <v-card class="mb-4">
            <v-card-title>Информация</v-card-title>
            <v-list>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-identifier" />
                </template>
                <v-list-item-title>ID голосования</v-list-item-title>
                <v-list-item-subtitle>#{{ voting.id }}</v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-account" />
                </template>
                <v-list-item-title>Инициатор</v-list-item-title>
                <v-list-item-subtitle>
                  <v-chip size="small" variant="outlined">
                    {{ shortAddress(voting.initiator) }}
                  </v-chip>
                </v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-clock-start" />
                </template>
                <v-list-item-title>Начало</v-list-item-title>
                <v-list-item-subtitle>{{ startTime }}</v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-clock-end" />
                </template>
                <v-list-item-title>Окончание</v-list-item-title>
                <v-list-item-subtitle>{{ endTime }}</v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-flag" />
                </template>
                <v-list-item-title>Приоритет</v-list-item-title>
                <v-list-item-subtitle>{{ voting.priority }}</v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card>

          <!-- Time Remaining -->
          <v-card v-if="isActive" class="mb-4">
            <v-card-title>Осталось времени</v-card-title>
            <v-card-text class="text-center">
              <div class="text-h3 font-weight-bold" :class="timeRemainingClass">
                {{ timeRemaining }}
              </div>
            </v-card-text>
          </v-card>

          <!-- Result -->
          <v-card v-else-if="voting.status === 2 || voting.status === 3" class="mb-4">
            <v-card-title>Результат</v-card-title>
            <v-card-text class="text-center">
              <v-icon
                :icon="voting.status === 2 ? 'mdi-check-circle' : 'mdi-close-circle'"
                :color="voting.status === 2 ? 'success' : 'error'"
                size="64"
              />
              <div class="text-h5 mt-4" :class="voting.status === 2 ? 'text-success' : 'text-error'">
                {{ voting.status === 2 ? 'Принято' : 'Отклонено' }}
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <!-- Dialogs -->
    <VoteDialog
      v-model="showVoteDialog"
      :max-tokens="web3Store.balances.profi"
      @submit="handleVote"
    />

    <DelegateDialog
      v-model="showDelegateDialog"
      :members="daoStore.members"
      :max-rtk="web3Store.balances.rtk"
      @submit="handleDelegate"
    />

    <BuyRTKDialog
      v-model="showBuyDialog"
      :max-eth="web3Store.balances.eth"
      @submit="handleBuyRTK"
    />
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWeb3Store } from '@/stores/web3'
import { useDAOStore } from '@/stores/dao'
import { VoteDialog, DelegateDialog, BuyRTKDialog } from '@/components'
import { useToast } from 'vue-toastification'
import dayjs from 'dayjs'
import type { VoteOption } from '@/types'

const route = useRoute()
const router = useRouter()
const web3Store = useWeb3Store()
const daoStore = useDAOStore()
const toast = useToast()

const isLoading = ref(true)
const showVoteDialog = ref(false)
const showDelegateDialog = ref(false)
const showBuyDialog = ref(false)
const currentTime = ref(Date.now() / 1000)
let timeInterval: number | null = null

const votingId = computed(() => parseInt(route.params.id as string))

const voting = computed(() => daoStore.getVotingById(votingId.value))
const proposal = computed(() => {
  if (!voting.value) return null
  return daoStore.getProposalById(voting.value.proposalId)
})

const userVote = computed(() => daoStore.getUserVoteForVoting(votingId.value))

// Status
const statusLabel = computed(() => {
  if (!voting.value) return ''
  const labels: Record<number, string> = {
    0: 'Ожидает',
    1: 'Активно',
    2: 'Принято',
    3: 'Отклонено',
    4: 'Отменено'
  }
  return labels[voting.value.status] || 'Неизвестно'
})

const statusColor = computed(() => {
  if (!voting.value) return 'grey'
  const colors: Record<number, string> = {
    0: 'warning',
    1: 'success',
    2: 'primary',
    3: 'error',
    4: 'grey'
  }
  return colors[voting.value.status] || 'grey'
})

const statusIcon = computed(() => {
  if (!voting.value) return 'mdi-help-circle'
  const icons: Record<number, string> = {
    0: 'mdi-clock-outline',
    1: 'mdi-play-circle',
    2: 'mdi-check-circle',
    3: 'mdi-close-circle',
    4: 'mdi-cancel'
  }
  return icons[voting.value.status] || 'mdi-help-circle'
})

const quorumLabel = computed(() => {
  if (!voting.value) return ''
  const labels: Record<number, string> = {
    0: 'Простое большинство',
    1: 'Супер большинство',
    2: 'По весу'
  }
  return labels[voting.value.quorumType] || 'Неизвестно'
})

const proposalTypeLabel = computed(() => {
  if (!proposal.value) return ''
  const labels: Record<number, string> = {
    0: 'Инвестирование (A)',
    1: 'Добавление (B)',
    2: 'Добавление участника (C)',
    3: 'Исключение участника (D)',
    4: 'PROFI токен (E)',
    5: 'RTK токен (F)'
  }
  return labels[proposal.value.proposalType] || 'Неизвестно'
})

// Votes
const yesVotes = computed(() => voting.value?.yesVotes.toString() || '0')
const noVotes = computed(() => voting.value?.noVotes.toString() || '0')

const totalVotes = computed(() => {
  if (!voting.value) return '0'
  return (BigInt(voting.value.yesVotes) + BigInt(voting.value.noVotes)).toString()
})

const votersCount = computed(() => {
  // This would need to be fetched from contract
  return '0'
})

const yesPercentage = computed(() => {
  if (!voting.value) return 0
  const total = BigInt(voting.value.yesVotes) + BigInt(voting.value.noVotes)
  if (total === BigInt(0)) return 0
  return Number((BigInt(voting.value.yesVotes) * BigInt(10000)) / total) / 100
})

const noPercentage = computed(() => {
  if (!voting.value) return 0
  const total = BigInt(voting.value.yesVotes) + BigInt(voting.value.noVotes)
  if (total === BigInt(0)) return 0
  return Number((BigInt(voting.value.noVotes) * BigInt(10000)) / total) / 100
})

// Time
const isActive = computed(() => {
  if (!voting.value) return false
  return voting.value.status === 1 && currentTime.value < voting.value.endTime
})

const startTime = computed(() => 
  dayjs.unix(voting.value?.startTime || 0).format('DD.MM.YYYY HH:mm:ss')
)

const endTime = computed(() => 
  dayjs.unix(voting.value?.endTime || 0).format('DD.MM.YYYY HH:mm:ss')
)

const timeRemaining = computed(() => {
  if (!voting.value) return '00:00:00'
  const remaining = voting.value.endTime - currentTime.value
  if (remaining <= 0) return '00:00:00'
  
  const hours = Math.floor(remaining / 3600)
  const minutes = Math.floor((remaining % 3600) / 60)
  const seconds = Math.floor(remaining % 60)
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
})

const timeRemainingClass = computed(() => {
  if (!voting.value) return ''
  const remaining = voting.value.endTime - currentTime.value
  if (remaining < 300) return 'text-error' // Less than 5 minutes
  if (remaining < 900) return 'text-warning' // Less than 15 minutes
  return 'text-success'
})

// Actions
const canCancelVoting = computed(() => {
  if (!voting.value || !web3Store.account) return false
  return isActive.value && 
         voting.value.initiator.toLowerCase() === web3Store.account.toLowerCase()
})

const canFinalize = computed(() => {
  if (!voting.value) return false
  return voting.value.status === 1 && currentTime.value >= voting.value.endTime
})

// Methods
const shortAddress = (addr: string): string => {
  if (!addr) return '-'
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const formatTokenAmount = (amount: string): string => {
  if (!amount) return '0'
  const decimals = 12
  const amountBigInt = BigInt(amount)
  const divisor = BigInt(10) ** BigInt(decimals)
  const integerPart = amountBigInt / divisor
  const fractionalPart = amountBigInt % divisor
  const fractionalStr = fractionalPart.toString().padStart(decimals, '0')
  return `${integerPart}.${fractionalStr.slice(0, 4)}`
}

const handleVote = async (data: { option: VoteOption; tokenAmount: string }) => {
  try {
    await daoStore.castVote(votingId.value, data.option, data.tokenAmount)
    toast.success('Голос успешно отдан!')
    await Promise.all([
      daoStore.loadVotings(),
      daoStore.loadUserVote(votingId.value)
    ])
  } catch (error: any) {
    toast.error(error.message || 'Ошибка голосования')
  }
}

const handleDelegate = async (data: { delegatee: string; rtkAmount: string }) => {
  try {
    await daoStore.delegateVote(votingId.value, data.delegatee, data.rtkAmount)
    toast.success('Голос успешно делегирован!')
    await Promise.all([
      daoStore.loadVotings(),
      daoStore.loadUserDelegations()
    ])
  } catch (error: any) {
    toast.error(error.message || 'Ошибка делегирования')
  }
}

const handleBuyRTK = async (ethAmount: string) => {
  try {
    await daoStore.buyRTK(ethAmount)
    toast.success('RTK токены успешно куплены!')
  } catch (error: any) {
    toast.error(error.message || 'Ошибка покупки RTK')
  }
}

const handleFinalizeVoting = async () => {
  try {
    await daoStore.finalizeVoting(votingId.value)
    toast.success('Голосование завершено!')
    await daoStore.loadVotings()
  } catch (error: any) {
    toast.error(error.message || 'Ошибка завершения голосования')
  }
}

const handleCancelVoting = async () => {
  if (!confirm('Вы уверены, что хотите отменить голосование? Все токены будут возвращены.')) return

  try {
    await daoStore.cancelVoting(votingId.value)
    toast.success('Голосование отменено')
    await Promise.all([
      daoStore.loadVotings(),
      web3Store.updateBalances()
    ])
  } catch (error: any) {
    toast.error(error.message || 'Ошибка отмены голосования')
  }
}

onMounted(async () => {
  isLoading.value = true
  await Promise.all([
    daoStore.loadMembers(),
    daoStore.loadProposals(),
    daoStore.loadVotings()
  ])
  if (web3Store.isConnected) {
    await daoStore.loadUserVote(votingId.value)
  }
  isLoading.value = false

  // Update time every second
  timeInterval = window.setInterval(() => {
    currentTime.value = Date.now() / 1000
  }, 1000)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})
</script>
