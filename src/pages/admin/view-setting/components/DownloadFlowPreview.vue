<template>
  <div
    class="space-y-3"
    data-admin-search-anchor="下载确认"
    data-admin-search-field="常规下载确认"
    data-admin-search-keywords="单文件下载 批量下载 打包下载"
  >
    <div
      ref="browserFrame"
      class="relative mx-auto max-w-lg overflow-hidden rounded-zf-lg border border-border-dark bg-surface shadow-zf-frame"
    >
      <div class="flex items-end gap-2 bg-zp/15 px-2 pt-1.5" aria-hidden="true">
        <div
          class="inline-flex items-center gap-2 rounded-t-zf-md bg-surface px-3 py-1 text-xs text-primary"
        >
          <img :src="zfileLogo" alt="" class="h-3.5 w-3.5" />ZFile
          <i-heroicons-x-mark class="ml-3 h-3 w-3 text-secondary" />
        </div>
        <i-heroicons-plus class="mb-1.5 h-3.5 w-3.5 text-secondary" />
      </div>
      <div
        class="relative z-10 flex items-center gap-2 border-b border-border-light bg-surface px-2 py-1.5"
      >
        <i-heroicons-arrow-left class="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
        <i-heroicons-arrow-path class="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
        <div
          class="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-page px-2.5 py-1 text-xs text-secondary"
          aria-hidden="true"
        >
          <i-heroicons-lock-closed class="h-3 w-3" /><span class="truncate"
            >zfile.example / 项目资料</span
          >
        </div>
        <div class="relative">
          <button
            type="button"
            class="flex h-7 w-7 items-center justify-center rounded-full"
            :class="hasDownloads ? 'bg-zp/10 text-zp' : 'text-secondary'"
            aria-label="查看模拟浏览器下载记录"
            :disabled="!hasDownloads"
            :aria-expanded="flyoutOpen"
            @click="flyoutOpen = !flyoutOpen"
            @keydown.esc="flyoutOpen = false"
          >
            <i-heroicons-arrow-down-tray class="h-4 w-4" aria-hidden="true" />
          </button>
          <div
            v-if="flyoutOpen"
            class="zf-download-demo__flyout absolute right-0 top-full mt-1 w-44 rounded-zf-lg border border-border bg-overlay py-1 shadow-zf-popover"
            data-testid="admin-download-preview-flyout"
          >
            <ul>
              <li
                v-for="file in downloadedFiles"
                :key="file.name"
                class="flex items-center gap-2 px-3 py-2"
              >
                <FileTypeIcon :name="file.icon" class="h-5 w-5 shrink-0" aria-hidden="true" />
                <div class="min-w-0 flex-1">
                  <div class="truncate text-xs font-medium text-primary">{{ file.name }}</div>
                  <div class="text-xs text-secondary">
                    {{ file.size }} · {{ phase === 'done' ? '完成' : '下载中' }}
                  </div>
                  <div
                    v-if="phase === 'download'"
                    class="mt-1 h-1 overflow-hidden rounded-full bg-zf-tile"
                    aria-hidden="true"
                  >
                    <div
                      class="zf-download-demo__progress h-full origin-left bg-zp"
                      :style="{ animationDuration: downloadDuration + 'ms' }"
                    />
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div ref="fileArea" class="relative flex min-h-56 flex-col">
        <div
          class="flex items-center gap-1.5 border-b border-border-light px-4 py-2 text-xs text-secondary"
        >
          <i-heroicons-folder-open class="h-4 w-4" aria-hidden="true" />项目资料
        </div>
        <ul class="divide-y divide-border-light">
          <li
            v-for="(file, index) in files"
            :key="file.name"
            class="flex items-center gap-2 px-4 py-2.5 text-sm transition-colors motion-reduce:transition-none"
            :class="{ 'bg-zp/10': index < selectedCount }"
          >
            <span :ref="(el) => setFileTarget(index, el)" class="flex">
              <i-heroicons-check-circle-solid
                v-if="index < selectedCount"
                class="h-4 w-4 shrink-0 text-zp"
                aria-hidden="true"
              />
              <i-heroicons-minus-circle
                v-else
                class="h-4 w-4 shrink-0 text-placeholder"
                aria-hidden="true"
              />
            </span>
            <FileTypeIcon :name="file.icon" class="h-4 w-4" aria-hidden="true" />
            <span>{{ file.name }}</span>
          </li>
        </ul>
        <div
          v-if="phase === 'actions'"
          aria-hidden="true"
          :class="toolbar ? 'zf-download-demo__toolbar' : 'zf-download-demo__menu'"
          :style="toolbar ? undefined : { left: menuPosition.x + 'px', top: menuPosition.y + 'px' }"
        >
          <div class="border-b border-border-light px-2 py-1 text-xs text-secondary">
            已选 {{ selectedCount }} 项
          </div>
          <div :class="toolbar ? 'flex gap-1 p-1' : 'grid gap-0.5 p-1'">
            <span
              v-for="action in availableActions"
              :key="action.kind"
              :ref="
                (el) => {
                  if (action.kind === kind) setDownloadTarget(el)
                }
              "
              class="inline-flex items-center gap-1.5 rounded-zf-sm px-2 py-1 text-xs"
              :class="[
                { 'bg-zp/10 text-zp': hoveringAction && action.kind === kind },
                toolbar ? 'flex-col' : '',
              ]"
            >
              <component :is="action.icon" class="size-4" />{{ action.label }}
            </span>
          </div>
        </div>
        <p
          :class="
            phase === 'cancelled' || (kind === 'package' && phase === 'download')
              ? 'px-4 py-1 text-xs text-secondary'
              : 'sr-only'
          "
          role="status"
        >
          {{ statusText }}
        </p>
        <div
          v-if="phase === 'confirm'"
          class="absolute inset-0 flex items-center justify-center bg-page/75 px-3"
        >
          <div
            class="zf-download-demo__prompt w-full max-w-xs space-y-2 rounded-zf-md border border-zf-edge bg-overlay p-3 shadow-zf-frame"
          >
            <p class="text-sm font-semibold text-primary">{{ promptTitle }}</p>
            <label v-if="kind === 'package'" class="block text-xs text-secondary">
              压缩包名称
              <input
                v-model="archiveName"
                class="mt-1 block w-full rounded-zf-sm border border-border bg-surface px-2 py-1 text-regular"
                @focus="pauseDemo"
                @keydown.enter.prevent="startDownload"
              />
            </label>
            <p v-else class="text-xs text-regular">
              {{
                kind === 'normal'
                  ? '是否确认下载文件 季度报告.pdf？'
                  : '是否确认批量下载 2 个文件？'
              }}
            </p>
            <div class="flex justify-end gap-2" @focusin="pauseDemo">
              <el-button size="small" @click="cancel">取消</el-button>
              <el-button
                type="primary"
                size="small"
                :disabled="kind === 'package' && !archiveName.trim()"
                @click="startDownload"
              >
                <span ref="confirmTarget">{{ kind === 'package' ? '确定' : '下载' }}</span>
              </el-button>
            </div>
          </div>
        </div>
      </div>
      <div
        v-if="cursorVisible"
        class="zf-download-demo__cursor"
        :style="{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }"
        aria-hidden="true"
      >
        <span v-if="clicks" :key="clicks" class="zf-download-demo__ripple" />
        <i-heroicons-cursor-arrow-rays class="size-5 fill-current" />
      </div>
    </div>
    <fieldset>
      <legend class="mb-2 text-xs font-semibold text-regular">常规下载确认</legend>
      <div class="grid grid-cols-3 gap-1.5">
        <div
          v-for="option in options"
          :key="option.id"
          class="min-w-0 rounded-zf-md border bg-surface px-1 py-2 text-center"
          :class="kind === option.id ? 'border-zp/50' : 'border-zf-edge'"
        >
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-zp focus-visible:outline-zp"
            :aria-label="`演示${option.label}`"
            :aria-pressed="kind === option.id"
            @click="selectExample(option.id)"
          >
            <i-heroicons-play class="size-3.5" />{{ option.shortLabel }}
          </button>
          <div>
            <el-switch
              size="small"
              :model-value="config[option.key]"
              :aria-label="option.label + '前弹窗确认'"
              :data-testid="'admin-download-confirm-' + option.id"
              @change="emit('toggle', option, Boolean($event))"
            />
          </div>
        </div>
      </div>
      <p class="mt-2 text-xs text-secondary">
        批量或打包任务过大，或打包前无法确定总大小时，仍需确认。
      </p>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import DownloadIcon from '~icons/mdi/download-outline'
import ArchiveIcon from '~icons/mdi/archive-arrow-down-outline'
import type { ViewConfigVO } from '~/types/admin-setting'
import zfileLogo from '~/assets/icons/zfile-basic.svg'
import FileTypeIcon from '~/components/FileTypeIcon.vue'

type DownloadKind = 'normal' | 'batch' | 'package'
interface DownloadOption {
  id: DownloadKind
  key: 'enableNormalDownloadConfirm' | 'enableBatchDownloadConfirm' | 'enablePackageDownloadConfirm'
  label: string
  shortLabel: string
}
type Phase = 'press' | 'actions' | 'confirm' | 'download' | 'done' | 'cancelled'

const kind = defineModel<DownloadKind>({ required: true })
const props = defineProps<{
  options: readonly DownloadOption[]
  config: ViewConfigVO
  confirm: boolean
}>()

const emit = defineEmits<{ toggle: [option: DownloadOption, enabled: boolean] }>()
const browserFrame = useTemplateRef('browserFrame')
const fileTargets: HTMLElement[] = []
function setFileTarget(index: number, el: unknown) {
  if (el instanceof HTMLElement) fileTargets[index] = el
}
const fileArea = useTemplateRef('fileArea')
const downloadTarget = shallowRef<HTMLElement | null>(null)
const setDownloadTarget = (el: unknown) => {
  if (el instanceof HTMLElement) downloadTarget.value = el
}
const toolbar = computed(() => props.config.actionMode === 'toolbar')
const availableActions = computed(() => [
  kind.value === 'normal'
    ? { kind: 'normal', label: '下载', icon: DownloadIcon }
    : { kind: 'batch', label: '批量下载', icon: DownloadIcon },
  { kind: 'package', label: '打包下载', icon: ArchiveIcon },
])
const hoveringAction = ref(false)
const menuPosition = ref({ x: 0, y: 0 })
const confirmTarget = useTemplateRef('confirmTarget')
const selectedCount = ref(0)
const cursor = ref({ x: 70, y: 24 })
const cursorVisible = ref(false)
const clicks = ref(0)
const files = [
  { name: '季度报告.pdf', icon: 'file-type-pdf', size: '2.3 MB' },
  { name: '团队合影.jpg', icon: 'file-type-image', size: '5.1 MB' },
]
const phase = ref<Phase>('press')
const archiveName = ref('项目资料.zip')
const downloadedFiles = computed(() => {
  if (kind.value === 'package')
    return [{ name: archiveName.value, icon: 'file-type-archive', size: 'ZIP' }]
  return kind.value === 'batch' ? files : files.slice(0, 1)
})
const flyoutOpen = ref(false)
const hasDownloads = computed(
  () => phase.value === 'done' || (phase.value === 'download' && kind.value !== 'package')
)
const downloadDuration = 1200
const promptTitle = computed(
  () => ({ normal: '下载文件', batch: '批量下载', package: '打包下载' })[kind.value]
)
const statusText = computed(() => {
  if (phase.value === 'press') return `已选中 ${selectedCount.value} 个文件`
  if (phase.value === 'actions')
    return toolbar.value ? '从悬浮操作条选择下载操作' : '右键菜单已打开'
  if (phase.value === 'confirm') return '等待确认'
  if (phase.value === 'cancelled') return '已取消下载'
  if (phase.value === 'download')
    return kind.value === 'package' ? '正在打包 2 个文件…' : '正在下载…'
  return {
    normal: '已下载 季度报告.pdf',
    batch: '已下载 2 个文件',
    package: `已下载 ${archiveName.value}`,
  }[kind.value]
})

let timer: ReturnType<typeof setTimeout>
const stopTimer = () => clearTimeout(timer)
const pauseDemo = () => {
  stopTimer()
  cursorVisible.value = false
}
const cancel = () => {
  pauseDemo()
  phase.value = 'cancelled'
}
const startDownload = () => {
  if (kind.value === 'package' && !archiveName.value.trim()) return
  pauseDemo()
  phase.value = 'download'
  flyoutOpen.value = kind.value !== 'package'
  timer = setTimeout(() => {
    phase.value = 'done'
    if (kind.value === 'package') flyoutOpen.value = true
  }, downloadDuration)
}
function pointAt(target: HTMLElement | null | undefined, click: () => void) {
  const frame = browserFrame.value?.getBoundingClientRect()
  if (!frame || !target) return
  const rect = target.getBoundingClientRect()
  cursor.value = {
    x: rect.left + rect.width / 2 - frame.left,
    y: rect.top + rect.height / 2 - frame.top,
  }
  timer = setTimeout(() => {
    clicks.value++
    timer = setTimeout(click, 180)
  }, 500)
}
function showConfirmation() {
  if (!props.confirm) {
    startDownload()
    return
  }
  phase.value = 'confirm'
  timer = setTimeout(() => pointAt(confirmTarget.value, startDownload), 350)
}
function openActions() {
  const row = fileTargets[selectedCount.value - 1]?.closest('li')
  const area = fileArea.value
  if (!row || !area) return
  const showActions = () => {
    const rect = row.getBoundingClientRect()
    const bounds = area.getBoundingClientRect()
    menuPosition.value = {
      x: Math.max(4, Math.min(bounds.width - 148, rect.left + rect.width / 2 - bounds.left)),
      y: Math.max(4, Math.min(bounds.height - 100, rect.top + rect.height / 2 - bounds.top)),
    }
    phase.value = 'actions'
    timer = setTimeout(() => {
      hoveringAction.value = true
      pointAt(downloadTarget.value, showConfirmation)
    }, 550)
  }
  if (toolbar.value) showActions()
  else pointAt(row, showActions)
}
function selectFile(index: number) {
  pointAt(fileTargets[index], () => {
    selectedCount.value = index + 1
    timer = setTimeout(() => {
      if (index === 0 && kind.value !== 'normal') selectFile(1)
      else openActions()
    }, 180)
  })
}
const replay = () => {
  stopTimer()
  archiveName.value = '项目资料.zip'
  phase.value = 'press'
  flyoutOpen.value = false
  hoveringAction.value = false
  selectedCount.value = 0
  clicks.value = 0
  cursorVisible.value = true
  cursor.value = { x: (browserFrame.value?.clientWidth ?? 320) * 0.6, y: 60 }
  timer = setTimeout(() => selectFile(0), 260)
}
const selectExample = (value: DownloadKind) => {
  if (kind.value === value) replay()
  else kind.value = value
}
onMounted(replay)
watch([kind, () => props.confirm, toolbar], replay, { flush: 'post' })
onScopeDispose(stopTimer)
</script>

<style scoped>
.zf-download-demo__menu,
.zf-download-demo__toolbar {
  @apply absolute z-10 rounded-zf-md border border-zf-edge bg-overlay text-regular shadow-zf-popover;
  animation: zf-demo-appear 0.16s ease-out both;
}
.zf-download-demo__menu {
  width: 9rem;
}
.zf-download-demo__toolbar {
  @apply inset-x-0 bottom-2 mx-auto w-fit;
}

.zf-download-demo__cursor {
  @apply pointer-events-none absolute left-0 top-0 z-20 text-primary;
  transition: transform 460ms cubic-bezier(0.32, 0.04, 0.2, 1);
  filter: drop-shadow(0 1px 1px var(--el-bg-color));
}
.zf-download-demo__ripple {
  @apply absolute size-6 rounded-full border-2 border-zp;
  animation: zf-demo-click 0.4s ease-out both;
}
.zf-download-demo__flyout {
  transform-origin: top right;
  animation: zf-demo-downloads 180ms ease-out both;
}
@keyframes zf-demo-downloads {
  from {
    opacity: 0;
    transform: translateY(-0.25rem) scale(0.96);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.zf-download-demo__prompt {
  animation: zf-demo-appear 180ms ease-out both;
}
.zf-download-demo__progress {
  animation: zf-demo-transfer linear both;
}
@keyframes zf-demo-click {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) scale(0.2);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1.2);
  }
}
@keyframes zf-demo-appear {
  from {
    opacity: 0;
    transform: translateY(0.25rem);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes zf-demo-transfer {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-download-demo__cursor {
    transition: none;
  }
  .zf-download-demo__ripple {
    display: none;
  }

  .zf-download-demo__menu,
  .zf-download-demo__toolbar,
  .zf-download-demo__flyout,
  .zf-download-demo__prompt,
  .zf-download-demo__progress {
    animation: none;
  }
}
</style>
