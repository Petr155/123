<template>
  <v-container>
    <!-- Hero Section -->
    <v-row justify="center" class="my-8">
      <v-col cols="12" md="10" lg="8" class="text-center">
        <v-icon icon="mdi-chart-line" size="64" color="primary" class="mb-4" />
        <h1 class="text-h2 font-weight-bold mb-4">
          Venture DAO
        </h1>
        <p class="text-h6 text-grey mb-6">
          Децентрализованная автономная организация для управления венчурным фондом
        </p>
        <div class="d-flex justify-center gap-4">
          <v-btn
            v-if="!web3Store.isConnected"
            color="primary"
            size="large"
            prepend-icon="mdi-wallet"
            @click="connectWallet"
          >
            Подключить MetaMask
          </v-btn>
          <v-btn
            v-else
            color="primary"
            size="large"
            to="/proposals"
            prepend-icon="mdi-file-document-multiple"
          >
            Смотреть предложения
          </v-btn>
          <v-btn
            variant="outlined"
            size="large"
            href="https://metamask.io/download/"
            target="_blank"
            prepend-icon="mdi-download"
          >
            Установить MetaMask
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <!-- Stats Section -->
    <v-row v-if="web3Store.isConnected">
      <v-col cols="12" sm="6" md="3">
        <StatsCard
          title="Участников DAO"
          :value="daoStore.members.length"
          icon="mdi-account-group"
          color="primary"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <StatsCard
          title="Активных голосований"
          :value="daoStore.activeVotings.length"
          icon="mdi-vote"
          color="success"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <StatsCard
          title="Всего предложений"
          :value="daoStore.proposals.length"
          icon="mdi-file-document"
          color="info"
        />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <StatsCard
          title="Ваш баланс PROFI"
          :value="formatBalance(web3Store.balances.profi)"
          icon="mdi-coin"
          color="warning"
          subtitle="Системный токен"
        />
      </v-col>
    </v-row>

    <!-- Active Votings Section -->
    <template v-if="web3Store.isConnected && daoStore.activeVotings.length > 0">
      <v-row class="mt-8">
        <v-col cols="12">
          <div class="d-flex align-center justify-space-between mb-4">
            <h2 class="text-h5 font-weight-bold">
              <v-icon icon="mdi-vote" color="success" class="mr-2" />
              Активные голосования
            </h2>
            <v-btn
              variant="text"
              to="/proposals"
              append-icon="mdi-arrow-right"
            >
              Все голосования
            </v-btn>
          </div>
        </v-col>
      </v-row>

      <v-row>
        <v-col
          v-for="voting in daoStore.activeVotings.slice(0, 3)"
          :key="voting.id"
          cols="12"
          md="6"
          lg="4"
        >
          <VotingCard
            :voting="voting"
            :proposal="voting.proposal"
          />
        </v-col>
      </v-row>
    </template>

    <!-- How It Works Section -->
    <v-row class="mt-12">
      <v-col cols="12" class="text-center mb-6">
        <h2 class="text-h4 font-weight-bold">Как это работает</h2>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="4">
        <v-card class="h-100 text-center pa-4" variant="outlined">
          <v-icon icon="mdi-account-plus" size="48" color="primary" class="mb-4" />
          <h3 class="text-h6 font-weight-bold mb-2">1. Станьте участником</h3>
          <p class="text-body-2 text-grey">
            Участники DAO могут создавать предложения и голосовать с помощью PROFI токенов.
          </p>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="h-100 text-center pa-4" variant="outlined">
          <v-icon icon="mdi-file-document-plus" size="48" color="success" class="mb-4" />
          <h3 class="text-h6 font-weight-bold mb-2">2. Создавайте предложения</h3>
          <p class="text-body-2 text-grey">
            Предлагайте инвестиции в стартапы, изменения в составе DAO или управление токенами.
          </p>
        </v-card>
      </v-col>
      <v-col cols="12" md="4">
        <v-card class="h-100 text-center pa-4" variant="outlined">
          <v-icon icon="mdi-vote" size="48" color="info" class="mb-4" />
          <h3 class="text-h6 font-weight-bold mb-2">3. Голосуйте</h3>
          <p class="text-body-2 text-grey">
            Голосуйте за или против предложений. Делегируйте свои голоса через RTK токены.
          </p>
        </v-card>
      </v-col>
    </v-row>

    <!-- Token Info Section -->
    <v-row class="mt-12">
      <v-col cols="12" class="text-center mb-6">
        <h2 class="text-h4 font-weight-bold">Токены системы</h2>
      </v-col>
    </v-row>

    <v-row>
      <v-col cols="12" md="6">
        <v-card class="h-100" variant="outlined">
          <v-card-item>
            <template v-slot:prepend>
              <v-avatar color="primary" size="48">
                <v-icon icon="mdi-coin" size="24" />
              </v-avatar>
            </template>
            <v-card-title>PROFI Token</v-card-title>
            <v-card-subtitle>Системный токен</v-card-subtitle>
          </v-card-item>
          <v-card-text>
            <v-list density="compact">
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-information" size="small" />
                </template>
                <v-list-item-title>Общая эмиссия: 100,000 PROFI</v-list-item-title>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-decimal" size="small" />
                </template>
                <v-list-item-title>Десятичные знаки: 12</v-list-item-title>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-vote" size="small" />
                </template>
                <v-list-item-title>3 PROFI = 1 голос</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
      <v-col cols="12" md="6">
        <v-card class="h-100" variant="outlined">
          <v-card-item>
            <template v-slot:prepend>
              <v-avatar color="success" size="48">
                <v-icon icon="mdi-currency-eur" size="24" />
              </v-avatar>
            </template>
            <v-card-title>RTK Token</v-card-title>
            <v-card-subtitle>Wrap-токен для делегирования</v-card-subtitle>
          </v-card-item>
          <v-card-text>
            <v-list density="compact">
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-information" size="small" />
                </template>
                <v-list-item-title>Общая эмиссия: 20,000,000 RTK</v-list-item-title>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-decimal" size="small" />
                </template>
                <v-list-item-title>Десятичные знаки: 12</v-list-item-title>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-swap-horizontal" size="small" />
                </template>
                <v-list-item-title>1 RTK = 0.5 PROFI = 1 ETH</v-list-item-title>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useWeb3Store } from '@/stores/web3'
import { useDAOStore } from '@/stores/dao'
import { StatsCard, VotingCard } from '@/components'
import { useToast } from 'vue-toastification'

const web3Store = useWeb3Store()
const daoStore = useDAOStore()
const toast = useToast()

const connectWallet = async () => {
  try {
    await web3Store.connectWallet()
    toast.success('Кошелек успешно подключен!')
  } catch (error: any) {
    toast.error(error.message || 'Ошибка подключения кошелька')
  }
}

const formatBalance = (value: string): string => {
  const num = parseFloat(value)
  if (num === 0) return '0'
  if (num < 0.0001) return '<0.0001'
  return num.toLocaleString('ru-RU', { 
    maximumFractionDigits: 4,
    minimumFractionDigits: 0 
  })
}

onMounted(async () => {
  if (web3Store.isConnected) {
    await Promise.all([
      daoStore.loadMembers(),
      daoStore.loadProposals(),
      daoStore.loadVotings()
    ])
  }
})
</script>

<style scoped>
.gap-4 {
  gap: 16px;
}
</style>
