<template>
  <div class="toast-container">
    <!-- Здесь будут отображаться уведомления через ElMessage -->
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { ElMessage, ElNotification } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { web3Service } from '@/services/web3.service'

const userStore = useUserStore()
let eventInterval: ReturnType<typeof setInterval> | null = null

// Обработка событий контракта
function handleContractEvent(eventName: string, data: any) {
  const account = userStore.account.toLowerCase()
  
  switch (eventName) {
    case 'ShipmentCreated':
      if (data.sender?.toLowerCase() === account) {
        ElNotification({
          title: 'Отправление создано',
          message: `Трек-номер: ${data.trackNumber}`,
          type: 'success'
        })
      } else if (data.receiver?.toLowerCase() === account) {
        ElNotification({
          title: 'Входящее отправление',
          message: `Вам отправлено отправление ${data.trackNumber}`,
          type: 'info'
        })
      }
      break
      
    case 'ShipmentDelivered':
      ElNotification({
        title: 'Отправление доставлено',
        message: `Отправление ${data.trackNumber} готово к получению`,
        type: 'success'
      })
      break
      
    case 'ShipmentReceived':
      ElNotification({
        title: 'Отправление получено',
        message: `Отправление ${data.trackNumber} успешно получено`,
        type: 'success'
      })
      break
      
    case 'ShipmentRefused':
      if (data.sender?.toLowerCase() === account) {
        ElNotification({
          title: 'Отправление отказано',
          message: `Получатель отказался от отправления ${data.trackNumber}`,
          type: 'warning'
        })
      }
      break
      
    case 'TransferCreated':
      if (data.sender?.toLowerCase() === account) {
        ElNotification({
          title: 'Перевод создан',
          message: `ID: ${data.transferId}`,
          type: 'success'
        })
      } else if (data.receiver?.toLowerCase() === account) {
        ElNotification({
          title: 'Входящий перевод',
          message: `Вам отправлен перевод ${data.transferId}`,
          type: 'info'
        })
      }
      break
      
    case 'TransferAccepted':
      ElNotification({
        title: 'Перевод принят',
        message: `Перевод ${data.transferId} принят получателем`,
        type: 'success'
      })
      break
      
    case 'TransferRejected':
      ElNotification({
        title: 'Перевод отклонен',
        message: `Перевод ${data.transferId} отклонен`,
        type: 'warning'
      })
      break
      
    case 'TransferCancelled':
      ElNotification({
        title: 'Перевод отменен',
        message: `Перевод ${data.transferId} отменен отправителем`,
        type: 'info'
      })
      break
      
    case 'NotificationAdded':
      if (data.user?.toLowerCase() === account) {
        ElMessage.info(data.message)
        userStore.loadNotifications()
      }
      break
  }
}

// Polling для событий (для HTTP провайдера)
async function pollEvents() {
  // В реальном приложении здесь можно использовать getPastEvents
  // Для простоты просто обновляем уведомления
  if (userStore.isRegistered) {
    await userStore.loadNotifications()
  }
}

onMounted(() => {
  // Подписываемся на события контракта
  if (web3Service.isInitialized()) {
    web3Service.subscribeToEvents(handleContractEvent)
  }
  
  // Запускаем polling для обновления уведомлений
  eventInterval = setInterval(pollEvents, 15000)
})

onUnmounted(() => {
  // Отписываемся от событий
  web3Service.unsubscribeFromEvents()
  
  // Останавливаем polling
  if (eventInterval) {
    clearInterval(eventInterval)
  }
})
</script>

<style scoped>
.toast-container {
  position: fixed;
  top: 80px;
  right: 24px;
  z-index: 2000;
}
</style>
