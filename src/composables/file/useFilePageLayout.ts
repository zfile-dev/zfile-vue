import type { Ref } from 'vue'
import useStorageConfigStore from '~/stores/storage-config'
import { isMobile } from '~/utils'

const FILE_GUTTER_PX: Record<string, { desktop: number; mobile: number }> = {
  full: { desktop: 24, mobile: 12 },
  center: { desktop: 20, mobile: 8 },
  card: { desktop: 20, mobile: 12 },
}

export function useActiveFileLayout() {
  const storageConfigStore = useStorageConfigStore()
  return computed(() => {
    const config = storageConfigStore.globalConfig
    return isMobile.value ? config.mobileLayout : config.layout
  })
}

export default function useFilePageLayout(naturalFlow?: Readonly<Ref<boolean>>) {
  const activeLayout = useActiveFileLayout()
  const fillHeight = computed(() => !naturalFlow?.value)

  const fileGutterPx = computed(() => {
    const gutter = FILE_GUTTER_PX[activeLayout.value] ?? FILE_GUTTER_PX.full
    return isMobile.value ? gutter.mobile : gutter.desktop
  })

  const fileGutterStyle = computed(() => ({
    '--zf-file-gutter': `${fileGutterPx.value}px`,
  }))

  const layoutLaneClass = computed(() => [
    'zf-file-index__lane--' + activeLayout.value,
    { 'zf-file-index__lane--mobile': isMobile.value },
  ])

  // flow-root 防止子元素的 margin 折叠，确保空白区域仍能响应右键。
  const pageBodyClass = computed(() => [
    'zf-file-index__body min-h-full flow-root',
    {
      'h-full': fillHeight.value,
      'zf-file-index__body--card': activeLayout.value === 'card',
    },
  ])

  const workspaceClass = computed(() => [
    'zf-file-index__workspace',
    layoutLaneClass.value,
    'zf-file-index__table--' + activeLayout.value,
    { 'h-full': fillHeight.value },
  ])

  const fileIndexBodyClass = computed(() =>
    fillHeight.value
      ? 'zf-file-index__content--fill-height'
      : 'zf-file-index__content--natural-flow'
  )

  return {
    activeLayout,
    fileGutterPx,
    fileGutterStyle,
    layoutLaneClass,
    pageBodyClass,
    workspaceClass,
    fileIndexBodyClass,
  }
}
