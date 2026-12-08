interface AdminLayoutRoute {
  path: string
  meta?: {
    name?: string
  }
}

export default function useAdminLayout(_router: unknown, route: AdminLayoutRoute) {
  const rebuildTitle = () => {
    if (route.path.indexOf('/admin') === -1) {
      return
    }
    document.title = `${route.meta?.name || 'ZFile'} | 后台管理`
  }

  return {
    rebuildTitle,
  }
}
