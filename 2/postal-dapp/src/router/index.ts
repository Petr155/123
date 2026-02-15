import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { Role } from '@/types/contract'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/RegisterView.vue'),
      meta: { requiresAuth: false, requiresGuest: true }
    },
    {
      path: '/shipments',
      name: 'shipments',
      component: () => import('@/views/shipments/ShipmentsListView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/shipment/:trackNumber',
      name: 'shipment-detail',
      component: () => import('@/views/shipments/ShipmentDetailView.vue'),
      meta: { requiresAuth: true },
      props: true
    },
    {
      path: '/transfers',
      name: 'transfers',
      component: () => import('@/views/transfers/TransfersListView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/transfer/:id',
      name: 'transfer-detail',
      component: () => import('@/views/transfers/TransferDetailView.vue'),
      meta: { requiresAuth: true },
      props: true
    },
    {
      path: '/create-transfer',
      name: 'create-transfer',
      component: () => import('@/views/transfers/CreateTransferView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/admin/employees',
      name: 'admin-employees',
      component: () => import('@/views/admin/EmployeesView.vue'),
      meta: { requiresAuth: true, requiresRole: Role.Admin }
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('@/views/NotificationsView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/create-shipment',
      name: 'create-shipment',
      component: () => import('@/views/shipments/CreateShipmentView.vue'),
      meta: { requiresAuth: true, requiresRole: Role.Employee }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue')
    }
  ]
})

// Навигационный guard
router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()
  
  // Инициализируем пользователя если еще не сделано
  if (!userStore.isInitialized) {
    await userStore.init()
  }
  
  const isConnected = userStore.isConnected
  const isRegistered = userStore.isRegistered
  const userRole = userStore.userRole
  
  // Если требуется авторизация
  if (to.meta.requiresAuth) {
    if (!isConnected) {
      // Показываем страницу подключения
      next({ name: 'home', query: { redirect: to.fullPath } })
      return
    }
    
    if (!isRegistered && to.name !== 'register') {
      next({ name: 'register' })
      return
    }
    
    // Проверка роли
    if (to.meta.requiresRole !== undefined) {
      if (userRole !== to.meta.requiresRole) {
        next({ name: 'home' })
        return
      }
    }
  }
  
  // Если страница только для гостей (неавторизованных)
  if (to.meta.requiresGuest && isRegistered) {
    next({ name: 'home' })
    return
  }
  
  next()
})

export default router
