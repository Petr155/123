import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import Web3 from 'web3'
import type { Contract } from 'web3-eth-contract'
import { ProfiTokenABI, RtkTokenABI, VentureDAOABI } from '@/services/abis'
import { CONTRACT_ADDRESSES, NETWORK_CONFIG } from '@/config'
import type { UserBalances, UserRole } from '@/types'

export const useWeb3Store = defineStore('web3', () => {
  // State
  const web3 = ref<Web3 | null>(null)
  const account = ref<string>('')
  const chainId = ref<number>(0)
  const isConnected = ref(false)
  const isConnecting = ref(false)
  
  // Contracts
  const profiTokenContract = ref<Contract | null>(null)
  const rtkTokenContract = ref<Contract | null>(null)
  const ventureDAOContract = ref<Contract | null>(null)
  
  // User data
  const userRole = ref<UserRole>('guest')
  const isMember = ref(false)
  const isOwner = ref(false)
  const balances = ref<UserBalances>({ eth: '0', profi: '0', rtk: '0' })
  const memberSince = ref<number>(0)

  // Getters
  const shortAddress = computed(() => {
    if (!account.value) return ''
    return `${account.value.slice(0, 6)}...${account.value.slice(-4)}`
  })

  const canCreateProposal = computed(() => isMember.value)
  const canVote = computed(() => isMember.value)
  const canDelegate = computed(() => isConnected.value && !isMember.value)
  const canAccessAdmin = computed(() => isOwner.value)

  // Actions
  const initWeb3 = async () => {
    if (window.ethereum) {
      web3.value = new Web3(window.ethereum)
      
      profiTokenContract.value = new web3.value.eth.Contract(
        ProfiTokenABI as any,
        CONTRACT_ADDRESSES.PROFI_TOKEN
      )
      rtkTokenContract.value = new web3.value.eth.Contract(
        RtkTokenABI as any,
        CONTRACT_ADDRESSES.RTK_TOKEN
      )
      ventureDAOContract.value = new web3.value.eth.Contract(
        VentureDAOABI as any,
        CONTRACT_ADDRESSES.VENTURE_DAO
      )
      
      return true
    }
    return false
  }

  const connectWallet = async (): Promise<boolean> => {
    if (!window.ethereum) {
      throw new Error('MetaMask не установлен. Пожалуйста, установите MetaMask для использования приложения.')
    }

    isConnecting.value = true
    
    try {
      await initWeb3()
      
      const accounts = await window.ethereum.request({ 
        method: 'eth_requestAccounts' 
      })
      
      if (accounts.length === 0) {
        throw new Error('Не удалось получить аккаунты. Пожалуйста, разрешите доступ к аккаунтам в MetaMask.')
      }
      
      account.value = accounts[0]
      
      const chainIdHex = await window.ethereum.request({ method: 'eth_chainId' })
      chainId.value = parseInt(chainIdHex, 16)
      
      // Try to switch to correct network
      if (chainId.value !== NETWORK_CONFIG.CHAIN_ID) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${NETWORK_CONFIG.CHAIN_ID.toString(16)}` }]
          })
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: `0x${NETWORK_CONFIG.CHAIN_ID.toString(16)}`,
                chainName: NETWORK_CONFIG.CHAIN_NAME,
                rpcUrls: [NETWORK_CONFIG.RPC_URL],
                nativeCurrency: {
                  name: 'ETH',
                  symbol: 'ETH',
                  decimals: 18
                }
              }]
            })
          }
        }
      }
      
      isConnected.value = true
      
      await updateUserData()
      setupEventListeners()
      
      return true
    } catch (error: any) {
      console.error('Connection error:', error)
      throw error
    } finally {
      isConnecting.value = false
    }
  }

  const disconnectWallet = () => {
    account.value = ''
    chainId.value = 0
    isConnected.value = false
    isMember.value = false
    isOwner.value = false
    userRole.value = 'guest'
    balances.value = { eth: '0', profi: '0', rtk: '0' }
    memberSince.value = 0
  }

  const updateUserData = async () => {
    if (!web3.value || !account.value || !ventureDAOContract.value) return

    try {
      // Check if member
      const memberStatus = await ventureDAOContract.value.methods.isMember(account.value).call()
      isMember.value = memberStatus as boolean

      // Check if owner
      const ownerAddress = await ventureDAOContract.value.methods.owner().call()
      isOwner.value = (ownerAddress as string).toLowerCase() === account.value.toLowerCase()

      // Set user role
      if (isOwner.value) {
        userRole.value = 'owner'
      } else if (isMember.value) {
        userRole.value = 'member'
      } else {
        userRole.value = 'user'
      }

      // Get member info if member
      if (isMember.value) {
        const memberInfo = await ventureDAOContract.value.methods.daoMembers(account.value).call()
        memberSince.value = Number(memberInfo.joinedAt)
      }

      await updateBalances()
    } catch (error) {
      console.error('Error updating user data:', error)
    }
  }

  const updateBalances = async () => {
    if (!web3.value || !account.value) return

    try {
      // Get ETH balance
      const ethBalance = await web3.value.eth.getBalance(account.value)
      balances.value.eth = web3.value.utils.fromWei(ethBalance, 'ether')

      // Get PROFI balance (if member)
      if (isMember.value && profiTokenContract.value) {
        const profiBalance = await profiTokenContract.value.methods.balanceOf(account.value).call()
        balances.value.profi = formatTokenAmount(profiBalance as string)
      }

      // Get RTK balance
      if (rtkTokenContract.value) {
        const rtkBalance = await rtkTokenContract.value.methods.balanceOf(account.value).call()
        balances.value.rtk = formatTokenAmount(rtkBalance as string)
      }
    } catch (error) {
      console.error('Error updating balances:', error)
    }
  }

  const formatTokenAmount = (amount: string | bigint): string => {
    if (!web3.value) return '0'
    const decimals = 12
    const amountBigInt = BigInt(amount)
    const divisor = BigInt(10) ** BigInt(decimals)
    const integerPart = amountBigInt / divisor
    const fractionalPart = amountBigInt % divisor
    const fractionalStr = fractionalPart.toString().padStart(decimals, '0')
    return `${integerPart}.${fractionalStr.slice(0, 4)}`
  }

  const parseTokenAmount = (amount: string): string => {
    if (!web3.value) return '0'
    const decimals = 12
    const [integerPart, fractionalPart = ''] = amount.split('.')
    const paddedFractional = fractionalPart.padEnd(decimals, '0').slice(0, decimals)
    return (BigInt(integerPart) * BigInt(10) ** BigInt(decimals) + BigInt(paddedFractional)).toString()
  }

  const setupEventListeners = () => {
    if (!window.ethereum) return

    window.ethereum.on('accountsChanged', (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnectWallet()
      } else {
        account.value = accounts[0]
        updateUserData()
      }
    })

    window.ethereum.on('chainChanged', (chainIdHex: string) => {
      chainId.value = parseInt(chainIdHex, 16)
      window.location.reload()
    })
  }

  return {
    // State
    web3,
    account,
    chainId,
    isConnected,
    isConnecting,
    isMember,
    isOwner,
    userRole,
    balances,
    memberSince,
    profiTokenContract,
    rtkTokenContract,
    ventureDAOContract,
    
    // Getters
    shortAddress,
    canCreateProposal,
    canVote,
    canDelegate,
    canAccessAdmin,
    
    // Actions
    connectWallet,
    disconnectWallet,
    updateUserData,
    updateBalances,
    formatTokenAmount,
    parseTokenAmount,
    initWeb3
  }
})

// Type augmentation for window.ethereum
declare global {
  interface Window {
    ethereum?: any
  }
}
