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
      <div class="overflow-hidden rounded-zf-md border border-border-light">
        <MdEditor
          v-model="announcementEditorValue"
          :theme="isDark ? 'dark' : 'light'"
          :style="{ height: '480px' }"
          :toolbars="toolbars"
          :footers="['markdownTotal']"
          :sync-scroll="true"
          preview-theme="default"
          no-upload-img
          no-echarts
        />
      </div>
      <div class="mt-2 flex items-center justify-end gap-3 text-xs text-secondary">
        <el-button v-if="announcementEditorValue" link type="danger" @click="handleClear">
          清空内容
        </el-button>
      </div>
    </AdminSettingRow>
  </AdminSettingGroup>
</template>

<script setup lang="ts">
import { MdEditor as MdEditorComponent } from 'md-editor-v3'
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
  'preview',
  'htmlPreview',
  'catalog',
  'github',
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
