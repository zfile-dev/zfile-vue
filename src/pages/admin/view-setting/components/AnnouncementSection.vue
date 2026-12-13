<template>
  <AdminSettingGroup id="view-setting-announcement" variant="card">
    <AdminSettingRow
      title="全站公告"
      description="开启后在前台向访客展示，内容更新后会重新弹出；支持 Markdown 与 HTML，关闭不会清空内容。"
      block
      v-bind="changes.rowBinding('announcement')"
    >
      <template #title>
        <span class="inline-flex items-center gap-2.5">
          <el-switch
            v-model="config.showAnnouncement"
            size="small"
            aria-label="开启全站公告"
            data-testid="admin-view-show-announcement"
          />
          全站公告
        </span>
      </template>
      <DefineEditor>
        <div class="mb-2 flex items-center justify-between gap-2">
          <ZFilterSegment v-model="mode" :options="modes" aria-label="公告显示方式" />
          <el-button
            :aria-label="expanded ? '缩小公告编辑器' : '放大公告编辑器'"
            @click="expanded = !expanded"
            ><i-heroicons-arrows-pointing-in
              v-if="expanded"
              class="h-4 w-4"
              aria-hidden="true"
            /><i-heroicons-arrows-pointing-out v-else class="h-4 w-4" aria-hidden="true" /><span
              class="ml-1 hidden sm:inline"
              >{{ expanded ? '缩小' : '放大' }}</span
            ></el-button
          >
        </div>
        <div
          class="overflow-hidden rounded-zf-md border border-border"
          :style="{ height: expanded ? 'calc(100dvh - 160px)' : 'clamp(320px, 48vh, 480px)' }"
        >
          <div v-if="mode === 'preview'" class="h-full overflow-auto p-4">
            <MarkdownContentPreview :text="announcementEditorValue" />
          </div>
          <MdEditor
            v-show="mode !== 'preview'"
            ref="editor"
            v-model="announcementEditorValue"
            :preview="mode === 'split'"
            :theme="isDark ? 'dark' : 'light'"
            :style="{ height: '100%', border: 'none' }"
            :toolbars="toolbars"
            :footers="['markdownTotal']"
            :sync-scroll="true"
            preview-theme="default"
            no-upload-img
            no-echarts
          />
        </div>
      </DefineEditor>
      <EditorBody v-if="!expanded" />
      <ZDialog v-model="expanded" title="全站公告" :fullscreen="true"
        ><EditorBody v-if="expanded"
      /></ZDialog>
      <div class="mt-2 flex items-center justify-end gap-3 text-xs text-secondary">
        <el-button v-if="announcementEditorValue" link type="danger" @click="handleClear">
          清空内容
        </el-button>
      </div>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { isMobile } from '~/utils/models/window'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import MarkdownContentPreview from '~/components/md-preview/MarkdownContentPreview.vue'
import { MdEditor as MdEditorComponent, type ExposeParam } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import {
  ALL_MARKDOWN_EXTENSIONS,
  applyMermaidTheme,
  loadMarkdownExtensions,
} from '~/components/md-preview/md-editor-extensions'

import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'

import useDarks from '~/composables/useDarks'
import type { ViewConfigVO } from '~/types/admin-setting'
import { useViewFieldChanges } from '../view-fields'

const config = defineModel<ViewConfigVO>('config', { required: true })
const changes = useViewFieldChanges()
const { isDark } = useDarks()

const MdEditor = defineAsyncComponent(() =>
  loadMarkdownExtensions(ALL_MARKDOWN_EXTENSIONS).then(() => {
    applyMermaidTheme(isDark.value)
    return MdEditorComponent
  })
)

const [DefineEditor, EditorBody] = createReusableTemplate()
const expanded = ref(false)
const mode = ref(isMobile.value ? 'edit' : 'split')
const editor = ref<ExposeParam>()
const modes = computed(() => [
  { value: 'edit', label: '编辑' },
  { value: 'preview', label: '预览' },
  ...(isMobile.value ? [] : [{ value: 'split', label: '分栏' }]),
])
watch(isMobile, (mobile) => {
  if (mobile && mode.value === 'split') mode.value = 'edit'
})
watch(mode, (value) => editor.value?.togglePreview(value === 'split'), { flush: 'post' })
const toolbars: any[] = [
  'bold',
  'underline',
  'italic',
  '-',
  'title',
  'strikeThrough',
  'sub',
  'sup',
  'quote',
  'unorderedList',
  'orderedList',
  'task',
  '-',
  'codeRow',
  'code',
  'link',
  'image',
  'table',
  'mermaid',
  'katex',
  '-',
  'revoke',
  'next',
  '=',
  'catalog',
]

const announcementEditorValue = computed({
  get() {
    return config.value.announcement ?? ''
  },
  set(value: string) {
    config.value.announcement = value
  },
})

const handleClear = () => {
  announcementEditorValue.value = ''
}
</script>
