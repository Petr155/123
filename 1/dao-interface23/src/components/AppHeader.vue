<template>
  <v-app-bar app color="surface" elevation="2">
    <v-app-bar-nav-icon @click="drawer = !drawer" class="d-md-none" />
    
    <v-toolbar-title class="d-flex align-center">
      <v-icon icon="mdi-chart-line" color="primary" class="mr-2" />
      <span class="font-weight-bold">Venture DAO</span>
    </v-toolbar-title>

    <v-spacer />

    <!-- Desktop Navigation -->
    <div class="d-none d-md-flex align-center">
      <v-btn
        v-for="item in navigationItems"
        :key="item.path"
        :to="item.path"
        variant="text"
        class="mx-1"
        :prepend-icon="item.icon"
      >
        {{ item.title }}
      </v-btn>
    </div>

    <v-spacer />

    <!-- Balances (if connected) -->
    <div v-if="web3Store.isConnected" class="d-none d-lg-flex align-center mr-4">
      <v-chip
        v-if="web3Store.isMember"
        color="primary"
        variant="outlined"
        size="small"
        class="mr-2"
        prepend-icon="mdi-coin"
      >
        {{ formatNumber(web3Store.balances.profi) }} PROFI
      </v-chip>
      <v-chip
        color="success"
        variant="outlined"
        size="small"
        class="mr-2"
        prepend-icon="mdi-currency-eth"
      >
        {{ formatNumber(web3Store.balances.rtk) }} RTK
      </v-chip>
      <v-chip
        color="info"
        variant="outlined"
        size="small"
        prepend-icon="mdi-ethereum"
      >
        {{ formatNumber(web3Store.balances.eth) }} ETH
      </v-chip>
    </div>

    <!-- Connect Button -->
    <v-btn
      v-if="!web3Store.isConnected"
      color="primary"
      variant="elevated"
      prepend-icon="mdi-wallet"
      :loading="web3Store.isConnecting"
      @click="connectWallet"
    >
      Подключить кошелек
    </v-btn>

    <v-menu v-else>
      <template v-slot:activator="{ props }">
        <v-btn
          v-bind="props"
          variant="outlined"
          color="primary"
          prepend-icon="mdi-account"
          append-icon="mdi-chevron-down"
        >
          {{ web3Store.shortAddress }}
          <v-chip
            v-if="web3Store.isMember"
            color="success"
            size="x-small"
            class="ml-2"
          >
            Участник
          </v-chip>
        </v-btn>
      </template>

      <v-list>
        <v-list-item>
          <v-list-item-title class="text-caption text-grey">
            Роль: {{ roleLabel }}
          </v-list-item-title>
        </v-list-item>
        <v-divider />
        <v-list-item to="/profile">
          <template v-slot:prepend>
            <v-icon icon="mdi-account-circle" />
          </template>
          <v-list-item-title>Профиль</v-list-item-title>
        </v-list-item>
        <v-list-item v-if="web3Store.isOwner" to="/admin">
          <template v-slot:prepend>
            <v-icon icon="mdi-shield-crown" />
          </template>
          <v-list-item-title>Управление</v-list-item-title>
        </v-list-item>
        <v-divider />
        <v-list-item @click="disconnectWallet">
          <template v-slot:prepend>
            <v-icon icon="mdi-logout" color="error" />
          </template>
          <v-list-item-title class="text-error">Отключить</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>
  </v-app-bar>

  <!-- Mobile Navigation Drawer -->
  <v-navigation-drawer v-model="drawer" temporary location="left">
    <v-list>
      <v-list-item>
        <v-list-item-title class="text-h6 font-weight-bold">
          <v-icon icon="mdi-chart-line" color="primary" class="mr-2" />
          Venture DAO
        </v-list-item-title>
      </v-list-item>
      <v-divider />
      <v-list-item
        v-for="item in navigationItems"
        :key="item.path"
        :to="item.path"
        :prepend-icon="item.icon"
      >
        <v-list-item-title>{{ item.title }}</v-list-item-title>
      </v-list-item>
    </v-list>
  </v-navigation-drawer>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useWeb3Store } from '@/stores/web3'
import { useToast } from 'vue-toastification'

const router = useRouter()
const web3Store = useWeb3Store()
const toast = useToast()

const drawer = ref(false)

const navigationItems = computed(() => [
  { path: '/', title: 'Главная', icon: 'mdi-home' },
  { path: '/proposals', title: 'Предложения', icon: 'mdi-file-document-multiple' },
  ...(web3Store.isConnected ? [{ path: '/profile', title: 'Профиль', icon: 'mdi-account' }] : []),
  ...(web3Store.isOwner ? [{ path: '/admin', title: 'Управление', icon: 'mdi-shield-crown' }] : [])
])

const roleLabel = computed(() => {
  switch (web3Store.userRole) {
    case 'owner': return 'Владелец'
    case 'member': return 'Участник DAO'
    case 'user': return 'Пользователь'
    default: return 'Гость'
  }
})

const formatNumber = (value: string): string => {
  const num = parseFloat(value)
  if (num === 0) return '0'
  if (num < 0.0001) return '<0.0001'
  return num.toLocaleString('ru-RU', { 
    maximumFractionDigits: 4,
    minimumFractionDigits: 0 
  })
}

const connectWallet = async () => {
  try {
    await web3Store.connectWallet()
    toast.success('Кошелек успешно подключен!')
  } catch (error: any) {
    toast.error(error.message || 'Ошибка подключения кошелька')
  }
}

const disconnectWallet = () => {
  web3Store.disconnectWallet()
  router.push('/')
  toast.info('Кошелек отключен')
}
</script>
