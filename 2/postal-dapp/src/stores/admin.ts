import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { web3Service } from '@/services/web3.service'
import { Role, type User, type Employee } from '@/types/contract'

interface EmployeeData {
  address: string
  user: User
  employee: Employee
}

export const useAdminStore = defineStore('admin', () => {
  // State
  const employees = ref<EmployeeData[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const systemInitialized = ref(false)

  // Getters
  const employeesList = computed(() => employees.value)
  
  const employeesByOffice = computed(() => {
    const grouped = new Map<string, EmployeeData[]>()
    for (const emp of employees.value) {
      const officeId = emp.employee.officeId
      if (!grouped.has(officeId)) {
        grouped.set(officeId, [])
      }
      grouped.get(officeId)!.push(emp)
    }
    return grouped
  })

  // Actions
  async function checkInitialization() {
    try {
      systemInitialized.value = await web3Service.isInitialized()
      return systemInitialized.value
    } catch (err: any) {
      console.error('Error checking initialization:', err)
      return false
    }
  }

  async function initSystem(employee1: string, employee2: string, user1: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.initSystem(employee1, employee2, user1)
      systemInitialized.value = true
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка инициализации системы'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function loadEmployees() {
    isLoading.value = true
    error.value = null
    
    try {
      const addresses = await web3Service.getAllEmployees()
      const loaded: EmployeeData[] = []
      
      for (const address of addresses) {
        const [user, employee] = await Promise.all([
          web3Service.getUser(address),
          web3Service.getEmployee(address)
        ])
        
        if (user && employee) {
          loaded.push({ address, user, employee })
        }
      }
      
      employees.value = loaded
    } catch (err: any) {
      error.value = err.message || 'Ошибка загрузки сотрудников'
      console.error('Error loading employees:', err)
    } finally {
      isLoading.value = false
    }
  }

  async function addEmployee(
    address: string, 
    name: string, 
    homeAddress: string, 
    officeIndex: string
  ) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.addEmployee(address, name, homeAddress, officeIndex)
      await loadEmployees()
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка добавления сотрудника'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function removeEmployee(address: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.removeEmployee(address)
      await loadEmployees()
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка удаления сотрудника'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function changeEmployeeOffice(address: string, newOfficeIndex: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.changeEmployeeOffice(address, newOfficeIndex)
      await loadEmployees()
      return true
    } catch (err: any) {
      error.value = err.message || 'Ошибка изменения отделения'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  function clearError() {
    error.value = null
  }

  return {
    // State
    employees,
    isLoading,
    error,
    systemInitialized,
    
    // Getters
    employeesList,
    employeesByOffice,
    
    // Actions
    checkInitialization,
    initSystem,
    loadEmployees,
    addEmployee,
    removeEmployee,
    changeEmployeeOffice,
    clearError
  }
})
