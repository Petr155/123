<template>
  <v-container>
    <!-- Header -->
    <v-row class="mb-6">
      <v-col cols="12">
        <h1 class="text-h4 font-weight-bold">
          <v-icon icon="mdi-account" color="primary" class="mr-2" />
          Профиль
        </h1>
      </v-col>
    </v-row>

    <!-- User Info -->
    <v-row>
      <v-col cols="12" lg="4">
        <v-card class="mb-4">
          <v-card-text class="text-center py-8">
            <v-avatar size="120" color="primary" class="mb-4">
              <v-icon icon="mdi-account" size="64" />
            </v-avatar>
            <h2 class="text-h5 font-weight-bold">{{ web3Store.shortAddress }}</h2>
            <v-chip
              :color="roleColor"
              variant="outlined"
              class="mt-2"
            >
              {{ roleLabel }}
            </v-chip>
            <div v-if="web3Store.isMember && web3Store.memberSince" class="mt-4">
              <div class="text-caption text-grey">Участник с</div>
              <div>{{ memberSinceDate }}</div>
            </div>
          </v-card-text>
        </v-card>

        <!-- Balances -->
        <v-card>
          <v-card-title>Балансы</v-card-title>
          <v-list>
            <v-list-item>
              <template v-slot:prepend>
                <v-icon icon="mdi-ethereum" color="info" />
              </template>
              <v-list-item-title>ETH</v-list-item-title>
              <v-list-item-subtitle>{{ formatBalance(web3Store.balances.eth) }}</v-list-item-subtitle>
            </v-list-item>
            <v-list-item v-if="web3Store.isMember">
              <template v-slot:prepend>
                <v-icon icon="mdi-coin" color="primary" />
              </template>
              <v-list-item-title>PROFI</v-list-item-title>
              <v-list-item-subtitle>{{ formatBalance(web3Store.balances.profi) }}</v-list-item-subtitle>
            </v-list-item>
            <v-list-item>
              <template v-slot:prepend>
                <v-icon icon="mdi-currency-eur" color="success" />
              </template>
              <v-list-item-title>RTK</v-list-item-title>
              <v-list-item-subtitle>{{ formatBalance(web3Store.balances.rtk) }}</v-list-item-subtitle>
            </v-list-item>
          </v-list>
          <v-card-actions v-if="!web3Store.isMember">
            <v-btn
              color="success"
              variant="elevated"
              prepend-icon="mdi-currency-eth"
              block
              @click="showBuyDialog = true"
            >
              Купить RTK
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>

      <!-- Main Content -->
      <v-col cols="12" lg="8">
        <v-tabs v-model="activeTab" class="mb-4">
          <v-tab value="proposals">
            <v-icon icon="mdi-file-document" class="mr-2" />
            Мои предложения
          </v-tab>
          <v-tab value="votes">
            <v-icon icon="mdi-vote" class="mr-2" />
            Мои голоса
          </v-tab>
          <v-tab value="delegations">
            <v-icon icon="mdi-handshake" class="mr-2" />
            Делегирования
          </v-tab>
        </v-tabs>

        <!-- Proposals Tab -->
        <v-window-item value="proposals">
          <v-card v-if="userProposals.length === 0" variant="outlined">
            <v-card-text class="text-center py-8">
              <v-icon icon="mdi-inbox-outline" size="64" color="grey" />
              <p class="text-h6 text-grey mt-4">Нет предложений</p>
              <p class="text-body-2 text-grey">
                Вы еще не создавали предложений
              </p>
              <v-btn
                v-if="web3Store.canCreateProposal"
                color="primary"
                to="/proposals"
                class="mt-4"
              >
                Создать предложение
              </v-btn>
            </v-card-text>
          </v-card>

          <v-row v-else>
            <v-col
              v-for="proposal in userProposals"
              :key="proposal.id"
              cols="12"
            >
              <ProposalCard
                :proposal="proposal"
                :voting="getVotingForProposal(proposal.id)"
              />
            </v-col>
          </v-row>
        </v-window-item>

        <!-- Votes Tab -->
        <v-window-item value="votes">
          <v-card v-if="userVotesList.length === 0" variant="outlined">
            <v-card-text class="text-center py-8">
              <v-icon icon="mdi-inbox-outline" size="64" color="grey" />
              <p class="text-h6 text-grey mt-4">Нет голосов</p>
              <p class="text-body-2 text-grey">
                Вы еще не участвовали в голосованиях
              </p>
              <v-btn
                color="primary"
                to="/proposals"
                class="mt-4"
              >
                Перейти к голосованиям
              </v-btn>
            </v-card-text>
          </v-card>

          <v-row v-else>
            <v-col
              v-for="vote in userVotesList"
              :key="vote.votingId"
              cols="12"
            >
              <v-card variant="outlined">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar :color="vote.option === 1 ? 'success' : 'error'" size="40">
                      <v-icon :icon="vote.option === 1 ? 'mdi-thumb-up' : 'mdi-thumb-down'" />
                    </v-avatar>
                  </template>
                  <v-card-title>
                    Голосование #{{ vote.votingId }}
                  </v-card-title>
                  <template v-slot:append>
                    <v-chip
                      :color="vote.option === 1 ? 'success' : 'error'"
                      variant="outlined"
                    >
                      {{ vote.option === 1 ? 'За' : 'Против' }}
                    </v-chip>
                  </template>
                </v-card-item>
                <v-card-text>
                  <div class="d-flex justify-space-between">
                    <div>
                      <div class="text-caption text-grey">Токенов вложено</div>
                      <div class="font-weight-medium">{{ formatTokenAmount(vote.tokens) }} PROFI</div>
                    </div>
                    <v-btn
                      :to="`/voting/${vote.votingId}`"
                      variant="text"
                      size="small"
                    >
                      Подробнее
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </v-window-item>

        <!-- Delegations Tab -->
        <v-window-item value="delegations">
          <v-card v-if="daoStore.userDelegations.length === 0" variant="outlined">
            <v-card-text class="text-center py-8">
              <v-icon icon="mdi-inbox-outline" size="64" color="grey" />
              <p class="text-h6 text-grey mt-4">Нет делегирований</p>
              <p class="text-body-2 text-grey">
                Вы еще не делегировали свои голоса
              </p>
              <v-btn
                color="success"
                to="/proposals"
                class="mt-4"
              >
                Перейти к голосованиям
              </v-btn>
            </v-card-text>
          </v-card>

          <v-row v-else>
            <v-col
              v-for="delegation in daoStore.userDelegations"
              :key="`${delegation.votingId}-${delegation.delegatee}`"
              cols="12"
            >
              <v-card variant="outlined">
                <v-card-item>
                  <template v-slot:prepend>
                    <v-avatar color="success" size="40">
                      <v-icon icon="mdi-handshake" />
                    </v-avatar>
                  </template>
                  <v-card-title>
                    Делегирование #{{ delegation.votingId }}
                  </v-card-title>
                  <template v-slot:append>
                    <v-chip color="success" variant="outlined">
                      {{ formatTokenAmount(delegation.amount) }} RTK
                    </v-chip>
                  </template>
                </v-card-item>
                <v-card-text>
                  <v-row>
                    <v-col cols="6">
                      <div class="text-caption text-grey">Делегат</div>
                      <div class="font-weight-medium">{{ shortAddress(delegation.delegatee) }}</div>
                    </v-col>
                    <v-col cols="6">
                      <div class="text-caption text-grey">Дата</div>
                      <div class="font-weight-medium">{{ formatDate(delegation.createdAt) }}</div>
                    </v-col>
                  </v-row>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </v-window-item>
      </v-col>
    </v-row>

    <!-- Buy RTK Dialog -->
    <BuyRTKDialog
      v-model="showBuyDialog"
      :max-eth="web3Store.balances.eth"
      @submit="handleBuyRTK"
    />
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useWeb3Store } from '@/stores/web3'
import { useDAOStore } from '@/stores/dao'
import { ProposalCard, BuyRTKDialog } from '@/components'
import { useToast } from 'vue-toastification'
import dayjs from 'dayjs'

const web3Store = useWeb3Store()
const daoStore = useDAOStore()
const toast = useToast()

const activeTab = ref('proposals')
const showBuyDialog = ref(false)

// Computed
const roleLabel = computed(() => {
  switch (web3Store.userRole) {
    case 'owner': return 'Владелец'
    case 'member': return 'Участник DAO'
    case 'user': return 'Пользователь'
    default: return 'Гость'
  }
})

const roleColor = computed(() => {
  switch (web3Store.userRole) {
    case 'owner': return 'warning'
    case 'member': return 'success'
    case 'user': return 'info'
    default: return 'grey'
  }
})

const memberSinceDate = computed(() => {
  if (!web3Store.memberSince) return ''
  return dayjs.unix(web3Store.memberSince).format('DD.MM.YYYY')
})

const userProposals = computed(() => {
  if (!web3Store.account) return []
  return daoStore.proposals.filter(
    p => p.proposer.toLowerCase() === web3Store.account!.toLowerCase()
  )
})

const userVotesList = computed(() => {
  const votes: Array<{
    votingId: number
    option: number
    tokens: string
  }> = []
  
  daoStore.userVotes.forEach((vote, votingId) => {
    if (vote.option !== 0) {
      votes.push({
        votingId,
        option: vote.option,
        tokens: vote.tokens
      })
    }
  })
  
  return votes.reverse()
})

// Methods
const formatBalance = (value: string): string => {
  const num = parseFloat(value)
  if (num === 0) return '0'
  if (num < 0.0001) return '<0.0001'
  return num.toLocaleString('ru-RU', { 
    maximumFractionDigits: 4,
    minimumFractionDigits: 0 
  })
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

const shortAddress = (addr: string): string => {
  if (!addr) return '-'
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}

const formatDate = (timestamp: number): string => {
  return dayjs.unix(timestamp).format('DD.MM.YYYY HH:mm')
}

const getVotingForProposal = (proposalId: number) => {
  return daoStore.getVotingForProposal(proposalId) || null
}

const handleBuyRTK = async (ethAmount: string) => {
  try {
    await daoStore.buyRTK(ethAmount)
    toast.success('RTK токены успешно куплены!')
  } catch (error: any) {
    toast.error(error.message || 'Ошибка покупки RTK')
  }
}

onMounted(async () => {
  await Promise.all([
    daoStore.loadProposals(),
    daoStore.loadVotings()
  ])
  
  if (web3Store.isConnected) {
    // Load user votes for all votings
    for (const voting of daoStore.votings) {
      await daoStore.loadUserVote(voting.id)
    }
    await daoStore.loadUserDelegations()
  }
})
</script>
