import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { web3Service } from '@/services/web3.service'
import { 
  type Shipment, 
  type TransitPoint, 
  type ShipmentInput,
  ShipmentStatus 
} from '@/types/contract'

export const useShipmentsStore = defineStore('shipments', () => {
  // State
  const allShipments = ref<string[]>([])
  const shipmentsCache = ref<Map<string, Shipment>>(new Map())
  const transitsCache = ref<Map<string, TransitPoint[]>>(new Map())
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const searchQuery = ref('')
  const statusFilter = ref<ShipmentStatus | null>(null)

  // Getters
  const shipmentsList = computed(() => {
    let list = allShipments.value.map(trackNumber => shipmentsCache.value.get(trackNumber))
      .filter((s): s is Shipment => s !== undefined)
    
    // Фильтр по поиску
    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      list = list.filter(s => 
        s.trackNumber.toLowerCase().includes(query) ||
        s.sender.toLowerCase().includes(query) ||
        s.receiver.toLowerCase().includes(query)
      )
    }
    
    // Фильтр по статусу
    if (statusFilter.value !== null) {
      list = list.filter(s => s.status === statusFilter.value)
    }
    
    return list.sort((a, b) => parseInt(b.createdAt) - parseInt(a.createdAt))
  })

  const incomingShipments = computed(() => {
    const account = web3Service.getAccount()
    return shipmentsList.value.filter(s => s.receiver.toLowerCase() === account.toLowerCase())
  })

  const outgoingShipments = computed(() => {
    const account = web3Service.getAccount()
    return shipmentsList.value.filter(s => s.sender.toLowerCase() === account.toLowerCase())
  })

  const activeShipments = computed(() => 
    shipmentsList.value.filter(s => 
      s.status !== ShipmentStatus.Received && 
      s.status !== ShipmentStatus.Refused
    )
  )

  const completedShipments = computed(() => 
    shipmentsList.value.filter(s => 
      s.status === ShipmentStatus.Received || 
      s.status === ShipmentStatus.Refused
    )
  )

  // Actions
  async function loadAllShipments() {
    isLoading.value = true
    error.value = null
    
    try {
      const tracks = await web3Service.getAllShipments()
      allShipments.value = tracks
      
      // Загружаем детали для каждого отправления
      for (const trackNumber of tracks) {
        if (!shipmentsCache.value.has(trackNumber)) {
          await loadShipment(trackNumber)
        }
      }
    } catch (err: any) {
      error.value = err.message || 'Ошибка загрузки отправлений'
      console.error('Error loading shipments:', err)
    } finally {
      isLoading.value = false
    }
  }

  async function loadShipment(trackNumber: string): Promise<Shipment | null> {
    try {
      const shipment = await web3Service.getShipment(trackNumber)
      if (shipment) {
        shipmentsCache.value.set(trackNumber, shipment)
      }
      return shipment
    } catch (err: any) {
      console.error(`Error loading shipment ${trackNumber}:`, err)
      return null
    }
  }

  async function loadShipmentTransits(trackNumber: string): Promise<TransitPoint[]> {
    try {
      const transits = await web3Service.getShipmentTransits(trackNumber)
      transitsCache.value.set(trackNumber, transits)
      return transits
    } catch (err: any) {
      console.error(`Error loading transits for ${trackNumber}:`, err)
      return []
    }
  }

  async function createShipment(input: ShipmentInput): Promise<string> {
    isLoading.value = true
    error.value = null
    
    try {
      const trackNumber = await web3Service.createShipment(input)
      await loadAllShipments()
      return trackNumber
    } catch (err: any) {
      error.value = err.message || 'Ошибка создания отправления'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function addTransitPoint(trackNumber: string, weight: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.addTransitPoint(trackNumber, weight)
      await loadShipment(trackNumber)
      await loadShipmentTransits(trackNumber)
    } catch (err: any) {
      error.value = err.message || 'Ошибка добавления точки транзита'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function deliverShipment(trackNumber: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.deliverShipment(trackNumber)
      await loadShipment(trackNumber)
    } catch (err: any) {
      error.value = err.message || 'Ошибка доставки отправления'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function receiveShipment(trackNumber: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.receiveShipment(trackNumber)
      await loadShipment(trackNumber)
    } catch (err: any) {
      error.value = err.message || 'Ошибка получения отправления'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  async function refuseShipment(trackNumber: string) {
    isLoading.value = true
    error.value = null
    
    try {
      await web3Service.refuseShipment(trackNumber)
      await loadShipment(trackNumber)
    } catch (err: any) {
      error.value = err.message || 'Ошибка отказа от отправления'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  function getShipment(trackNumber: string): Shipment | undefined {
    return shipmentsCache.value.get(trackNumber)
  }

  function getTransits(trackNumber: string): TransitPoint[] {
    return transitsCache.value.get(trackNumber) || []
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
  }

  function setStatusFilter(status: ShipmentStatus | null) {
    statusFilter.value = status
  }

  function clearError() {
    error.value = null
  }

  return {
    // State
    allShipments,
    shipmentsCache,
    transitsCache,
    isLoading,
    error,
    searchQuery,
    statusFilter,
    
    // Getters
    shipmentsList,
    incomingShipments,
    outgoingShipments,
    activeShipments,
    completedShipments,
    
    // Actions
    loadAllShipments,
    loadShipment,
    loadShipmentTransits,
    createShipment,
    addTransitPoint,
    deliverShipment,
    receiveShipment,
    refuseShipment,
    getShipment,
    getTransits,
    setSearchQuery,
    setStatusFilter,
    clearError
  }
})
