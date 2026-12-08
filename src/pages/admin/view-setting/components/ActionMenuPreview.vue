<template>
  <div
    class="grid gap-3"
    :class="
      device === 'mobile'
        ? 'mx-auto w-full max-w-sm grid-cols-2 justify-items-center'
        : { 'sm:grid-cols-2': mode === 'both' }
    "
    :data-testid="`admin-action-preview-${device}`"
  >
    <figure
      v-for="scene in scenes"
      :key="scene.key"
      class="min-w-0 space-y-2"
      :class="{ 'w-full max-w-36': device === 'mobile' }"
    >
      <figcaption class="flex flex-wrap items-center gap-1.5 text-xs text-secondary">
        <component :is="scene.icon" class="h-3.5 w-3.5 shrink-0" />
        {{ scene.caption }}
        <ZStatusBadge
          v-if="device === 'mobile'"
          class="ml-auto"
          size="sm"
          :type="scene.enabled ? 'primary' : 'neutral'"
        >
          {{ scene.enabled ? '已启用' : '未启用' }}
        </ZStatusBadge>
      </figcaption>
      <div
        class="flex transition-opacity motion-reduce:transition-none"
        :class="{ 'opacity-40 grayscale': !scene.enabled }"
        aria-hidden="true"
      >
        <div
          class="relative overflow-hidden rounded-zf-sm border border-border bg-surface"
          :class="device === 'mobile' ? 'zf-admin-action-preview__screen--mobile' : 'h-52 w-full'"
          :data-testid="`admin-action-preview-${device}-${scene.key}`"
        >
          <div class="flex h-6 items-center gap-1.5 border-b border-border-light px-2">
            <img :src="zfileLogo" alt="" class="h-3 w-3 object-contain" />
            <span class="h-1 w-8 rounded-full bg-border" />
          </div>
          <div
            v-for="(file, index) in files"
            :key="file.name"
            class="flex items-center gap-1.5 border-b border-border-light px-2 py-1.5 text-xs"
            :class="index === 0 ? 'bg-zp/10 text-zp' : 'text-secondary'"
          >
            <i-heroicons-check-circle-solid
              v-if="index === 0 && scene.key === 'toolbar'"
              class="h-3.5 w-3.5 shrink-0"
            />
            <FileTypeIcon v-else :name="file.icon" class="h-3.5 w-3.5 shrink-0" />
            <span class="truncate">{{ file.name }}</span>
          </div>

          <template v-if="scene.key === 'context'">
            <div v-if="device === 'mobile'" class="absolute inset-0 bg-page/60" />
            <div
              class="absolute overflow-hidden rounded-zf-md border border-border bg-overlay shadow-lg"
              :class="device === 'mobile' ? 'inset-x-2 top-9' : 'right-3 top-8 w-40'"
            >
              <div class="flex items-center gap-1.5 border-b border-border-light px-2 py-1.5">
                <FileTypeIcon :name="files[0].icon" class="h-4 w-4 shrink-0" />
                <div class="min-w-0 flex-1 leading-tight">
                  <div class="truncate text-3xs font-semibold text-primary">
                    {{ files[0].name }}
                  </div>
                  <div class="truncate text-3xs text-placeholder">文件 · {{ files[0].size }}</div>
                </div>
                <i-heroicons-x-mark class="h-3 w-3 shrink-0 text-placeholder" />
              </div>
              <div class="p-1">
                <template v-for="(group, groupIndex) in menuGroups" :key="groupIndex">
                  <div v-if="groupIndex > 0" class="mx-1 my-0.5 h-px bg-border-light" />
                  <div
                    v-for="action in group"
                    :key="action.label"
                    class="flex items-center gap-1.5 rounded-zf-sm px-1.5 py-1 text-3xs"
                    :class="action.danger ? 'text-danger' : 'text-regular'"
                  >
                    <component :is="action.icon" class="h-3 w-3 shrink-0" />
                    <span class="min-w-0 flex-1 truncate">{{ action.label }}</span>
                    <span v-if="action.shortcut && device === 'pc'" class="text-placeholder">
                      {{ action.shortcut }}
                    </span>
                  </div>
                </template>
              </div>
            </div>
          </template>

          <div
            v-else
            class="absolute bottom-2 rounded-zf-lg border border-border-light bg-overlay px-2 py-1.5 shadow-lg"
            :class="device === 'mobile' ? 'inset-x-2' : 'left-1/2 w-44 -translate-x-1/2'"
          >
            <div class="flex items-center justify-between text-3xs">
              <span class="text-secondary">
                已选 <span class="font-bold text-primary">1</span> 项
              </span>
              <span class="font-semibold text-zp">清除</span>
            </div>
            <div
              class="mt-1.5 flex items-start gap-1"
              :class="device === 'mobile' ? 'justify-between' : 'justify-start'"
            >
              <div
                v-for="action in barActions"
                :key="action.label"
                class="flex min-w-0 flex-col items-center gap-1"
                :class="device === 'pc' ? 'w-9' : ''"
              >
                <span
                  class="flex h-6 w-6 items-center justify-center rounded-zf-md bg-zf-tile text-primary"
                >
                  <component :is="action.icon" class="h-3.5 w-3.5" />
                </span>
                <span class="whitespace-nowrap text-3xs leading-none text-secondary">
                  {{ action.label }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  </div>
</template>

<script setup lang="ts">
import { computed, type Component } from 'vue'
import zfileLogo from '~/assets/icons/zfile-basic.svg'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import DownloadIcon from '~icons/mdi/download-outline'
import LinkPlusIcon from '~icons/mdi/link-plus'
import ShareIcon from '~icons/mdi/share-variant'
import RenameIcon from '~icons/mdi/rename-outline'
import TrashIcon from '~icons/solar/trash-bin-minimalistic-bold'
import MoreIcon from '~icons/mdi/dots-horizontal'
import MouseRightClickIcon from '~icons/mdi/mouse-right-click-outline'
import GestureTapHoldIcon from '~icons/mdi/gesture-tap-hold'
import DockBottomIcon from '~icons/mdi/dock-bottom'

const props = defineProps<{
  mode: string
  device: 'pc' | 'mobile'
}>()

const files = [
  { name: '季度报告.pdf', icon: 'file-type-pdf', size: '2.3 MB' },
  { name: '团队合影.jpg', icon: 'file-type-image', size: '5.1 MB' },
  { name: '会议纪要.txt', icon: 'file-type-file', size: '12 KB' },
]

interface PreviewMenuAction {
  label: string
  icon: Component
  shortcut?: string
  danger?: boolean
}

const menuGroups: PreviewMenuAction[][] = [
  [
    { label: '下载', icon: DownloadIcon },
    { label: '复制下载链接', icon: LinkPlusIcon },
  ],
  [{ label: '创建分享', icon: ShareIcon }],
  [
    { label: '重命名', icon: RenameIcon, shortcut: 'F2' },
    { label: '删除', icon: TrashIcon, shortcut: 'Del', danger: true },
  ],
]

const barActions = [
  { label: '下载', icon: DownloadIcon },
  { label: '分享', icon: ShareIcon },
  { label: '重命名', icon: RenameIcon },
  { label: '更多', icon: MoreIcon },
]

const scenes = computed(() =>
  [
    {
      key: 'context',
      caption: props.device === 'mobile' ? '长按菜单' : '右键文件时',
      icon: props.device === 'mobile' ? GestureTapHoldIcon : MouseRightClickIcon,
    },
    {
      key: 'toolbar',
      caption: props.device === 'mobile' ? '操作条' : '选中文件时',
      icon: DockBottomIcon,
    },
  ]
    .map((scene) => ({
      ...scene,
      enabled: !props.mode || props.mode === 'both' || props.mode === scene.key,
    }))
    .filter((scene) => props.device === 'mobile' || scene.enabled)
)
</script>

<style scoped>
.zf-admin-action-preview__screen--mobile {
  @apply h-56 w-36 max-w-full shrink-0;
}
</style>
