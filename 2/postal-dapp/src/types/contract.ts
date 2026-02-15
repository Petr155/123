// Перечисления контракта
export enum Role {
  None = 0,
  User = 1,
  Employee = 2,
  Admin = 3
}

export enum ShipmentType {
  Letter = 0,
  Parcel = 1,
  Package = 2
}

export enum ShipmentClass {
  First = 0,
  Second = 1,
  Third = 2
}

export enum ShipmentStatus {
  Pending = 0,
  Sent = 1,
  InTransit = 2,
  Delivered = 3,
  Received = 4,
  Refused = 5
}

export enum TransferStatus {
  Pending = 0,
  Accepted = 1,
  Rejected = 2,
  Cancelled = 3
}

// Структуры данных
export interface User {
  name: string
  homeAddress: string
  balance: string
  role: Role
  exists: boolean
}

export interface Employee {
  officeId: string
  exists: boolean
}

export interface Shipment {
  trackNumber: string
  sender: string
  receiver: string
  shipmentType: ShipmentType
  classType: ShipmentClass
  deliveryDays: string
  deliveryCost: string
  weight: string
  declaredValue: string
  totalCost: string
  destAddress: string
  sourceAddress: string
  status: ShipmentStatus
  createdAt: string
  completedAt: string
  exists: boolean
}

export interface TransitPoint {
  employee: string
  officeId: string
  weight: string
  timestamp: string
}

export interface MoneyTransfer {
  id: string
  sender: string
  receiver: string
  amount: string
  lifetimeDays: string
  expiryTime: string
  status: TransferStatus
  createdAt: string
  exists: boolean
}

export interface Notification {
  message: string
  timestamp: string
  read: boolean
}

// Входные данные для создания отправления
export interface ShipmentInput {
  sender: string
  receiver: string
  shipmentType: ShipmentType
  classType: ShipmentClass
  weight: string
  declaredValue: string
  destIndex: string
  destCity: string
  destStreet: string
  destHouse: string
  sourceCity: string
  sourceStreet: string
  sourceHouse: string
}

// Роль пользователя для UI
export const RoleNames: Record<Role, string> = {
  [Role.None]: 'Не зарегистрирован',
  [Role.User]: 'Пользователь',
  [Role.Employee]: 'Сотрудник ПО',
  [Role.Admin]: 'Администратор'
}

// Названия типов отправлений
export const ShipmentTypeNames: Record<ShipmentType, string> = {
  [ShipmentType.Letter]: 'Письмо',
  [ShipmentType.Parcel]: 'Бандероль',
  [ShipmentType.Package]: 'Посылка'
}

// Названия классов отправлений
export const ShipmentClassNames: Record<ShipmentClass, string> = {
  [ShipmentClass.First]: '1 класс',
  [ShipmentClass.Second]: '2 класс',
  [ShipmentClass.Third]: '3 класс'
}

// Названия статусов отправлений
export const ShipmentStatusNames: Record<ShipmentStatus, string> = {
  [ShipmentStatus.Pending]: 'Ожидание',
  [ShipmentStatus.Sent]: 'Отправлено',
  [ShipmentStatus.InTransit]: 'В пути',
  [ShipmentStatus.Delivered]: 'Доставлено',
  [ShipmentStatus.Received]: 'Получено',
  [ShipmentStatus.Refused]: 'Отказано'
}

// Цвета статусов для UI
export const ShipmentStatusColors: Record<ShipmentStatus, string> = {
  [ShipmentStatus.Pending]: 'info',
  [ShipmentStatus.Sent]: 'primary',
  [ShipmentStatus.InTransit]: 'warning',
  [ShipmentStatus.Delivered]: 'success',
  [ShipmentStatus.Received]: 'success',
  [ShipmentStatus.Refused]: 'danger'
}

// Названия статусов переводов
export const TransferStatusNames: Record<TransferStatus, string> = {
  [TransferStatus.Pending]: 'Ожидает',
  [TransferStatus.Accepted]: 'Принят',
  [TransferStatus.Rejected]: 'Отклонен',
  [TransferStatus.Cancelled]: 'Отменен'
}

// Цвета статусов переводов
export const TransferStatusColors: Record<TransferStatus, string> = {
  [TransferStatus.Pending]: 'warning',
  [TransferStatus.Accepted]: 'success',
  [TransferStatus.Rejected]: 'danger',
  [TransferStatus.Cancelled]: 'info'
}
