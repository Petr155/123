<template>
  <v-container>
    <!-- Loading -->
    <v-row v-if="isLoading">
      <v-col cols="12" class="text-center py-8">
        <v-progress-circular indeterminate color="primary" size="64" />
      </v-col>
    </v-row>

    <!-- Not Found -->
    <v-row v-else-if="!proposal">
      <v-col cols="12" class="text-center py-8">
        <v-icon icon="mdi-alert-circle" size="64" color="warning" />
        <h2 class="text-h5 mt-4">Предложение не найдено</h2>
        <v-btn color="primary" to="/proposals" class="mt-4">
          К списку предложений
        </v-btn>
      </v-col>
    </v-row>

    <!-- Proposal Detail -->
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
            <v-avatar :color="typeColor" size="56" class="mr-4">
              <v-icon :icon="typeIcon" size="32" color="white" />
            </v-avatar>
            <div class="flex-grow-1">
              <h1 class="text-h4 font-weight-bold">
                Предложение #{{ proposal.id }}
              </h1>
              <div class="d-flex align-center flex-wrap gap-2 mt-2">
                <v-chip :color="statusColor" variant="outlined">
                  {{ statusLabel }}
                </v-chip>
                <v-chip color="info" variant="outlined">
                  {{ typeLabel }}
                </v-chip>
              </div>
            </div>
          </div>
        </v-col>
      </v-row>

      <!-- Content -->
      <v-row>
        <!-- Main Info -->
        <v-col cols="12" lg="8">
          <v-card class="mb-4">
            <v-card-title>Описание</v-card-title>
            <v-card-text>
              <p class="text-body-1">{{ proposal.description }}</p>
            </v-card-text>
          </v-card>

          <!-- Voting Info -->
          <v-card v-if="voting" class="mb-4">
            <v-card-title>
              <v-icon icon="mdi-vote" color="primary" class="mr-2" />
              Информация о голосовании
            </v-card-title>
            <v-card-text>
              <v-row>
                <v-col cols="6" sm="3">
                  <div class="text-caption text-grey">ID голосования</div>
                  <div class="text-h6">#{{ voting.id }}</div>
                </v-col>
                <v-col cols="6" sm="3">
                  <div class="text-caption text-grey">Статус</div>
                  <div class="text-h6">{{ votingStatusLabel }}</div>
                </v-col>
                <v-col cols="6" sm="3">
                  <div class="text-caption text-grey">Тип кворума</div>
                  <div class="text-h6">{{ quorumLabel }}</div>
                </v-col>
                <v-col cols="6" sm="3">
                  <div class="text-caption text-grey">Приоритет</div>
                  <div class="text-h6">{{ voting.priority }}</div>
                </v-col>
              </v-row>

              <v-divider class="my-4" />

              <!-- Voting Progress -->
              <div class="mb-4">
                <div class="d-flex justify-space-between mb-2">
                  <span class="text-success font-weight-bold">
                    <v-icon icon="mdi-thumb-up" class="mr-1" />
                    За: {{ yesVotes }}
                  </span>
                  <span class="text-error font-weight-bold">
                    Против: {{ noVotes }}
                    <v-icon icon="mdi-thumb-down" class="ml-1" />
                  </span>
                </div>
                <v-progress-linear
                  :model-value="yesPercentage"
                  color="success"
                  height="20"
                  rounded
                  striped
                >
                  <template v-slot:default>
                    <span class="text-caption font-weight-bold">
                      {{ yesPercentage.toFixed(1) }}%
                    </span>
                  </template>
                </v-progress-linear>
                <div class="text-center text-caption text-grey mt-2">
                  Всего голосов: {{ totalVotes }}
                </div>
              </div>

              <!-- Time Info -->
              <v-row>
                <v-col cols="6">
                  <div class="text-caption text-grey">Начало</div>
                  <div>{{ startTime }}</div>
                </v-col>
                <v-col cols="6">
                  <div class="text-caption text-grey">Окончание</div>
                  <div>{{ endTime }}</div>
                </v-col>
              </v-row>
            </v-card-text>

            <!-- Actions -->
            <v-card-actions v-if="votingActions.length > 0">
              <v-spacer />
              <v-btn
                v-for="action in votingActions"
                :key="action.label"
                :color="action.color"
                :variant="action.variant"
                :prepend-icon="action.icon"
                @click="action.handler"
              >
                {{ action.label }}
              </v-btn>
            </v-card-actions>
          </v-card>

          <!-- No Voting -->
          <v-card v-else-if="canInitiateVoting" class="mb-4">
            <v-card-text class="text-center py-8">
              <v-icon icon="mdi-play-circle-outline" size="64" color="grey" />
              <h3 class="text-h6 mt-4">Голосование еще не начато</h3>
              <p class="text-body-2 text-grey">
                Вы можете инициировать голосование по этому предложению
              </p>
              <v-btn
                color="primary"
                prepend-icon="mdi-play-circle"
                class="mt-4"
                @click="showInitiateDialog = true"
              >
                Начать голосование
              </v-btn>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Sidebar -->
        <v-col cols="12" lg="4">
          <v-card class="mb-4">
            <v-card-title>Детали</v-card-title>
            <v-list>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-identifier" />
                </template>
                <v-list-item-title>ID</v-list-item-title>
                <v-list-item-subtitle>#{{ proposal.id }}</v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-account" />
                </template>
                <v-list-item-title>Создатель</v-list-item-title>
                <v-list-item-subtitle>
                  <v-chip size="small" variant="outlined">
                    {{ shortAddress(proposal.proposer) }}
                  </v-chip>
                </v-list-item-subtitle>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-calendar" />
                </template>
                <v-list-item-title>Создано</v-list-item-title>
                <v-list-item-subtitle>{{ createdAt }}</v-list-item-subtitle>
              </v-list-item>
              <v-list-item v-if="hasAmount">
                <template v-slot:prepend>
                  <v-icon icon="mdi-currency-eth" />
                </template>
                <v-list-item-title>Сумма</v-list-item-title>
                <v-list-item-subtitle>{{ formattedAmount }} ETH</v-list-item-subtitle>
              </v-list-item>
              <v-list-item v-if="hasTarget">
                <template v-slot:prepend>
                  <v-icon icon="mdi-map-marker" />
                </template>
                <v-list-item-title>Целевой адрес</v-list-item-title>
                <v-list-item-subtitle>
                  <v-chip size="small" variant="outlined">
                    {{ shortAddress(proposal.targetAddress) }}
                  </v-chip>
                </v-list-item-subtitle>
              </v-list-item>
            </v-list>
          </v-card>

          <!-- Actions Card -->
          <v-card v-if="canCancelProposal">
            <v-card-title>Действия</v-card-title>
            <v-card-text>
              <v-btn
                color="error"
                variant="outlined"
                prepend-icon="mdi-cancel"
                block
                @click="handleCancelProposal"
              >
                Отменить предложение
              </v-btn>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <!-- Initiate Voting Dialog -->
    <InitiateVotingDialog
      v-if="proposal"
      v-model="showInitiateDialog"
      :proposal-id="proposal.id"
      :proposal-type="proposal.proposalType"
      @submit="handleInitiateVoting"
    />
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWeb3Store } from '@/stores/web3'
import { useDAOStore } from '@/stores/dao'
import { InitiateVotingDialog } from '@/components'
import { useToast } from 'vue-toastification'
import dayjs from 'dayjs'
import type { Proposal, Voting } from '@/types'

const route = useRoute()
const router = useRouter()
const web3Store = useWeb3Store()
const daoStore = useDAOStore()
const toast = useToast()

const isLoading = ref(true)
const showInitiateDialog = ref(false)

const proposalId = computed(() => parseInt(route.params.id as string))

const proposal = computed<Proposal | null>(() => 
  daoStore.getProposalById(proposalId.value) || null
)

const voting = computed<Voting | null>(() => 
  daoStore.getVotingForProposal(proposalId.value) || null
)

// Proposal info
const typeLabel = computed(() => {
  const labels: Record<number, string> = {
    0: 'Инвестирование в стартап (A)',
    1: 'Добавление инвестиций (B)',
    2: 'Добавление участника (C)',
    3: 'Исключение участника (D)',
    4: 'Управление PROFI токеном (E)',
    5: 'Управление RTK токеном (F)'
  }
  return labels[proposal.value?.proposalType || 0] || 'Неизвестно'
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
  return colors[proposal.value?.proposalType || 0] || 'grey'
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
  return icons[proposal.value?.proposalType || 0] || 'mdi-file-document'
})

const statusLabel = computed(() => proposal.value?.isActive ? 'Активно' : 'Завершено')
const statusColor = computed(() => proposal.value?.isActive ? 'success' : 'grey')

const hasAmount = computed(() => {
  if (!proposal.value) return false
  return proposal.value.proposalType <= 1 && BigInt(proposal.value.amount) > 0
})

const hasTarget = computed(() => {
  if (!proposal.value) return false
  return proposal.value.targetAddress !== '0x0000000000000000000000000000000000000000'
})

const formattedAmount = computed(() => {
  if (!proposal.value?.amount) return '0'
  const ethAmount = BigInt(proposal.value.amount) / BigInt(10) ** BigInt(18)
  return ethAmount.toString()
})

const createdAt = computed(() => 
  dayjs.unix(proposal.value?.createdAt || 0).format('DD.MM.YYYY HH:mm')
)

// Voting info
const votingStatusLabel = computed(() => {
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

const quorumLabel = computed(() => {
  if (!voting.value) return ''
  const labels: Record<number, string> = {
    0: 'Простое большинство',
    1: 'Супер большинство',
    2: 'По весу'
  }
  return labels[voting.value.quorumType] || 'Неизвестно'
})

const yesVotes = computed(() => voting.value?.yesVotes.toString() || '0')
const noVotes = computed(() => voting.value?.noVotes.toString() || '0')

const totalVotes = computed(() => {
  if (!voting.value) return '0'
  return (BigInt(voting.value.yesVotes) + BigInt(voting.value.noVotes)).toString()
})

const yesPercentage = computed(() => {
  if (!voting.value) return 0
  const total = BigInt(voting.value.yesVotes) + BigInt(voting.value.noVotes)
  if (total === BigInt(0)) return 0
  return Number((BigInt(voting.value.yesVotes) * BigInt(10000)) / total) / 100
})

const startTime = computed(() => 
  dayjs.unix(voting.value?.startTime || 0).format('DD.MM.YYYY HH:mm')
)

const endTime = computed(() => 
  dayjs.unix(voting.value?.endTime || 0).format('DD.MM.YYYY HH:mm')
)

const isVotingActive = computed(() => {
  if (!voting.value) return false
  return voting.value.status === 1 && Date.now() / 1000 < voting.value.endTime
})

const canInitiateVoting = computed(() => {
  if (!proposal.value || !web3Store.account) return false
  return proposal.value.isActive && 
         proposal.value.proposer.toLowerCase() === web3Store.account.toLowerCase() &&
         !voting.value
})

const canCancelProposal = computed(() => {
  if (!proposal.value || !web3Store.account) return false
  return proposal.value.isActive && 
         proposal.value.proposer.toLowerCase() === web3Store.account.toLowerCase()
})

const votingActions = computed(() => {
  const actions: Array<{
    label: string
    color: string
    variant: 'text' | 'flat' | 'elevated' | 'tonal' | 'outlined'
    icon: string
    handler: () => void
  }> = []

  if (!voting.value) return actions

  // Vote button
  if (isVotingActive.value && web3Store.canVote) {
    actions.push({
      label: 'Голосовать',
      color: 'primary',
      variant: 'elevated',
      icon: 'mdi-vote',
      handler: () => router.push(`/voting/${voting.value!.id}`)
    })
  }

  // Finalize button
  if (voting.value.status === 1 && Date.now() / 1000 >= voting.value.endTime) {
    actions.push({
      label: 'Завершить',
      color: 'success',
      variant: 'elevated',
      icon: 'mdi-check-circle',
      handler: handleFinalizeVoting
    })
  }

  // Cancel button (only for initiator)
  if (isVotingActive.value && voting.value.initiator.toLowerCase() === web3Store.account?.toLowerCase()) {
    actions.push({
      label: 'Отменить',
      color: 'error',
      variant: 'outlined',
      icon: 'mdi-cancel',
      handler: handleCancelVoting
    })
  }

  return actions
})

// Methods
const shortAddress = (addr: string): string => {
  if (!addr || addr === '0x0000000000000000000000000000000000000000') return '-'
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const handleInitiateVoting = async (data: {
  duration: number
  quorumType: number
  priority: number
}) => {
  try {
    await daoStore.initiateVoting(
      proposalId.value,
      data.duration,
      data.quorumType,
      data.priority
    )
    toast.success('Голосование успешно начато!')
    await daoStore.loadVotings()
  } catch (error: any) {
    toast.error(error.message || 'Ошибка начала голосования')
  }
}

const handleCancelProposal = async () => {
  if (!confirm('Вы уверены, что хотите отменить это предложение?')) return

  try {
    await daoStore.cancelProposal(proposalId.value)
    toast.success('Предложение отменено')
    router.push('/proposals')
  } catch (error: any) {
    toast.error(error.message || 'Ошибка отмены предложения')
  }
}

const handleFinalizeVoting = async () => {
  if (!voting.value) return

  try {
    await daoStore.finalizeVoting(voting.value.id)
    toast.success('Голосование завершено!')
    await daoStore.loadVotings()
  } catch (error: any) {
    toast.error(error.message || 'Ошибка завершения голосования')
  }
}

const handleCancelVoting = async () => {
  if (!voting.value) return
  if (!confirm('Вы уверены, что хотите отменить голосование? Все токены будут возвращены.')) return

  try {
    await daoStore.cancelVoting(voting.value.id)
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
    daoStore.loadProposals(),
    daoStore.loadVotings()
  ])
  isLoading.value = false
})
</script>
