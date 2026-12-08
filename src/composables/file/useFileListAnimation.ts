import { type ComputedRef, type Ref } from 'vue'
import { isMobile } from '~/utils'

import useGlobalConfigStore from '~/stores/global-config'

interface FileListAnimationConfig {
  enable?: boolean
  mode?: string
  durationMs?: number
  maxAnimatedItems?: number
}

interface UseFileListAnimationOptions {
  fileListLengthRef?: Ref<number> | ComputedRef<number>
  loadingRef?: Ref<boolean> | ComputedRef<boolean>
  skeletonLoadingRef?: Ref<boolean> | ComputedRef<boolean>
}

const ENTRANCE_STAGGER_MAX_ITEMS = 200
const ENTRANCE_STAGGER_DURATION = 600

const parseAnimationDuration = (value: unknown, defaultValue: number): number => {
  const duration = Number(value)
  if (Number.isNaN(duration) || duration <= 0) {
    return defaultValue
  }
  return Math.min(Math.max(duration, 80), 300)
}

const parseMaxAnimatedItems = (value: unknown, defaultValue: number): number => {
  const maxAnimatedItems = Number(value)
  if (Number.isNaN(maxAnimatedItems) || maxAnimatedItems <= 0) {
    return defaultValue
  }
  return maxAnimatedItems
}

export default function useFileListAnimation({
  fileListLengthRef,
  loadingRef,
  skeletonLoadingRef,
}: UseFileListAnimationOptions) {
  const globalConfigStore = useGlobalConfigStore()

  const fileListAnimationConfig = computed<FileListAnimationConfig>(() => {
    return globalConfigStore.zfileConfig?.animation?.fileList || {}
  })

  const fileListAnimationDuration = computed(() => {
    return parseAnimationDuration(fileListAnimationConfig.value.durationMs, 140)
  })

  const fileListAnimationStyle = computed(() => {
    return {
      '--zfile-file-list-duration': `${fileListAnimationDuration.value}ms`,
    }
  })

  const fileListMaxAnimatedItems = computed(() => {
    return parseMaxAnimatedItems(fileListAnimationConfig.value.maxAnimatedItems, 20)
  })

  const enableListAnimation = computed(() => {
    return (
      loadingRef?.value !== true &&
      !isMobile.value &&
      (fileListLengthRef?.value || 0) <= fileListMaxAnimatedItems.value &&
      fileListAnimationConfig.value.enable !== false &&
      fileListAnimationConfig.value.mode !== 'none'
    )
  })

  const entranceActive = ref(false)
  let entranceTimer: ReturnType<typeof setTimeout> | null = null

  if (skeletonLoadingRef) {
    watch(skeletonLoadingRef, (visible, wasVisible) => {
      if (entranceTimer !== null) {
        clearTimeout(entranceTimer)
        entranceTimer = null
      }
      entranceActive.value = Boolean(wasVisible && !visible)
      if (entranceActive.value) {
        entranceTimer = setTimeout(() => {
          entranceActive.value = false
          entranceTimer = null
        }, ENTRANCE_STAGGER_DURATION)
      }
    })
    onBeforeUnmount(() => {
      if (entranceTimer !== null) {
        clearTimeout(entranceTimer)
      }
    })
  }

  const enableEntranceStagger = computed(() => {
    return (
      entranceActive.value &&
      !isMobile.value &&
      (fileListLengthRef?.value || 0) <= ENTRANCE_STAGGER_MAX_ITEMS &&
      fileListAnimationConfig.value.enable !== false &&
      fileListAnimationConfig.value.mode !== 'none'
    )
  })

  return {
    fileListAnimationStyle,
    enableListAnimation,
    enableEntranceStagger,
  }
}
