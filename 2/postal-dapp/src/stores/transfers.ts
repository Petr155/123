import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { web3Service } from '@/services/web3.service'
import { type MoneyTransfer, TransferStatus } from '@/types/contract'

export const useTransfersStore = defineStore('transfers', () => {
  // State
  const allTransfers = ref<string[]>([])
  const transfersCache = ref<Map<string, MoneyTransfer>>(new Map())
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // Getters
  const transfersList = computed(() => {
    return allTransfers.value
      .map(id => transfersCache.value.get(id))
      .filter((t): t is MoneyTransfer => t !== undefined)
      .sort((a, b) => parseInt(b.createdAt) - parseInt(a.createdAt))
  })

  const incomingTransfers = computed(() => {
    const account = web3Service.getAccount()
    return transfersList.value.filter(t => 
      t.receiver.toLowerCase() === account.toLowerCase()
    )
  })

  const outgoingTransfers = computed(() => {
    const account = web3Service.getAccount()
    return transfersList.value.filter(t => 
      t.sender.toLowerCase() === account.toLowerCase()
    )
  })

  const pendingIncoming = computed(() => 
    incomingTransfers.value.filter(t => t.status === TransferStatus.Pending)
  )

  const pendingOutgoing = computed(() => 
    outgoingTransfers.value.filter(t => t.status === TransferStatus.Pending)
  )

  // Actions
  async function loadUserTransfers() {
    isLoading.value = true
    error.value = null
    
    try {
      const account = web3Service.getAccount()
      const transferIds = await web3Service.getUserTransfers(account)
      allTransfers.value = transferIds
      
      // Загружаем детали для каждого перевода
      for (const transferId of transferIds) {
        if (!transfersCache.value.has(transferId)) {
          await loadTransfer(transferId)
        }
      }
    } catch (err: any) {
      error.value = err.message || 'Ошибка загрузки переводов'
      console.error('Error loading transfers:', err)
    } finally {
      isLoading.value = false
    }
  }

  async function loadTransfer(transferId: string): Promise<MoneyTransfer | null> {
    try {
      const transfer = await web3Service.getTransfer(transferId)
      if (transfer) {
        transfersCache.value.set(transferId, transfer)
      }
      return transfer
    } catch (err: any) {
      console.error(`Error loading transfer ${transferId}:`, err)
      return null
    }
  }

  async function createTransfer(receiver: string, amount: string, lifetimeDays: number): Promise<string> {
    isLoading.value = true
    error.value = null
    
    try {
      const amountInWei = web3Service.toWei(amount)
      const transferId = await web3Service.createTransfer(receiver, amountInWei, lifetimeDays)
      await loadUserTransfers()
      return transferId
    } catch (err: any) {
      error.value = err.message || 'Ошибка создания перевода'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function acceptTransfer(transferId: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.acceptTransfer(transferId)
      await loadTransfer(transferId)
    } catch (err: any) {
      error.value = err.message || 'Ошибка принятия перевода'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function rejectTransfer(transferId: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.rejectTransfer(transferId)
      await loadTransfer(transferId)
    } catch (err: any) {
      error.value = err.message || 'Ошибка отклонения перевода'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function cancelTransfer(transferId: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.cancelTransfer(transferId)
      await loadTransfer(transferId)
    } catch (err: any) {
      error.value = err.message || 'Ошибка отмены перевода'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  function getTransfer(transferId: string): MoneyTransfer | undefined {
    return transfersCache.value.get(transferId)
  }

  function isTransferExpired(transfer: MoneyTransfer): boolean {
    if (transfer.status !== TransferStatus.Pending) return false
    const now = Math.floor(Date.now() / 1000)
    return now > parseInt(transfer.expiryTime)
  }

  function getRemainingTime(transfer: MoneyTransfer): number {
    if (transfer.status !== TransferStatus.Pending) return 0
    const now = Math.floor(Date.now() / 1000)
    const remaining = parseInt(transfer.expiryTime) - now
    return remaining > 0 ? remaining : 0
  }

  function formatRemainingTime(seconds: number): string {
    if (seconds <= 0) return 'Истекло'
    const days = Math.floor(seconds / (24 * 3600))
    const hours = Math.floor((seconds % (24 * 3600)) / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (days > 0) return `${days}д ${hours}ч`
    if (hours > 0) return `${hours}ч ${minutes}м`
    return `${minutes}м`
  }

  function clearError() {
    error.value = null
  }

  return {
    // State
    allTransfers,
    transfersCache,
    isLoading,
    error,
    
    // Getters
    transfersList,
    incomingTransfers,
    outgoingTransfers,
    pendingIncoming,
    pendingOutgoing,
    
    // Actions
    loadUserTransfers,
    loadTransfer,
    createTransfer,
    acceptTransfer,
    rejectTransfer,
    cancelTransfer,
    getTransfer,
    isTransferExpired,
    getRemainingTime,
    formatRemainingTime,
    clearError
  }
})
