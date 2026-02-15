<template>
  <v-footer app color="surface" class="text-center py-2">
    <v-container>
      <v-row justify="center" align="center">
        <v-col cols="12" md="6">
          <span class="text-caption text-grey">
            Venture DAO &copy; {{ new Date().getFullYear() }} - Децентрализованный венчурный фонд
          </span>
        </v-col>
        <v-col cols="12" md="6" class="d-flex justify-center justify-md-end">
          <v-chip
            v-if="web3Store.isConnected"
            size="small"
            variant="outlined"
            color="info"
            class="mr-2"
          >
            <v-icon start icon="mdi-network" size="small" />
            Chain ID: {{ web3Store.chainId }}
          </v-chip>
          <v-chip size="small" variant="outlined" color="grey">
            <v-icon start icon="mdi-ethereum" size="small" />
            Local Geth
          </v-chip>
        </v-col>
      </v-row>
    </v-container>
  </v-footer>
</template>

<script setup lang="ts">
import { useWeb3Store } from '@/stores/web3'

const web3Store = useWeb3Store()
</script>
