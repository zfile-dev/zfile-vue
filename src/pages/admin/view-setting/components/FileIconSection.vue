<template>
  <div ref="section" class="zf-icon-section" :class="{ 'zf-icon-section--wide': wide }">
    <AdminSettingGroup id="view-setting-icons">
      <AdminSettingRow
        v-show="wide || !editing || !fitted"
        title="文件图标"
        control-width="auto"
        data-admin-search-keywords="白天 夜间 文件夹 图标包 后缀规则"
        v-bind="rowBinding"
      >
        <template #description>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
            <span title="同一图标在日夜模式和多个后缀间共用时只计一次"
              >图标总计
              <strong class="font-medium text-primary">{{ sizeOf(allRows) }}</strong></span
            >
            <span
              >自定义资源 <strong class="font-medium text-primary">{{ customSize }}</strong> / 10
              MiB</span
            >
            <el-button v-if="sizeError" link type="primary" @click="retry++">重试</el-button>
          </div>
        </template>
        <div
          :class="wide ? '' : 'zf-icon-mobile-tools'"
          class="zf-btn-row flex flex-wrap items-center gap-2"
        >
          <el-dropdown trigger="click">
            <el-button :loading="busy"
              ><i-heroicons-archive-box
                v-if="wide"
                class="mr-1 size-4" />图标包<i-heroicons-chevron-down class="ml-1 size-3"
            /></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="guide = true">图标包格式</el-dropdown-item>
                <el-dropdown-item @click="importVisible = true">导入图标包</el-dropdown-item>
                <el-dropdown-item :disabled="!count || busy" @click="download"
                  >导出图标包</el-dropdown-item
                >
                <el-dropdown-item divided :disabled="!count || busy" @click="reset"
                  >恢复全部默认</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button :icon="wide ? EyeIcon : undefined" @click="previewVisible = true"
            >文件列表预览</el-button
          >
          <el-button
            type="primary"
            :icon="wide ? PlusIcon : undefined"
            :disabled="busy"
            @click="adding = true"
            >添加后缀规则</el-button
          >
        </div>
      </AdminSettingRow>
      <div
        class="zf-icon-workspace border-t border-border-light"
        :class="{ 'zf-icon-workspace--wide': wide }"
      >
        <FileIconTree
          v-show="wide || !editing || !fitted"
          ref="tree"
          :wide="wide"
          :count="count"
          :size-of="sizeOf"
          :groups="groups"
          :current="current"
          @edit="edit"
        />
        <div
          v-if="wide || editing"
          class="zf-icon-detail min-w-0"
          :class="{ 'border-l border-border-light': wide }"
        >
          <FileIconEditor
            ref="editor"
            :key="editorKey"
            v-model="editing"
            :inline="fitted"
            v-bind="editorProps"
            :row="current"
            @apply="(keys, rule) => apply(current, keys, rule)"
          >
            <template v-if="fitted && !wide" #heading>
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--sm"
                aria-label="返回图标列表"
                @click="editing = false"
              >
                <i-heroicons-arrow-left class="size-5" />
              </button>
              <h3 class="min-w-0 truncate text-base font-semibold text-primary">
                {{ current.title }}
              </h3>
            </template>
            <template #source-help>
              <el-popover v-if="formats" trigger="click" placement="bottom-start" :width="288">
                <template #reference>
                  <button
                    type="button"
                    class="zf-icon-btn size-5"
                    :title="'查看' + formats.label"
                    :aria-label="'查看' + formats.label + '，共 ' + formats.values.length + ' 种'"
                  >
                    <i-heroicons-information-circle class="size-4" aria-hidden="true" />
                  </button>
                </template>
                <div class="space-y-2 text-sm">
                  <div class="font-medium text-primary">
                    {{ current.title }} · {{ formats.label }}
                  </div>
                  <p class="max-h-44 overflow-y-auto break-words text-xs leading-5 text-regular">
                    {{ formats.values.join('、') || '未配置' }}
                  </p>
                  <p v-if="formats.previewer" class="text-xs leading-5 text-secondary">
                    {{
                      formats.previewer.editable
                        ? '预览格式在「文件预览」中配置。专属图标和后缀规则优先于分类图标。'
                        : '该预览器的格式固定，无法修改。'
                    }}
                  </p>
                  <el-button
                    v-if="fitted && formats.previewer?.editable"
                    type="primary"
                    link
                    @click="emit('configure-preview', formats.previewer.key)"
                    >在文件预览中配置<i-heroicons-arrow-right class="ml-1 size-3.5"
                  /></el-button>
                </div>
              </el-popover>
            </template>
            <template #actions>
              <div
                v-if="canRestore || canFollow"
                class="zf-icon-actions ml-auto flex shrink-0 items-center gap-1"
                :class="{ 'mb-1': wide || !fitted }"
              >
                <button
                  v-if="canRestore"
                  type="button"
                  class="zf-icon-btn zf-icon-btn--sm"
                  title="恢复默认"
                  aria-label="恢复默认"
                  @click="remove(current)"
                >
                  <i-heroicons-arrow-path class="size-4" aria-hidden="true" />
                  <span>恢复默认</span>
                </button>
                <button
                  v-if="canFollow"
                  type="button"
                  class="zf-icon-btn zf-icon-btn--sm"
                  title="全部跟随上级"
                  aria-label="全部跟随上级"
                  @click="followGroup(current, children)"
                >
                  <i-lucide-corner-left-up class="size-4" aria-hidden="true" />
                  <span>全部跟随上级</span>
                </button>
              </div>
            </template>
            <template #suffix-action>
              <button
                v-if="hasOverride"
                type="button"
                class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger text-danger max-sm:size-8"
                :title="'移除 ' + current.title + ' 规则'"
                :aria-label="'移除 ' + current.title + ' 规则'"
                @click="remove(current)"
              >
                <i-heroicons-trash class="size-4" aria-hidden="true" />
              </button>
            </template>
          </FileIconEditor>
        </div>
      </div>
    </AdminSettingGroup>
    <FileIconPreview
      v-model="previewVisible"
      :rows="allRows"
      :table-size="config.tableSize"
      @edit="fromPreview"
    />
    <FileIconEditor
      v-model="adding"
      v-bind="editorProps"
      @apply="(keys, rule) => apply(undefined, keys, rule)"
    />
    <FileIconPackGuide v-model="guide" />
    <ZDialog v-model="importVisible" title="导入图标包" size="sm" append-to-body>
      <div class="space-y-4">
        <p class="text-sm text-regular">
          选择包含 manifest.json 和 SVG 图标的 ZIP 文件，解压后图片总计不超过 10 MiB。
        </p>
        <ZFilterSegment
          v-model="merge"
          :disabled="busy"
          aria-label="导入方式"
          :options="[
            { value: 'merge', label: '合并导入' },
            { value: 'replace', label: '覆盖导入' },
          ]"
        />
        <p class="text-xs text-secondary">
          {{
            merge === 'merge' ? '只替换图标包中指定的规则。' : '清空当前自定义规则，再导入图标包。'
          }}保存显示设置后生效。
        </p>
        <input ref="packInput" hidden type="file" accept=".zip" @change="selectPack" />
      </div>
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" :loading="busy" @click="packInput?.click()">选择图标包</el-button>
      </template>
    </ZDialog>
  </div>
</template>

<script setup lang="ts">
import { iconRowId, useIconDrafts } from '../file-icon-drafts'
import { useElementSize, useMediaQuery } from '@vueuse/core'
import FileIconTree from './FileIconTree.vue'
import EyeIcon from '~icons/heroicons/eye'
import PlusIcon from '~icons/heroicons/plus'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import FileIconEditor from './FileIconEditor.vue'
import FileIconPackGuide from './FileIconPackGuide.vue'
import FileIconPreview from './FileIconPreview.vue'
import {
  catalog,
  resources,
  totalBytes,
  basic,
  iconGroups,
  followAll,
  type IconRow,
} from '../file-icon-catalog'
import MessageBox from '~/components/messageBox/messageBox'
import { useToast } from '~/composables/useToast'
import useGlobalConfigStore from '~/stores/global-config'
import type usePreviewerConfig from '~/composables/admin/usePreviewerConfig'
import type { ViewConfigVO } from '~/types/admin-setting'
import type { FileIconConfig, FileIconRule } from '~/types/file-icon'
import { emptyFileIcons, parseFileIcons } from '~/utils/file-icons'
import { downloadBlob } from '~/utils/download'
import { useViewFieldChanges } from '../view-fields'
import { readIcon, fetchAsset, fetchSizes, formatSize } from '../file-icon-assets'
import { importPack, exportPack } from '../file-icon-pack'

const props = defineProps<{ previewer: ReturnType<typeof usePreviewerConfig> }>()
const emit = defineEmits<{ 'configure-preview': [key: string] }>()
const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()
const toast = useToast()
const global = useGlobalConfigStore()
const drafts = useIconDrafts()
const rules = computed(() => parseFileIcons(config.value.fileIconConfig))
const count = computed(
  () => Object.keys(rules.value.icons).length + Object.keys(rules.value.extensions).length
)
const previewVisible = ref(false)
const guide = ref(false)
const fileTypes = computed(() => {
  const types: Record<string, string[]> = { ...constant.fileTypeMap }
  for (const { key, editable } of props.previewer.previewerOrder.value) {
    if (!editable) continue
    const suffixes = props.previewer.getSuffixes(key)
    // 空列表会关闭预览器，文件列表仍按内置格式分配图标。
    if (suffixes.length) types[key] = suffixes.map((suffix) => suffix.toLowerCase())
  }
  return types
})
const allRows = computed(() => catalog(rules.value, fileTypes.value))
const assets = computed(() => resources(allRows.value).filter((k) => !k.startsWith('builtin:')))
const remoteSizes = ref<Record<string, number>>({})
const sizes = computed(() =>
  Object.fromEntries(assets.value.map((id) => [id, drafts.get(id)?.bytes ?? remoteSizes.value[id]]))
)
const sizeError = ref(false)
const retry = ref(0)
watch(
  [assets, retry],
  async ([hashes], _, cleanup) => {
    const missing = hashes.filter((id) => !drafts.get(id) && sizes.value[id] === undefined)
    sizeError.value = false
    if (!missing.length) return
    let valid = true
    cleanup(() => {
      valid = false
    })
    try {
      const data = await fetchSizes(missing)
      if (!valid) return
      Object.assign(remoteSizes.value, data)
      sizeError.value = missing.some((id) => sizes.value[id] === undefined)
    } catch {
      if (valid) sizeError.value = true
    }
  },
  { immediate: true }
)
function formatTotal(ids: string[]) {
  const total = totalBytes(ids, sizes.value)
  return total === null ? (sizeError.value ? '未知' : '计算中…') : formatSize(total)
}
const customSize = computed(() => formatTotal(assets.value))
const sizeOf = (items: IconRow[]) => formatTotal(resources(items))

const { width, height } = useElementSize(useTemplateRef('section'))
const fitted = useMediaQuery('(min-height:610px)')
const desktop = useMediaQuery('(min-width:768px) and (min-height:610px)')
const wide = computed(() => desktop.value && width.value >= 700 && height.value >= 440)
const groups = computed(() =>
  iconGroups(allRows.value).sort((a, b) => {
    const priority = (key: string) => (basic.includes(key) ? 0 : key === 'office' ? 1 : 2)
    return priority(a.parent.key) - priority(b.parent.key)
  })
)
const independent = (row: IconRow) => !row.implicit && !row.rule?.inherit
async function followGroup(parent: IconRow, children: IconRow[]) {
  const changes = children.filter(
    (child) => independent(child) || drafts.invalid.has(iconRowId(child))
  )
  const names =
    changes
      .slice(0, 6)
      .map((child) => child.title)
      .join('、') + (changes.length > 6 ? '等' : '')
  try {
    await MessageBox.confirm(
      '将 ' +
        names +
        ' 共 ' +
        changes.length +
        ' 个子项改为跟随「' +
        parent.title +
        '」，替换原有独立设置。保存显示设置后生效。',
      '全部跟随上级',
      { confirmButtonText: '全部跟随', cancelButtonText: '取消', type: 'warning' }
    )
  } catch {
    return
  }
  const next = parseFileIcons(config.value.fileIconConfig)
  followAll(next, changes)
  if (update(next)) {
    for (const child of changes) drafts.invalid.delete(iconRowId(child))
    editing.value = false
  }
}

const selectedId = ref('icons:doc')
const current = computed(
  () => allRows.value.find((row) => iconRowId(row) === selectedId.value) ?? allRows.value[0]
)
const hasOverride = computed(
  () => !!current.value.rule || drafts.invalid.has(iconRowId(current.value))
)
const canRestore = computed(() => current.value.group === 'icons' && hasOverride.value)
const formats = computed(() => {
  const row = current.value
  if (row.group !== 'icons' || basic.includes(row.key)) return undefined
  const previewer = props.previewer.previewerOrder.value.find(
    (item) => item.key === (row.parent || row.key)
  )
  if (!row.parent && previewer) {
    return { label: '预览格式', values: props.previewer.getSuffixes(row.key), previewer }
  }
  if (row.matched?.length) return { label: '匹配后缀', values: row.matched, previewer }
  return undefined
})
const children = computed(
  () => groups.value.find((group) => group.parent === current.value)?.children ?? []
)
const canFollow = computed(() =>
  children.value.some((child) => independent(child) || drafts.invalid.has(iconRowId(child)))
)
const editorProps = computed(() => ({
  types: fileTypes.value,
  parents: groups.value.map((g) => g.parent),
  existing: Object.keys(rules.value.extensions),
  sizes: sizes.value,
}))
const tree = useTemplateRef('tree')
const editor = useTemplateRef<InstanceType<typeof FileIconEditor>>('editor')
const editorKey = computed(() => iconRowId(current.value) + ':' + drafts.revision.value)
const editing = ref(false)
const adding = ref(false)
const rowBinding = computed(() => {
  const binding = changes.rowBinding('fileIcons')
  return {
    ...binding,
    modified: binding.modified || !!drafts.invalid.size,
    onRevert: () => {
      drafts.reset()
      binding.onRevert()
    },
  }
})
watch(wide, () => {
  editing.value = false
})
function locateError() {
  const id = drafts.invalid.keys().next().value
  const row = allRows.value.find((item) => iconRowId(item) === id)
  if (row) {
    fromPreview(row)
    nextTick(() => editor.value?.revealError())
  }
}
onMounted(() => {
  if (drafts.invalid.size) nextTick(locateError)
})
defineExpose({ locateError })
const importVisible = ref(false)
const busy = ref(false)
const merge = ref('merge')
const packInput = useTemplateRef('packInput')
let sequence = 0
watch([editing, importVisible], () => {
  sequence++
  busy.value = false
})
onBeforeUnmount(() => {
  sequence++
})

function edit(row: IconRow) {
  selectedId.value = iconRowId(row)
  editing.value = !wide.value
}
function fromPreview(row: IconRow) {
  edit(row)
  tree.value?.reveal(row.parent)
}
function update(next: FileIconConfig) {
  const json = JSON.stringify(next)
  if (Object.keys(next.extensions).length > 256 || json.length > 60 * 1024) {
    toast.error('最多设置 256 个后缀，配置总大小不能超过 60 KB')
    return false
  }
  drafts.prune(next)
  config.value.fileIconConfig = json
  return true
}
function apply(row: IconRow | undefined, suffixKeys: string[], rule?: FileIconRule) {
  const next = parseFileIcons(config.value.fileIconConfig)
  if (row) {
    if (rule) next[row.group][row.key] = rule
    else delete next[row.group][row.key]
  } else if (rule) for (const key of suffixKeys) next.extensions[key] = rule
  if (!update(next)) return
  if (!row) {
    adding.value = false
    selectedId.value = 'extensions:' + suffixKeys[0]
    tree.value?.reveal(current.value.parent)
  } else if (!fitted.value) editing.value = false
  else if (row.parent !== current.value.parent) tree.value?.reveal(current.value.parent)
}
function remove(row: IconRow) {
  const next = parseFileIcons(config.value.fileIconConfig)
  delete next[row.group][row.key]
  if (update(next)) {
    drafts.invalid.delete(iconRowId(row))
    drafts.revision.value++
    editing.value = false
    if (row.group === 'extensions') selectedId.value = 'icons:' + row.parent
  }
}
async function reset() {
  try {
    await MessageBox.confirm(
      '将移除所有自定义图标和后缀规则。保存显示设置后生效。',
      '恢复全部默认图标',
      { confirmButtonText: '恢复默认', type: 'warning' }
    )
    if (update(emptyFileIcons())) drafts.reset()
  } catch {
    return
  }
}
async function perform(task: (active: () => boolean) => Promise<void>) {
  const id = ++sequence
  busy.value = true
  try {
    await task(() => id === sequence)
  } catch (error) {
    if (id === sequence) toast.error(error instanceof Error ? error.message : '图标处理失败')
  } finally {
    if (id === sequence) busy.value = false
  }
}
function selected(input: HTMLInputElement | null) {
  const file = input?.files?.[0]
  if (input) input.value = ''
  return file
}
function selectPack() {
  const file = selected(packInput.value)
  if (!file) return
  perform(async (active) => {
    const incoming = await importPack(file, async (image) => {
      if (!active()) throw new Error('已取消导入')
      return drafts.stage(await readIcon(image))
    })
    if (!active()) return
    const next =
      merge.value === 'merge' ? parseFileIcons(config.value.fileIconConfig) : emptyFileIcons()
    Object.assign(next.icons, incoming.icons)
    Object.assign(next.extensions, incoming.extensions)
    if (update(next)) {
      if (merge.value === 'replace') drafts.invalid.clear()
      else
        for (const key of ['icons', 'extensions'] as const)
          for (const id of Object.keys(incoming[key])) drafts.invalid.delete(key + ':' + id)
      drafts.revision.value++
      importVisible.value = false
      tree.value?.reveal(current.value.parent)
      toast.success('图标包已导入，保存显示设置后生效')
    }
  })
}
function download() {
  if (drafts.invalid.size) {
    toast.warning('请先修正文件图标中的 SVG')
    locateError()
    return
  }
  perform(async (active) => {
    const pack = await exportPack(rules.value, async (hash) => {
      const local = drafts.get(hash)
      return local
        ? new Blob([local.source], { type: 'image/svg+xml' })
        : fetchAsset(global.serverAddress, hash)
    })
    if (active()) downloadBlob(pack, 'zfile-icons.zip')
  })
}
</script>

<style scoped>
.zf-icon-section--wide,
.zf-icon-section--wide #view-setting-icons,
.zf-icon-section--wide :deep(.zf-admin-setting-group__list) {
  height: 100%;
  min-height: 0;
}
.zf-icon-section--wide :deep(.zf-admin-setting-group__list) {
  display: flex;
  flex-direction: column;
}
.zf-icon-workspace--wide {
  display: grid;
  flex: 1;
  min-height: 0;
  grid-template-columns: clamp(15rem, 25%, 18.5rem) minmax(0, 1fr);
}
.zf-icon-actions span {
  display: none;
}
@container icon-detail (min-width: 895px) {
  .zf-icon-actions button {
    @apply w-auto gap-1 px-2 text-xs;
  }
  .zf-icon-actions span {
    display: inline;
  }
}
.zf-icon-detail {
  min-height: 0;
  container: icon-detail / size;
}
.zf-icon-section--wide :deep(.zf-admin-setting-row__text) {
  @apply flex flex-wrap items-center gap-x-4;
}
.zf-icon-section--wide :deep(.zf-admin-setting-row__description) {
  margin-top: 0;
}
.zf-icon-section--wide :deep(.zf-admin-setting-row) {
  @apply py-3;
}
@media (min-height: 610px) {
  .zf-icon-section:not(.zf-icon-section--wide),
  .zf-icon-section:not(.zf-icon-section--wide) #view-setting-icons,
  .zf-icon-section:not(.zf-icon-section--wide) :deep(.zf-admin-setting-group__list) {
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .zf-icon-section:not(.zf-icon-section--wide) .zf-icon-detail {
    height: 100%;
  }
  .zf-icon-section:not(.zf-icon-section--wide) .zf-icon-workspace {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }
}
@media (max-width: 639px) {
  .zf-icon-mobile-tools :deep(.el-button) {
    @apply px-2 text-xs;
  }
}
</style>
