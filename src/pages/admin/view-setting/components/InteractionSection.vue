<template>
  <ViewSettingScenePanel
    id="view-setting-interaction"
    v-model="scene"
    title="打开与交互"
    :icon="CursorArrowRaysIcon"
    :hue="VIEW_SECTION_HUES['view-setting-interaction']"
    :changed-count="changes.sectionChanged('view-setting-interaction')"
    :options="sceneOptions"
    label="选择交互场景"
    test-id-prefix="admin-interaction-scene"
    :preview-title="device ? device.title + '交互预览' : '下载流程预览'"
  >
    <template #preview>
      <div class="mx-auto space-y-2" :class="device ? 'max-w-3xl' : 'max-w-lg'">
        <div
          v-if="device"
          class="zf-interaction-controls rounded-zf-md border border-zf-edge bg-surface"
          data-admin-search-anchor="电脑交互"
        >
          <AdminSettingRow
            title="文件打开方式"
            data-admin-search-keywords="电脑 手机 单击 双击 轻点"
            class="!px-3 !py-2"
            block
          >
            <ZFilterSegment
              v-model="config[device.fileKey]"
              :options="device.clickOptions"
              block
              :responsive="false"
              :aria-label="device.title + '文件打开方式'"
            />
          </AdminSettingRow>
          <AdminSettingRow
            title="文件夹打开方式"
            data-admin-search-keywords="电脑 手机 单击 双击 轻点"
            class="!px-3 !py-2"
            block
          >
            <ZFilterSegment
              v-model="config[device.folderKey]"
              :options="device.clickOptions"
              block
              :responsive="false"
              :aria-label="device.title + '文件夹打开方式'"
            />
          </AdminSettingRow>
          <AdminSettingRow
            title="操作菜单"
            data-admin-search-keywords="电脑 手机 右键 长按 操作条 混合模式"
            class="zf-interaction-controls__menu !px-3 !py-2"
            block
          >
            <ZFilterSegment
              v-model="config[device.menuKey]"
              :options="device.menuOptions"
              block
              :responsive="false"
              :aria-label="device.title + '操作菜单'"
            />
          </AdminSettingRow>
        </div>
        <template v-if="device">
          <OpenGesturePreview
            :key="device.value"
            :file-mode="config[device.fileKey]"
            :folder-mode="config[device.folderKey]"
            :mobile="device.value === 'mobile'"
          />
          <ActionMenuPreview :mode="config[device.menuKey]" :device="device.value" />
        </template>
        <DownloadFlowPreview
          v-else
          v-model="downloadKind"
          :options="downloads"
          :confirm="downloadConfirm"
          :config="config"
          @toggle="
            (item, enabled) => {
              config[item.key] = enabled
              downloadKind = item.id
            }
          "
        />
      </div>
    </template>
  </ViewSettingScenePanel>
</template>

<script setup lang="ts">
import ArrowDownTrayIcon from '~icons/heroicons/arrow-down-tray'
import CursorArrowRaysIcon from '~icons/heroicons/cursor-arrow-rays'
import CursorArrowRippleIcon from '~icons/heroicons/cursor-arrow-ripple'
import ComputerDesktopIcon from '~icons/heroicons/computer-desktop'
import DevicePhoneMobileIcon from '~icons/heroicons/device-phone-mobile'
import MouseRightClickIcon from '~icons/mdi/mouse-right-click-outline'
import GestureTapIcon from '~icons/mdi/gesture-tap'
import GestureDoubleTapIcon from '~icons/mdi/gesture-double-tap'
import GestureTapHoldIcon from '~icons/mdi/gesture-tap-hold'
import DockBottomIcon from '~icons/mdi/dock-bottom'
import LayersIcon from '~icons/mdi/layers-outline'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import type { ViewConfigVO } from '~/types/admin-setting'
import { VIEW_SECTION_HUES, useViewFieldChanges } from '../view-fields'
import ViewSettingScenePanel from './ViewSettingScenePanel.vue'
import DownloadFlowPreview from './DownloadFlowPreview.vue'
import ActionMenuPreview from './ActionMenuPreview.vue'
import OpenGesturePreview from './OpenGesturePreview.vue'

const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()

const pcClickOptions = [
  { label: '单击', value: 'click', icon: CursorArrowRaysIcon },
  { label: '双击', value: 'dbclick', icon: CursorArrowRippleIcon },
]

const mobileClickOptions = [
  { label: '轻点', value: 'click', icon: GestureTapIcon },
  { label: '轻点两次', value: 'dbclick', icon: GestureDoubleTapIcon },
]

const pcActionOptions = [
  { label: '右键', value: 'context', icon: MouseRightClickIcon },
  { label: '操作条', value: 'toolbar', icon: DockBottomIcon },
  { label: '混合模式', value: 'both', icon: LayersIcon },
]

const mobileActionOptions = [
  { label: '长按', value: 'context', icon: GestureTapHoldIcon },
  { label: '操作条', value: 'toolbar', icon: DockBottomIcon },
  { label: '混合模式', value: 'both', icon: LayersIcon },
]

const devices = {
  pc: {
    value: 'pc',
    title: '电脑',
    icon: ComputerDesktopIcon,
    fileKey: 'fileClickMode',
    folderKey: 'folderClickMode',
    menuKey: 'actionMode',
    clickOptions: pcClickOptions,
    menuOptions: pcActionOptions,
  },
  mobile: {
    value: 'mobile',
    title: '手机',
    icon: DevicePhoneMobileIcon,
    fileKey: 'mobileFileClickMode',
    folderKey: 'mobileFolderClickMode',
    menuKey: 'mobileActionMode',
    clickOptions: mobileClickOptions,
    menuOptions: mobileActionOptions,
  },
} as const
const downloads = [
  { key: 'enableNormalDownloadConfirm', id: 'normal', label: '单文件下载', shortLabel: '单文件' },
  { key: 'enableBatchDownloadConfirm', id: 'batch', label: '批量下载', shortLabel: '批量' },
  { key: 'enablePackageDownloadConfirm', id: 'package', label: '打包下载', shortLabel: '打包' },
] as const

const downloadKind = ref<(typeof downloads)[number]['id']>('normal')
const downloadConfirm = computed(() => {
  const selected = downloads.find((item) => item.id === downloadKind.value)!
  return config.value[selected.key]
})

const scene = ref<'pc' | 'mobile' | 'download'>('pc')
const device = computed(() => (scene.value === 'download' ? null : devices[scene.value]))
const confirmedCount = computed(() => downloads.filter((item) => config.value[item.key]).length)
const sceneOptions = computed(() => [
  ...Object.values(devices).map((item) => ({
    value: item.value,
    title: item.title + '交互',
    icon: item.icon,
    description:
      item.menuOptions.find((option) => option.value === config.value[item.menuKey])?.label ?? '',
  })),
  {
    value: 'download' as const,
    title: '下载确认',
    icon: ArrowDownTrayIcon,
    description: confirmedCount.value
      ? `${confirmedCount.value} 类下载开启常规确认`
      : '常规确认已关闭',
  },
])
</script>

<style scoped>
.zf-interaction-controls {
  @apply grid divide-border-light;
}
html.dark .zf-interaction-controls .zf-filter-segment {
  --zf-hover-bg: var(--el-fill-color-lighter);
  --zf-segment-thumb-bg: var(--el-fill-color-dark);
  --zf-segment-thumb-shadow: inset 0 0 0 1px var(--el-border-color-light);
}
/* 分栏时，选中背景从旧宽度过渡，避免它暂时撑大滚动区域并留下渐隐。 */
.zf-interaction-controls :deep(.el-segmented__group) {
  overflow: clip;
  overflow-clip-margin: 0.125rem;
}
@container scene-preview (width < 26rem) {
  .zf-interaction-controls {
    @apply divide-y;
  }
}
@container scene-preview (26rem <= width < 44rem) {
  .zf-interaction-controls {
    @apply grid-cols-2;
  }
  .zf-interaction-controls > :first-child {
    @apply border-r border-border-light;
  }
  .zf-interaction-controls > .zf-interaction-controls__menu {
    @apply col-span-2 border-t;
  }
}
@container scene-preview (min-width: 44rem) {
  .zf-interaction-controls {
    grid-template-columns: 1fr 1fr 1.45fr;
    @apply divide-x;
  }
}
@container (width < 16rem) {
  .zf-interaction-controls__menu .zf-filter-segment :deep(.el-segmented__item) {
    @apply px-2;
  }
}
</style>
