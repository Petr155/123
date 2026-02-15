<template>
  <v-container>
    <!-- Header -->
    <v-row class="mb-6">
      <v-col cols="12" md="8">
        <h1 class="text-h4 font-weight-bold">
          <v-icon icon="mdi-file-document-multiple" color="primary" class="mr-2" />
          Предложения
        </h1>
        <p class="text-body-1 text-grey mt-2">
          Просмотр и управление предложениями DAO
        </p>
      </v-col>
      <v-col cols="12" md="4" class="d-flex justify-md-end align-center">
        <v-btn
          v-if="web3Store.canCreateProposal"
          color="primary"
          prepend-icon="mdi-plus"
          @click="showCreateDialog = true"
        >
          Создать предложение
        </v-btn>
        <v-chip
          v-else-if="!web3Store.isConnected"
          color="warning"
          variant="outlined"
        >
          Подключите кошелек
        </v-chip>
        <v-chip
          v-else
          color="grey"
          variant="outlined"
        >
          Только для участников
        </v-chip>
      </v-col>
    </v-row>

    <!-- Filters -->
    <v-row class="mb-4">
      <v-col cols="12" sm="6" md="4">
        <v-text-field
          v-model="searchQuery"
          label="Поиск"
          variant="outlined"
          density="compact"
          prepend-inner-icon="mdi-magnify"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="filterStatus"
          :items="statusOptions"
          label="Статус"
          variant="outlined"
          density="compact"
          clearable
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="filterType"
          :items="typeOptions"
          label="Тип"
          variant="outlined"
          density="compact"
          clearable
        />
      </v-col>
    </v-row>

    <!-- Tabs -->
    <v-tabs v-model="activeTab" class="mb-4">
      <v-tab value="active">
        <v-icon icon="mdi-play-circle" class="mr-2" />
        Активные ({{ activeProposals.length }})
      </v-tab>
      <v-tab value="completed">
        <v-icon icon="mdi-check-circle" class="mr-2" />
        Завершенные ({{ completedProposals.length }})
      </v-tab>
      <v-tab value="all">
        <v-icon icon="mdi-view-list" class="mr-2" />
        Все ({{ filteredProposals.length }})
      </v-tab>
    </v-tabs>

    <!-- Loading State -->
    <v-row v-if="daoStore.isLoading">
      <v-col cols="12" class="text-center py-8">
        <v-progress-circular indeterminate color="primary" size="64" />
        <p class="text-body-1 text-grey mt-4">Загрузка предложений...</p>
      </v-col>
    </v-row>

    <!-- Empty State -->
    <v-row v-else-if="filteredProposals.length === 0">
      <v-col cols="12" class="text-center py-8">
        <v-icon icon="mdi-inbox-outline" size="64" color="grey" />
        <p class="text-h6 text-grey mt-4">Нет предложений</p>
        <p class="text-body-2 text-grey">
          {{ searchQuery ? 'Попробуйте изменить параметры поиска' : 'Создайте первое предложение' }}
        </p>
      </v-col>
    </v-row>

    <!-- Proposals List -->
    <v-row v-else>
      <v-col
        v-for="proposal in paginatedProposals"
        :key="proposal.id"
        cols="12"
      >
        <ProposalCard
          :proposal="proposal"
          :voting="getVotingForProposal(proposal.id)"
          :can-initiate="canInitiateVoting(proposal)"
          @initiate="openInitiateDialog"
        />
      </v-col>
    </v-row>

    <!-- Pagination -->
    <v-row v-if="filteredProposals.length > itemsPerPage">
      <v-col cols="12" class="d-flex justify-center">
        <v-pagination
          v-model="currentPage"
          :length="pageCount"
          :total-visible="7"
        />
      </v-col>
    </v-row>

    <!-- Create Proposal Dialog -->
    <CreateProposalDialog
      v-model="showCreateDialog"
      @submit="handleCreateProposal"
    />

    <!-- Initiate Voting Dialog -->
    <InitiateVotingDialog
      v-if="selectedProposal"
      v-model="showInitiateDialog"
      :proposal-id="selectedProposal.id"
      :proposal-type="selectedProposal.proposalType"
      @submit="handleInitiateVoting"
    />
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useWeb3Store } from '@/stores/web3'
import { useDAOStore } from '@/stores/dao'
import { ProposalCard, CreateProposalDialog, InitiateVotingDialog } from '@/components'
import { useToast } from 'vue-toastification'
import type { Proposal, ProposalType } from '@/types'

const web3Store = useWeb3Store()
const daoStore = useDAOStore()
const toast = useToast()

// State
const activeTab = ref('active')
const searchQuery = ref('')
const filterStatus = ref<number | null>(null)
const filterType = ref<number | null>(null)
const currentPage = ref(1)
const itemsPerPage = 10

const showCreateDialog = ref(false)
const showInitiateDialog = ref(false)
const selectedProposal = ref<Proposal | null>(null)

// Options
const statusOptions = [
  { title: 'Активные', value: 1 },
  { title: 'Завершенные', value: 0 }
]

const typeOptions = [
  { title: 'Инвестирование (A)', value: 0 },
  { title: 'Добавление (B)', value: 1 },
  { title: 'Добавить участника (C)', value: 2 },
  { title: 'Исключить участника (D)', value: 3 },
  { title: 'PROFI токен (E)', value: 4 },
  { title: 'RTK токен (F)', value: 5 }
]

// Computed
const activeProposals = computed(() => 
  daoStore.proposals.filter(p => p.isActive)
)

const completedProposals = computed(() => 
  daoStore.proposals.filter(p => !p.isActive)
)

const filteredProposals = computed(() => {
  let result = daoStore.proposals

  // Filter by tab
  if (activeTab.value === 'active') {
    result = result.filter(p => p.isActive)
  } else if (activeTab.value === 'completed') {
    result = result.filter(p => !p.isActive)
  }

  // Filter by search
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(p => 
      p.description.toLowerCase().includes(query) ||
      p.id.toString().includes(query) ||
      p.proposer.toLowerCase().includes(query)
    )
  }

  // Filter by status
  if (filterStatus.value !== null) {
    result = result.filter(p => p.isActive === (filterStatus.value === 1))
  }

  // Filter by type
  if (filterType.value !== null) {
    result = result.filter(p => p.proposalType === filterType.value)
  }

  return result
})

const paginatedProposals = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return filteredProposals.value.slice(start, end)
})

const pageCount = computed(() => 
  Math.ceil(filteredProposals.value.length / itemsPerPage)
)

// Methods
const getVotingForProposal = (proposalId: number) => {
  return daoStore.getVotingForProposal(proposalId) || null
}

const canInitiateVoting = (proposal: Proposal): boolean => {
  return proposal.isActive && 
         proposal.proposer.toLowerCase() === web3Store.account?.toLowerCase() &&
         !getVotingForProposal(proposal.id)
}

const openInitiateDialog = (proposalId: number) => {
  const proposal = daoStore.getProposalById(proposalId)
  if (proposal) {
    selectedProposal.value = proposal
    showInitiateDialog.value = true
  }
}

const handleCreateProposal = async (data: {
  proposalType: ProposalType
  description: string
  targetAddress: string
  amount: string
}) => {
  try {
    await daoStore.createProposal(
      data.proposalType,
      data.description,
      data.targetAddress,
      data.amount
    )
    toast.success('Предложение успешно создано!')
    await daoStore.loadProposals()
  } catch (error: any) {
    toast.error(error.message || 'Ошибка создания предложения')
  }
}

const handleInitiateVoting = async (data: {
  duration: number
  quorumType: number
  priority: number
}) => {
  if (!selectedProposal.value) return

  try {
    await daoStore.initiateVoting(
      selectedProposal.value.id,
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

onMounted(async () => {
  await Promise.all([
    daoStore.loadProposals(),
    daoStore.loadVotings()
  ])
})
</script>
