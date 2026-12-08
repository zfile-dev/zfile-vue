<template>
  <div class="flex flex-shrink-0 flex-wrap items-center gap-2" @mousedown.stop>
    <button
      v-if="editor.markdownViewer"
      type="button"
      class="flex items-center gap-1.5 rounded-zf-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50"
      :class="
        editor.markdownViewer.outlineOpen
          ? 'border-zp/40 bg-zp/10 text-zp'
          : 'border-border bg-zf-tile text-secondary hover:text-primary'
      "
      :disabled="!editor.markdownViewer.rendered"
      :aria-expanded="editor.markdownViewer.outlineOpen"
      aria-label="切换文档目录"
      title="文档目录"
      @click="editor.markdownViewer.toggleOutline($event)"
    >
      <i-lucide-panel-left class="h-3.5 w-3.5" />
      <span>目录</span>
    </button>
    <el-tooltip
      v-if="format === 'markdown' && editor.mode !== 'edit'"
      content="Markdown 预览区代码块自动换行"
      placement="bottom"
    >
      <button
        type="button"
        class="flex items-center gap-1.5 rounded-zf-md border px-2.5 py-1 text-xs font-medium transition-[color,background-color,border-color,box-shadow]"
        :class="[
          editor.codeWrap
            ? 'shadow-xs border-zp/40 bg-zp/10 text-zp'
            : 'border-border bg-zf-tile text-secondary hover:border-border hover:text-primary',
        ]"
        aria-label="代码块自动换行"
        :aria-pressed="editor.codeWrap"
        @click="editor.toggleCodeWrap()"
      >
        <i-mdi-wrap class="h-3.5 w-3.5" :class="{ 'text-zp': editor.codeWrap }" />
        <span class="hidden sm:inline">代码块自动换行</span>
      </button>
    </el-tooltip>

    <transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <el-popover
        v-if="editor.mode !== 'preview'"
        placement="bottom-end"
        :width="270"
        trigger="click"
      >
        <template #reference>
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-zf-md border border-border bg-zf-tile px-2.5 py-1 text-xs font-medium text-secondary transition-colors hover:border-zp hover:text-primary"
            title="编辑器设置"
          >
            <i-mdi-cog-outline class="h-3.5 w-3.5 text-zp" />
            <span>设置</span>
            <span
              v-if="editor.editorConfig?.encoding"
              class="rounded-zf-sm bg-zf-tile px-1 text-3xs text-placeholder"
            >
              {{ editor.editorConfig?.encoding }}
            </span>
          </button>
        </template>

        <div class="flex flex-col gap-2.5">
          <div class="flex items-center justify-between border-b border-border-light pb-2">
            <span class="text-xs font-semibold text-primary">编辑器设置</span>
          </div>

          <div class="flex items-center justify-between text-xs">
            <span class="text-secondary">语法高亮</span>
            <ZPinyinSelect
              :model-value="editor.editorLanguage"
              size="small"
              class="w-36"
              filterable
              placeholder="Language"
              @update:model-value="editor.handleSelectLanguage"
            >
              <el-option v-for="l in editor.availableLanguages" :key="l" :label="l" :value="l" />
            </ZPinyinSelect>
          </div>

          <div class="flex items-center justify-between text-xs">
            <span class="text-secondary">文件编码</span>
            <ZPinyinSelect
              :model-value="editor.editorEncoding"
              size="small"
              class="w-36"
              filterable
              placeholder="Encoding"
              @update:model-value="editor.handleSelectEncoding"
            >
              <el-option v-for="e in editor.availableEncodings" :key="e" :label="e" :value="e" />
            </ZPinyinSelect>
          </div>

          <div class="flex items-center justify-between text-xs">
            <span class="text-secondary">编辑主题</span>
            <el-select
              :model-value="editor.editorTheme"
              size="small"
              class="w-36"
              placeholder="Theme"
              @update:model-value="editor.setEditorTheme"
            >
              <el-option
                v-for="t in ['default', ...editor.availableThemes]"
                :key="t"
                :label="t"
                :value="t"
              />
            </el-select>
          </div>

          <div
            class="flex items-center justify-around rounded-zf-sm border border-border-light bg-zf-tile py-1.5"
          >
            <el-checkbox
              :model-value="editor.editorLineWrapping"
              label="编辑器自动换行"
              size="small"
              class="mr-0"
              @update:model-value="editor.setEditorLineWrapping"
            />
            <el-checkbox
              :model-value="editor.editorLineNumbers"
              label="显示行号"
              size="small"
              class="mr-0"
              @update:model-value="editor.setEditorLineNumbers"
            />
          </div>
        </div>
      </el-popover>
    </transition>

    <div
      class="inline-flex items-center gap-0.5 rounded-zf-md border border-border bg-page p-0.5"
      role="group"
      aria-label="视图模式"
    >
      <template v-for="item in editor.modeItems" :key="item.value">
        <el-tooltip
          :content="item.disabled ? storageConfigStore.textEditUnavailableReason : ''"
          :disabled="!item.disabled || !storageConfigStore.textEditUnavailableReason"
          popper-class="max-w-xs"
          placement="bottom"
        >
          <span class="inline-flex">
            <button
              type="button"
              class="flex items-center gap-1 rounded-zf-sm px-2.5 py-1 text-xs font-medium transition-[color,background-color,box-shadow] duration-150"
              :class="[
                editor.mode === item.value
                  ? 'shadow-xs bg-surface text-primary'
                  : 'text-secondary hover:text-primary',
                item.disabled && 'cursor-not-allowed opacity-50 hover:text-secondary',
              ]"
              :aria-pressed="editor.mode === item.value"
              :disabled="item.disabled"
              @click="editor.setMode(item.value)"
            >
              <component :is="item.icon" class="h-3.5 w-3.5" aria-hidden="true" />
              <span>{{ item.label }}</span>
            </button>
          </span>
        </el-tooltip>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import useStorageConfigStore from '~/stores/storage-config'

const storageConfigStore = useStorageConfigStore()

defineProps({
  editor: {
    type: Object,
    required: true,
  },
  format: {
    type: String,
    required: true,
  },
})
</script>
