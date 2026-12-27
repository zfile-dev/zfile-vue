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
  inPlace?: boolean
  fileListLengthRef: Ref<number> | ComputedRef<number>
  loadingRef: Ref<boolean> | ComputedRef<boolean>
  skeletonLoadingRef: Ref<boolean> | ComputedRef<boolean>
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
  inPlace = false,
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

  const animationsEnabled = computed(
    () =>
      (inPlace || !isMobile.value) &&
      fileListAnimationConfig.value.enable !== false &&
      fileListAnimationConfig.value.mode !== 'none'
  )

  const animationMode = ref<'light' | 'stagger' | null>(null)
  watch(
    [loadingRef, skeletonLoadingRef],
    ([loading, skeletonVisible], [, wasSkeletonVisible], onCleanup) => {
      if (loading || skeletonVisible) {
        animationMode.value = null
        return
      }

      if (!inPlace && wasSkeletonVisible && fileListLengthRef.value <= ENTRANCE_STAGGER_MAX_ITEMS) {
        animationMode.value = 'stagger'
        const timer = setTimeout(() => {
          animationMode.value = null
        }, ENTRANCE_STAGGER_DURATION)
        onCleanup(() => clearTimeout(timer))
      } else {
        animationMode.value = 'light'
      }
    },
    { immediate: true }
  )

  const enableListAnimation = computed(
    () =>
      animationMode.value === 'light' &&
      animationsEnabled.value &&
      fileListLengthRef.value <= fileListMaxAnimatedItems.value
  )

  const enableEntranceStagger = computed(
    () =>
      animationMode.value === 'stagger' &&
      animationsEnabled.value &&
      fileListLengthRef.value <= ENTRANCE_STAGGER_MAX_ITEMS
  )

  return {
    fileListAnimationStyle,
    enableListAnimation,
    enableEntranceStagger,
  }
}
