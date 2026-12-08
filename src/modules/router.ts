import type { App } from 'vue'
import fileRoutes from '~pages'
import { setupLayouts } from 'virtual:meta-layouts'
import { createRouter, createWebHistory } from 'vue-router'
import { removeBootShell } from '~/utils/boot-shell'
import { extensionRoutes, loadExtensions } from '~/extensions/load'
import { useToast } from '~/composables/useToast'

fileRoutes.push(
  {
    path: '/',
    meta: {
      layout: 'file',
      guestScene: 'fileHome',
    },
    component: () => import('~/pages/file.vue'),
  },
  {
    path: '/:storageKey/:fullpath(.*)*',
    meta: {
      layout: 'file',
      guestScene: 'fileHome',
    },
    props: true,
    component: () => import('~/pages/file.vue'),
  },
  ...extensionRoutes,
  {
    path: '/admin/user-edit/:userId',
    meta: {
      layout: 'admin',
      name: '编辑用户',
    },
    component: () => import('~/pages/admin/user-edit/index.vue'),
  },
  {
    path: '/admin/storage-edit/:storageId',
    meta: {
      layout: 'admin',
      name: '编辑存储源',
    },
    component: () => import('~/pages/admin/storage-edit/index.vue'),
  },
  {
    path: '/admin/storage-permission/:storageId',
    meta: {
      layout: 'admin',
      name: '存储源权限分配',
    },
    component: () => import('~/pages/admin/storage-permission/index.vue'),
  },
  {
    path: '/admin/:pathMatch(.*)*',
    meta: {
      layout: 'admin',
      name: '页面不存在',
    },
    component: () => import('~/components/error/AdminNotFound.vue'),
  },
  {
    path: '/401',
    meta: {
      layout: 'notFound',
    },
    props: {
      statusCode: '401',
    },
    component: () => import('~/components/error/ErrorPage.vue'),
  },
  {
    path: '/403',
    meta: {
      layout: 'notFound',
    },
    props: {
      statusCode: '403',
    },
    component: () => import('~/components/error/ErrorPage.vue'),
  },
  {
    path: '/404',
    meta: {
      layout: 'notFound',
    },
    props: {
      statusCode: '404',
    },
    component: () => import('~/components/error/ErrorPage.vue'),
  },
  {
    path: '/500',
    meta: {
      layout: 'notFound',
    },
    props: {
      statusCode: '500',
    },
    component: () => import('~/components/error/ErrorPage.vue'),
  }
)

let routes = [...setupLayouts(fileRoutes)]
routes.unshift({
  path: '/login/:entry',
  meta: {
    layout: 'default',
  },
  component: () => import('~/pages/login.vue'),
})
routes.unshift({
  path: '/register/:entry',
  meta: {
    layout: 'default',
  },
  component: () => import('~/pages/register.vue'),
})
routes.push({
  path: '/admin',
  redirect: '/admin/dashboard',
})
export const router = createRouter({
  routes: routes,
  history: createWebHistory(),
})

const isAdminPath = (path: string) => path === '/admin' || path.startsWith('/admin/')

router.beforeEach(async (to) => {
  const failed = await loadExtensions(isAdminPath(to.path))
  if (failed.length > 0) {
    useToast().error('部分功能加载失败，相关功能暂不可用，请刷新页面重试', { duration: 0 })
  }
})

// 兼容 /admin/system-monitor 外链与书签，重定向时保留 hash。
router.beforeEach((to) => {
  if (to.path === '/admin/system-monitor' || to.path.startsWith('/admin/system-monitor/')) {
    return { path: '/admin/dashboard', hash: to.hash }
  }

  if (to.path === '/admin/security-setting') {
    const legacyTab = Array.isArray(to.query.tab) ? to.query.tab[0] : to.query.tab
    if (legacyTab === 'guest' || legacyTab === 'access') {
      return {
        path: '/admin/access-setting',
        query: { ...to.query, tab: legacyTab === 'guest' ? 'guest' : 'protection' },
        hash: to.hash,
      }
    }
    if (legacyTab === 'login' || legacyTab === 'auth') {
      return {
        path: to.path,
        query: { ...to.query, tab: legacyTab === 'login' ? 'entry' : 'protection' },
        hash: to.hash,
      }
    }
  }
  return true
})

router.afterEach((to) => {
  if (!to.params.storageKey) {
    removeBootShell()
  }
})

export default (app: App) => app.use(router)
