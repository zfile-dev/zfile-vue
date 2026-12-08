import useGlobalConfigStore from '~/stores/global-config'
import { isBootShellVisible } from '~/utils/boot-shell'

export type FileRefreshPhase = 'idle' | 'pending' | 'progress' | 'dim' | 'pill'

interface FileLocation {
  storageKey: string
  path: string
}

interface FileLocationRow {
  type?: string
  path?: string
  name?: string
}

const loading = ref(false)
const firstLoading = ref(false)
const skeletonVisible = ref(false)
const skeletonVisibleAt = ref(0)
const refreshPhase = ref<FileRefreshPhase>('idle')
const loadingLocation = ref<FileLocation | null>(null)
const committedLocationKey = ref('')

const getSkeletonConfig = () => useGlobalConfigStore().zfileConfig?.skeleton || {}

const REFRESH_PHASE_DELAYS: [FileRefreshPhase, number][] = [
  ['progress', 150],
  ['dim', 300],
  ['pill', 800],
]

let skeletonDelayTimer: ReturnType<typeof setTimeout> | null = null
let skeletonHideTimer: ReturnType<typeof setTimeout> | null = null
let refreshPhaseTimers: ReturnType<typeof setTimeout>[] = []
let skeletonSessionId = 0

export const normalizeFilePath = (value?: string): string => {
  const trimmed = (value || '').replace(/\/+$/, '')
  if (!trimmed) {
    return '/'
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`
}

const buildLocationKey = (storageKey: string, path: string) =>
  `${storageKey}:${normalizeFilePath(path)}`

const resolveRowTargetPath = (row: FileLocationRow): string | null => {
  if (row.type === 'BACK') {
    return normalizeFilePath(row.path)
  }
  if (row.type === 'FOLDER' && row.name) {
    const parent = normalizeFilePath(row.path)
    return parent === '/' ? `/${row.name}` : `${parent}/${row.name}`
  }
  return null
}

const parseConfigDuration = (value: unknown, defaultValue: number): number => {
  const duration = Number(value)
  if (Number.isNaN(duration) || duration < 0) {
    return defaultValue
  }
  return Math.min(duration, 5000)
}

const clearSkeletonDelayTimer = () => {
  if (skeletonDelayTimer !== null) {
    clearTimeout(skeletonDelayTimer)
    skeletonDelayTimer = null
  }
}

const clearSkeletonHideTimer = () => {
  if (skeletonHideTimer !== null) {
    clearTimeout(skeletonHideTimer)
    skeletonHideTimer = null
  }
}

const clearRefreshPhaseTimers = () => {
  refreshPhaseTimers.forEach((timer) => clearTimeout(timer))
  refreshPhaseTimers = []
}

const startRefreshFeedback = (sessionId: number) => {
  refreshPhase.value = 'pending'
  REFRESH_PHASE_DELAYS.forEach(([phase, delay]) => {
    refreshPhaseTimers.push(
      setTimeout(() => {
        if (loading.value && sessionId === skeletonSessionId) {
          refreshPhase.value = phase
        }
      }, delay)
    )
  })
}

const shouldShowSkeletonForCurrentLoad = (): boolean => {
  const skeletonConfig = getSkeletonConfig()

  if (skeletonConfig.enable === false) {
    return false
  }

  if (!firstLoading.value) {
    return true
  }

  if (skeletonConfig.show !== 'always') {
    return false
  }
  return skeletonConfig.showAfterFirst !== false
}

const showSkeleton = (sessionId: number) => {
  if (!loading.value || sessionId !== skeletonSessionId) {
    return
  }
  skeletonVisible.value = true
  skeletonVisibleAt.value = Date.now()
}

watch(loading, (isLoading) => {
  skeletonSessionId += 1
  const currentSessionId = skeletonSessionId
  clearSkeletonDelayTimer()
  clearSkeletonHideTimer()
  clearRefreshPhaseTimers()

  if (isLoading) {
    if (!shouldShowSkeletonForCurrentLoad()) {
      skeletonVisible.value = false
      skeletonVisibleAt.value = 0
      if (firstLoading.value) {
        startRefreshFeedback(currentSessionId)
      }
      return
    }

    if (skeletonVisible.value) {
      return
    }

    const skeletonConfig = getSkeletonConfig()
    const delayMs =
      !firstLoading.value && isBootShellVisible()
        ? 0
        : parseConfigDuration(skeletonConfig.delayMs, 200)
    if (delayMs === 0) {
      showSkeleton(currentSessionId)
      return
    }
    skeletonDelayTimer = setTimeout(() => {
      showSkeleton(currentSessionId)
    }, delayMs)
    return
  }

  refreshPhase.value = 'idle'

  if (!skeletonVisible.value) {
    skeletonVisibleAt.value = 0
    return
  }

  const skeletonConfig = getSkeletonConfig()
  const minDurationMs = parseConfigDuration(skeletonConfig.minDurationMs, 400)
  const elapsed = Date.now() - skeletonVisibleAt.value
  const remainDuration = minDurationMs - elapsed
  if (remainDuration <= 0) {
    skeletonVisible.value = false
    skeletonVisibleAt.value = 0
    return
  }

  skeletonHideTimer = setTimeout(() => {
    if (currentSessionId !== skeletonSessionId) {
      return
    }
    skeletonVisible.value = false
    skeletonVisibleAt.value = 0
  }, remainDuration)
})

const skeletonLoading = computed(() => skeletonVisible.value)

const initialLoading = computed(() => loading.value && !firstLoading.value)

const basicLoading = computed(() => {
  const skeletonConfig = getSkeletonConfig()
  if (skeletonConfig.showBasicLoading !== true) {
    return false
  }
  return loading.value && !skeletonLoading.value
})

const refreshProgress = computed(() => ['progress', 'dim', 'pill'].includes(refreshPhase.value))
const refreshDim = computed(() => refreshPhase.value === 'dim' || refreshPhase.value === 'pill')
const refreshPill = computed(() => refreshPhase.value === 'pill')

const navigating = computed(() => {
  const target = loadingLocation.value
  if (!loading.value || !target) {
    return false
  }
  return buildLocationKey(target.storageKey, target.path) !== committedLocationKey.value
})

const markLoadingLocation = (storageKey: string, path: string) => {
  loadingLocation.value = { storageKey, path: normalizeFilePath(path) }
}

const markCommittedLocation = (storageKey: string, path: string) => {
  committedLocationKey.value = buildLocationKey(storageKey, path)
}

const isNavigationTarget = (row: FileLocationRow | null | undefined): boolean => {
  if (!row || refreshPhase.value === 'idle' || !navigating.value) {
    return false
  }
  return resolveRowTargetPath(row) === loadingLocation.value?.path
}

export default function useFileLoading() {
  return {
    loading,
    firstLoading,
    skeletonLoading,
    initialLoading,
    basicLoading,
    refreshPhase,
    refreshProgress,
    refreshDim,
    refreshPill,
    navigating,
    committedLocationKey,
    markLoadingLocation,
    markCommittedLocation,
    isNavigationTarget,
  }
}
