<template>
  <div :class="fullscreen ? 'h-full' : pageBodyClass" data-testid="file-preview-page">
    <section
      class="flex min-w-0 flex-col overflow-hidden bg-surface"
      :class="fullscreen ? 'h-full' : workspaceClass"
    >
      <header class="zf-preview-page__header" :class="{ 'is-fullscreen': fullscreen }">
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--md"
          :aria-label="backLabel"
          :title="backLabel"
          @click="emit('back')"
        >
          <i-lucide-arrow-left class="size-5" />
        </button>
        <template v-if="file">
          <SiteFileIcon
            v-if="!fullscreen"
            :file-name="file.name"
            :name="'file-type-' + getFileIconName(file)"
            class="hidden size-8 shrink-0 sm:block"
          />
          <div class="min-w-0 flex-1">
            <h1 class="text-sm font-semibold text-primary md:text-base">
              <el-popover
                ref="namePopover"
                trigger="click"
                placement="bottom-start"
                width="min(320px, 85vw)"
                @show="nameVisible = true"
                @hide="nameVisible = false"
              >
                <template #reference>
                  <button
                    type="button"
                    class="block max-w-full truncate text-left hover:text-zp"
                    :title="file.name"
                  >
                    {{ file.name }}
                  </button>
                </template>
                <span class="break-all">{{ file.name }}</span>
              </el-popover>
            </h1>
            <p
              v-if="!fullscreen && metadata"
              class="mt-0.5 truncate text-xs text-secondary"
              :title="metadata"
            >
              {{ metadata }}
            </p>
          </div>
          <div ref="tools" class="shrink-0 empty:hidden" />
          <div class="flex shrink-0 items-center sm:gap-1">
            <el-dropdown
              v-if="canDownload"
              ref="downloadMenu"
              trigger="click"
              placement="bottom-end"
              @visible-change="downloadVisible = $event"
            >
              <button
                type="button"
                class="zf-preview-page__download"
                title="下载文件"
                aria-label="下载文件"
              >
                <i-lucide-download class="size-4" />
                <span class="hidden sm:inline">下载</span>
                <i-lucide-chevron-down class="hidden size-3.5 sm:block" />
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="tool in downloadTools"
                    :key="tool.key"
                    @click="download(tool)"
                  >
                    {{ tool.key === 'download' ? '直接下载' : tool.name }}
                  </el-dropdown-item>
                  <el-dropdown-item
                    v-if="config.userPermission.copyDownloadLink"
                    divided
                    @click="copyDownload"
                  >
                    复制下载链接
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <PreviewLinkButton
              v-if="viewer"
              :name="file.name"
              class="zf-icon-btn zf-icon-btn--md"
            />
            <PreviewFullscreenButton
              v-if="fullscreen || (viewer && imageConfig?.enableFullscreen !== false)"
              class="zf-icon-btn zf-icon-btn--md"
            />
            <el-dropdown
              v-if="alternatives.length"
              ref="viewerMenu"
              trigger="click"
              placement="bottom-end"
              @visible-change="viewerVisible = $event"
            >
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--md"
                title="其他预览方式"
                aria-label="其他预览方式"
              >
                <i-lucide-ellipsis class="size-5" />
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="option in alternatives"
                    :key="option.key"
                    @click="changeViewer(option.key)"
                  >
                    {{ option.name }}
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </template>
        <span v-else class="text-sm font-medium text-primary">文件预览</span>
      </header>
      <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
        <slot />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import useFilePageLayout from '~/composables/file/useFilePageLayout'
import { previewActionsKey, previewFullscreenKey } from '~/composables/file/usePreviewPage'
import { hasBlockingModalLayer, useModalLayerRegistration } from '~/composables/useModalLayer'
import { isEditableTarget } from '~/utils/dom-target'
import { fileSizeFormat, getFileIconName, isMobile } from '~/utils'
import { previewLocation } from '~/utils/preview-page'
import useFileDownload from '~/composables/file/file-operator/useFileDownload'
import { copyDownloadLinks, toAbsoluteDownloadUrl } from '~/composables/file/useDownloadHelper'
import useShareActions from '~/composables/file/useShareActions'
import useStorageConfigStore from '~/stores/storage-config'
import useGlobalConfigStore from '~/stores/global-config'
import type { FileListItem } from '~/stores/file-data'
import { downloadTools, openExternalTool, type ExternalTool } from './video-player/external-tools'
import PreviewFullscreenButton from './PreviewFullscreenButton.vue'
import PreviewLinkButton from './PreviewLinkButton.vue'

const props = defineProps<{ file?: FileListItem; viewer?: string; fromSearch?: boolean }>()
const emit = defineEmits<{ back: [] }>()
const router = useRouter()
const route = useRoute()
const config = useStorageConfigStore()
const globalConfig = useGlobalConfigStore()
const { pageBodyClass, workspaceClass } = useFilePageLayout()
const downloadMenu = ref<{ handleOpen: () => void; handleClose: () => void }>()
const viewerMenu = ref<{ handleClose: () => void }>()
const namePopover = ref<{ hide: () => void }>()
const nameVisible = ref(false)
const viewerVisible = ref(false)
const downloadVisible = ref(false)
useModalLayerRegistration(nameVisible, {
  source: 'preview-name',
  onEscape: () => namePopover.value?.hide(),
})
useModalLayerRegistration(viewerVisible, {
  source: 'preview-viewers',
  onEscape: () => viewerMenu.value?.handleClose(),
})
useModalLayerRegistration(downloadVisible, {
  source: 'preview-download',
  onEscape: () => downloadMenu.value?.handleClose(),
})
const tools = ref<HTMLElement>()
provide(previewActionsKey, { tools, openDownload: () => downloadMenu.value?.handleOpen() })
const fullscreen = inject(previewFullscreenKey)!
watch(
  () => props.file,
  () => {
    nameVisible.value = viewerVisible.value = downloadVisible.value = false
    namePopover.value?.hide()
    viewerMenu.value?.handleClose()
    downloadMenu.value?.handleClose()
  }
)
const backLabel = computed(() => (props.fromSearch ? '返回搜索结果' : '返回目录'))
const metadata = computed(() => {
  const file = props.file
  return [
    typeof file?.size === 'number' ? fileSizeFormat(file.size, { zeroLabel: '0 B' }) : '',
    isMobile.value ? file?.time?.split(' ')[0] : file?.time,
  ]
    .filter(Boolean)
    .join(' · ')
})
const imageConfig = computed(() =>
  (props.viewer ?? props.file?.fileType) === 'image'
    ? globalConfig.zfileConfig.imagePreview
    : undefined
)
const canDownload = computed(
  () =>
    config.userPermission.download && props.file?.url && imageConfig.value?.enableDownload !== false
)
const alternatives = computed(
  () => props.file?.availablePreviewers?.filter((item) => item.key !== props.viewer) ?? []
)
function changeViewer(key: string) {
  const file = props.file
  if (file)
    void router.replace(
      previewLocation(route, file.name, undefined, file.fileType === key ? undefined : key)
    )
}

const { downloadSingleFile } = useFileDownload()
const { downloadFile, copyDownloadLink } = useShareActions()
function download(tool: ExternalTool) {
  const file = props.file
  if (!canDownload.value || !file?.url) return
  if (tool.key === 'download') {
    if (config.isSharePreview) downloadFile(file)
    else downloadSingleFile(file)
    return
  }
  openExternalTool(tool, toAbsoluteDownloadUrl(file.url, globalConfig.serverAddress), file.name)
}

function copyDownload() {
  const file = props.file
  if (!file || !canDownload.value || !config.userPermission.copyDownloadLink) return
  return config.isSharePreview ? copyDownloadLink(file) : copyDownloadLinks([file])
}

useEventListener(document, 'keydown', (event) => {
  if (
    event.key !== 'Escape' ||
    event.defaultPrevented ||
    event.repeat ||
    event.isComposing ||
    document.fullscreenElement ||
    hasBlockingModalLayer('file-interaction') ||
    document.querySelector('.el-popper[aria-hidden="false"], .art-fullscreen-web') ||
    (!fullscreen.value && isEditableTarget(event.target))
  )
    return
  event.preventDefault()
  if (fullscreen.value) fullscreen.value = false
  else emit('back')
})

onBeforeUnmount(() => {
  fullscreen.value = false
})
</script>

<style scoped lang="scss">
@use '../file-page-layout.scss';

.zf-preview-page__header {
  @apply flex min-h-16 shrink-0 items-center gap-1 border-b border-border-light px-2 py-2 sm:gap-3 sm:px-4 sm:py-3;
}
.zf-preview-page__header.is-fullscreen {
  @apply min-h-0 py-1;
}
.zf-preview-page__download {
  @apply inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-zf-md text-sm font-medium text-zp hover:bg-zp/10 sm:bg-zp sm:px-3 sm:text-on-zp sm:hover:bg-zp-dark;
}
</style>
