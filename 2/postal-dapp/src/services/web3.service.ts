import Web3 from 'web3'
import type { Contract, EventData } from 'web3-eth-contract'
import type { Callback } from 'web3-core'
import abi from '@/abi.json'
import type {
  User,
  Employee,
  Shipment,
  ShipmentInput,
  MoneyTransfer,
  TransitPoint,
  Notification
} from '@/types/contract'

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || ''
const RPC_URL = import.meta.env.VITE_RPC_URL || 'http://localhost:8545'
const CHAIN_ID = 1337

class Web3Service {
  private web3: Web3 | null = null
  private contract: Contract | null = null
  private account: string = ''
  private eventListeners: Map<string, any> = new Map()

  // Инициализация Web3
  async init(): Promise<boolean> {
    try {
      // Проверяем наличие MetaMask
      if (window.ethereum) {
        this.web3 = new Web3(window.ethereum)
        
        // Запрашиваем доступ к аккаунтам
        const accounts = await window.ethereum.request({ 
          method: 'eth_requestAccounts' 
        })
        
        if (accounts && accounts.length > 0) {
          this.account = accounts[0]
        }

        // Проверяем сеть
        const chainId = await this.web3.eth.getChainId()
        if (chainId !== CHAIN_ID) {
          try {
            await window.ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: '0x' + CHAIN_ID.toString(16) }],
            })
          } catch (switchError: any) {
            // Если сеть не добавлена, добавляем её
            if (switchError.code === 4902) {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [{
                  chainId: '0x' + CHAIN_ID.toString(16),
                  chainName: 'Local Geth',
                  nativeCurrency: {
                    name: 'ETH',
                    symbol: 'ETH',
                    decimals: 18
                  },
                  rpcUrls: [RPC_URL]
                }]
              })
            }
          }
        }
      } else {
        // Fallback на HTTP провайдер
        this.web3 = new Web3(RPC_URL)
      }

      // Создаем экземпляр контракта
      if (CONTRACT_ADDRESS) {
        this.contract = new this.web3.eth.Contract(abi as any, CONTRACT_ADDRESS)
      }

      // Устанавливаем слушатели событий MetaMask
      this.setupEventListeners()

      return true
    } catch (error) {
      console.error('Web3 initialization error:', error)
      return false
    }
  }

  // Настройка слушателей событий MetaMask
  private setupEventListeners() {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length > 0) {
          this.account = accounts[0]
          window.location.reload()
        }
      })

      window.ethereum.on('chainChanged', () => {
        window.location.reload()
      })
    }
  }

  // Получение текущего аккаунта
  getAccount(): string {
    return this.account
  }

  // Получение экземпляра Web3
  getWeb3(): Web3 | null {
    return this.web3
  }

  // Получение экземпляра контракта
  getContract(): Contract | null {
    return this.contract
  }

  // Проверка инициализации
  isInitialized(): boolean {
    return this.web3 !== null && this.contract !== null
  }

  // ============ VIEW ФУНКЦИИ ============

  // Получение данных пользователя
  async getUser(address: string): Promise<User | null> {
    if (!this.contract) return null
    try {
      const user = await this.contract.methods.users(address).call()
      return {
        name: user.name,
        homeAddress: user.homeAddress,
        balance: user.balance.toString(),
        role: parseInt(user.role.toString()),
        exists: user.exists
      }
    } catch (error) {
      console.error('Error getting user:', error)
      return null
    }
  }

  // Получение данных сотрудника
  async getEmployee(address: string): Promise<Employee | null> {
    if (!this.contract) return null
    try {
      const employee = await this.contract.methods.employees(address).call()
      return {
        officeId: employee.officeId,
        exists: employee.exists
      }
    } catch (error) {
      console.error('Error getting employee:', error)
      return null
    }
  }

  // Получение отправления по трек-номеру
  async getShipment(trackNumber: string): Promise<Shipment | null> {
    if (!this.contract) return null
    try {
      const shipment = await this.contract.methods.getShipment(trackNumber).call()
      return {
        trackNumber: shipment.trackNumber,
        sender: shipment.sender,
        receiver: shipment.receiver,
        shipmentType: parseInt(shipment.shipmentType.toString()),
        classType: parseInt(shipment.classType.toString()),
        deliveryDays: shipment.deliveryDays.toString(),
        deliveryCost: shipment.deliveryCost.toString(),
        weight: shipment.weight.toString(),
        declaredValue: shipment.declaredValue.toString(),
        totalCost: shipment.totalCost.toString(),
        destAddress: shipment.destAddress,
        sourceAddress: shipment.sourceAddress,
        status: parseInt(shipment.status.toString()),
        createdAt: shipment.createdAt.toString(),
        completedAt: shipment.completedAt.toString(),
        exists: shipment.exists
      }
    } catch (error) {
      console.error('Error getting shipment:', error)
      return null
    }
  }

  // Получение всех отправлений
  async getAllShipments(): Promise<string[]> {
    if (!this.contract) return []
    try {
      const shipments = await this.contract.methods.getAllShipments().call()
      return shipments as string[]
    } catch (error) {
      console.error('Error getting all shipments:', error)
      return []
    }
  }

  // Получение отправлений пользователя
  async getUserShipments(address: string): Promise<string[]> {
    if (!this.contract) return []
    try {
      const shipments = await this.contract.methods.userShipments(address).call()
      return shipments as string[]
    } catch (error) {
      console.error('Error getting user shipments:', error)
      return []
    }
  }

  // Получение точек транзита
  async getShipmentTransits(trackNumber: string): Promise<TransitPoint[]> {
    if (!this.contract) return []
    try {
      const transits = await this.contract.methods.getShipmentTransits(trackNumber).call()
      return transits.map((t: any) => ({
        employee: t.employee,
        officeId: t.officeId,
        weight: t.weight.toString(),
        timestamp: t.timestamp.toString()
      }))
    } catch (error) {
      console.error('Error getting shipment transits:', error)
      return []
    }
  }

  // Получение перевода по ID
  async getTransfer(transferId: string): Promise<MoneyTransfer | null> {
    if (!this.contract) return null
    try {
      const transfer = await this.contract.methods.getTransfer(transferId).call()
      return {
        id: transfer.id,
        sender: transfer.sender,
        receiver: transfer.receiver,
        amount: transfer.amount.toString(),
        lifetimeDays: transfer.lifetimeDays.toString(),
        expiryTime: transfer.expiryTime.toString(),
        status: parseInt(transfer.status.toString()),
        createdAt: transfer.createdAt.toString(),
        exists: transfer.exists
      }
    } catch (error) {
      console.error('Error getting transfer:', error)
      return null
    }
  }

  // Получение всех переводов пользователя
  async getUserTransfers(address: string): Promise<string[]> {
    if (!this.contract) return []
    try {
      const transfers = await this.contract.methods.userTransfers(address).call()
      return transfers as string[]
    } catch (error) {
      console.error('Error getting user transfers:', error)
      return []
    }
  }

  // Получение уведомлений
  async getNotifications(address: string): Promise<Notification[]> {
    if (!this.contract) return []
    try {
      const notifications = await this.contract.methods.getNotifications(address).call()
      return notifications.map((n: any) => ({
        message: n.message,
        timestamp: n.timestamp.toString(),
        read: n.read
      }))
    } catch (error) {
      console.error('Error getting notifications:', error)
      return []
    }
  }

  // Получение всех сотрудников
  async getAllEmployees(): Promise<string[]> {
    if (!this.contract) return []
    try {
      const employees = await this.contract.methods.getAllEmployees().call()
      return employees as string[]
    } catch (error) {
      console.error('Error getting all employees:', error)
      return []
    }
  }

  // Проверка инициализации системы
  async isInitialized(): Promise<boolean> {
    if (!this.contract) return false
    try {
      return await this.contract.methods.initialized().call()
    } catch (error) {
      console.error('Error checking initialization:', error)
      return false
    }
  }

  // Получение баланса
  async getBalance(address: string): Promise<string> {
    if (!this.contract) return '0'
    try {
      const user = await this.contract.methods.users(address).call()
      return user.balance.toString()
    } catch (error) {
      console.error('Error getting balance:', error)
      return '0'
    }
  }

  // Получение констант контракта
  async getDecimals(): Promise<number> {
    if (!this.contract) return 18
    try {
      const decimals = await this.contract.methods.DECIMALS().call()
      return parseInt(decimals.toString())
    } catch (error) {
      return 18
    }
  }

  // ============ WRITE ФУНКЦИИ ============

  // Регистрация пользователя
  async registerUser(name: string, homeAddress: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.registerUser(name, homeAddress).send({
        from: this.account,
        gas: 500000
      })
      return true
    } catch (error) {
      console.error('Error registering user:', error)
      throw error
    }
  }

  // Обновление профиля
  async updateProfile(name: string, homeAddress: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.updateProfile(name, homeAddress).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error updating profile:', error)
      throw error
    }
  }

  // Инициализация системы
  async initSystem(employee1: string, employee2: string, user1: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.initSystem(employee1, employee2, user1).send({
        from: this.account,
        gas: 5000000
      })
      return true
    } catch (error) {
      console.error('Error initializing system:', error)
      throw error
    }
  }

  // Добавление сотрудника
  async addEmployee(
    employeeAddress: string, 
    name: string, 
    homeAddress: string, 
    officeIndex: string
  ): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.addEmployee(employeeAddress, name, homeAddress, officeIndex).send({
        from: this.account,
        gas: 500000
      })
      return true
    } catch (error) {
      console.error('Error adding employee:', error)
      throw error
    }
  }

  // Удаление сотрудника
  async removeEmployee(employeeAddress: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.removeEmployee(employeeAddress).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error removing employee:', error)
      throw error
    }
  }

  // Изменение отделения сотрудника
  async changeEmployeeOffice(employeeAddress: string, newOfficeIndex: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.changeEmployeeOffice(employeeAddress, newOfficeIndex).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error changing employee office:', error)
      throw error
    }
  }

  // Создание отправления
  async createShipment(input: ShipmentInput): Promise<string> {
    if (!this.contract || !this.account) throw new Error('Not initialized')
    try {
      const result = await this.contract.methods.createShipment(input).send({
        from: this.account,
        gas: 1000000
      })
      return result.events?.ShipmentCreated?.returnValues?.trackNumber || ''
    } catch (error) {
      console.error('Error creating shipment:', error)
      throw error
    }
  }

  // Добавление точки транзита
  async addTransitPoint(trackNumber: string, weight: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.addTransitPoint(trackNumber, weight).send({
        from: this.account,
        gas: 500000
      })
      return true
    } catch (error) {
      console.error('Error adding transit point:', error)
      throw error
    }
  }

  // Доставка отправления
  async deliverShipment(trackNumber: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.deliverShipment(trackNumber).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error delivering shipment:', error)
      throw error
    }
  }

  // Получение отправления
  async receiveShipment(trackNumber: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.receiveShipment(trackNumber).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error receiving shipment:', error)
      throw error
    }
  }

  // Отказ от отправления
  async refuseShipment(trackNumber: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.refuseShipment(trackNumber).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error refusing shipment:', error)
      throw error
    }
  }

  // Создание перевода
  async createTransfer(receiver: string, amount: string, lifetimeDays: number): Promise<string> {
    if (!this.contract || !this.account) throw new Error('Not initialized')
    try {
      const result = await this.contract.methods.createTransfer(receiver, amount, lifetimeDays).send({
        from: this.account,
        gas: 500000
      })
      return result.events?.TransferCreated?.returnValues?.transferId || ''
    } catch (error) {
      console.error('Error creating transfer:', error)
      throw error
    }
  }

  // Принятие перевода
  async acceptTransfer(transferId: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.acceptTransfer(transferId).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error accepting transfer:', error)
      throw error
    }
  }

  // Отклонение перевода
  async rejectTransfer(transferId: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.rejectTransfer(transferId).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error rejecting transfer:', error)
      throw error
    }
  }

  // Отмена перевода
  async cancelTransfer(transferId: string): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.cancelTransfer(transferId).send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error cancelling transfer:', error)
      throw error
    }
  }

  // Пополнение баланса (тестовая функция)
  async deposit(): Promise<boolean> {
    if (!this.contract || !this.account) return false
    try {
      await this.contract.methods.deposit().send({
        from: this.account,
        gas: 300000
      })
      return true
    } catch (error) {
      console.error('Error depositing:', error)
      throw error
    }
  }

  // ============ УТИЛИТЫ ============

  // Конвертация из wei в токены
  fromWei(amount: string, decimals: number = 18): string {
    if (!this.web3) return '0'
    return this.web3.utils.fromWei(amount, 'ether')
  }

  // Конвертация из токенов в wei
  toWei(amount: string, decimals: number = 18): string {
    if (!this.web3) return '0'
    try {
      return this.web3.utils.toWei(amount, 'ether')
    } catch {
      return '0'
    }
  }

  // Форматирование баланса
  formatBalance(amount: string, decimals: number = 18): string {
    const value = this.fromWei(amount, decimals)
    return parseFloat(value).toFixed(4)
  }

  // Проверка валидности адреса
  isValidAddress(address: string): boolean {
    if (!this.web3) return false
    return this.web3.utils.isAddress(address)
  }

  // ============ СОБЫТИЯ ============

  // Подписка на события контракта
  subscribeToEvents(callback: (event: string, data: any) => void) {
    if (!this.contract) return

    // Отписываемся от предыдущих слушателей
    this.unsubscribeFromEvents()

    // Подписываемся на события
    const events = [
      'ShipmentCreated',
      'ShipmentDelivered',
      'ShipmentReceived',
      'ShipmentRefused',
      'TransferCreated',
      'TransferAccepted',
      'TransferRejected',
      'TransferCancelled',
      'NotificationAdded'
    ]

    events.forEach(eventName => {
      const subscription = (this.contract as any).events[eventName]()
        .on('data', (event: any) => {
          callback(eventName, event.returnValues)
        })
        .on('error', (error: any) => {
          console.error(`Error in ${eventName} event:`, error)
        })
      
      this.eventListeners.set(eventName, subscription)
    })
  }

  // Отписка от событий
  unsubscribeFromEvents() {
    this.eventListeners.forEach((subscription, eventName) => {
      try {
        subscription.unsubscribe()
      } catch (error) {
        console.error(`Error unsubscribing from ${eventName}:`, error)
      }
    })
    this.eventListeners.clear()
  }
}

// Расширение Window интерфейса для MetaMask
declare global {
  interface Window {
    ethereum?: any
  }
}

// Экспортируем синглтон
export const web3Service = new Web3Service()
