import { createRouter, createWebHistory } from 'vue-router'
import { useWeb3Store } from '@/stores/web3'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/Home.vue'),
    meta: { public: true }
  },
  {
    path: '/proposals',
    name: 'Proposals',
    component: () => import('@/views/Proposals.vue'),
    meta: { public: true }
  },
  {
    path: '/proposals/:id',
    name: 'ProposalDetail',
    component: () => import('@/views/ProposalDetail.vue'),
    meta: { public: true }
  },
  {
    path: '/voting/:id',
    name: 'Voting',
    component: () => import('@/views/Voting.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/views/Profile.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('@/views/Admin.vue'),
    meta: { requiresAuth: true, requiresOwner: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const web3Store = useWeb3Store()
  
  // Check if route requires authentication
  if (to.meta.requiresAuth && !web3Store.isConnected) {
    next('/')
    return
  }
  
  // Check if route requires owner
  if (to.meta.requiresOwner && !web3Store.isOwner) {
    next('/')
    return
  }
  
  next()
})

export { routes }
export default router
