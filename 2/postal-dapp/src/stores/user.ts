import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { web3Service } from '@/services/web3.service'
import { Role, type User, type Employee, type Notification } from '@/types/contract'

export const useUserStore = defineStore('user', () => {
  // State
  const account = ref<string>('')
  const user = ref<User | null>(null)
  const employee = ref<Employee | null>(null)
  const notifications = ref<Notification[]>([])
  const isLoading = ref(false)
  const isInitialized = ref(false)
  const error = ref<string | null>(null)

  // Getters
  const isConnected = computed(() => !!account.value)
  const isRegistered = computed(() => user.value?.exists || false)
  const userRole = computed(() => user.value?.role || Role.None)
  const isAdmin = computed(() => userRole.value === Role.Admin)
  const isEmployee = computed(() => userRole.value === Role.Employee)
  const isUser = computed(() => userRole.value === Role.User)
  const balance = computed(() => user.value?.balance || '0')
  const formattedBalance = computed(() => {
    return web3Service.formatBalance(balance.value)
  })
  const officeId = computed(() => employee.value?.officeId || '')
  const unreadNotifications = computed(() => 
    notifications.value.filter(n => !n.read).length
  )

  // Actions
  async function init() {
    isLoading.value = true
    error.value = null
    
    try {
      const success = await web3Service.init()
      if (success) {
        account.value = web3Service.getAccount()
        await loadUserData()
        isInitialized.value = true
      }
    } catch (err: any) {
      error.value = err.message || 'Ошибка инициализации'
      console.error('Init error:', err)
    } finally {
      isLoading.value = false
    }
  }

  async function loadUserData() {
    if (!account.value) return
    
    try {
      // Загружаем данные пользователя
      const userData = await web3Service.getUser(account.value)
      if (userData) {
        user.value = userData
        
        // Если сотрудник, загружаем дополнительные данные
        if (userData.role === Role.Employee) {
          const employeeData = await web3Service.getEmployee(account.value)
          if (employeeData) {
            employee.value = employeeData
          }
        }
      }

      // Загружаем уведомления
      await loadNotifications()
    } catch (err: any) {
      console.error('Error loading user data:', err)
    }
  }

  async function loadNotifications() {
    if (!account.value) return
    
    try {
      const notifs = await web3Service.getNotifications(account.value)
      notifications.value = notifs
    } catch (err: any) {
      console.error('Error loading notifications:', err)
    }
  }

  async function register(name: string, homeAddress: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.registerUser(name, homeAddress)
      await loadUserData()
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка регистрации'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function updateProfile(name: string, homeAddress: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.updateProfile(name, homeAddress)
      await loadUserData()
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка обновления профиля'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function deposit() {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.deposit()
      await loadUserData()
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка пополнения баланса'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  function markNotificationRead(index: number) {
    if (notifications.value[index]) {
      notifications.value[index].read = true
    }
  }

  function clearError() {
    error.value = null
  }

  return {
    // State
    account,
    user,
    employee,
    notifications,
    isLoading,
    isInitialized,
    error,
    
    // Getters
    isConnected,
    isRegistered,
    userRole,
    isAdmin,
    isEmployee,
    isUser,
    balance,
    formattedBalance,
    officeId,
    unreadNotifications,
    
    // Actions
    init,
    loadUserData,
    loadNotifications,
    register,
    updateProfile,
    deposit,
    markNotificationRead,
    clearError
  }
})
