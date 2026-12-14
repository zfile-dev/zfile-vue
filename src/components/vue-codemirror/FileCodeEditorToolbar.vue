<template>
  <el-popover
    v-model:visible="visible"
    placement="bottom-end"
    trigger="click"
    role="dialog"
    aria-label="编辑器设置"
    width="min(320px, calc(100vw - 24px))"
    :show-arrow="false"
    :persistent="false"
    :popper-style="{
      padding: '0',
      background: 'var(--el-bg-color-overlay)',
      borderRadius: 'var(--zf-radius-lg)',
      borderColor: 'var(--el-border-color-light)',
      boxShadow: 'var(--zf-shadow-popover)',
    }"
    :popper-options="{ modifiers: [{ name: 'preventOverflow', options: { padding: 12 } }] }"
    @before-enter="updateBounds"
    @after-enter="focusPanel"
    @hide="selectOpen = false"
  >
    <template #reference>
      <button
        ref="trigger"
        type="button"
        class="zf-btn-action inline-flex h-9 shrink-0 items-center gap-1.5 rounded-zf-md border-0 bg-transparent px-2 text-sm text-regular transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
        aria-label="编辑器设置"
        aria-haspopup="dialog"
        :aria-expanded="visible"
      >
        <i-heroicons-cog-6-tooth class="size-4" aria-hidden="true" />
        设置
      </button>
    </template>

    <div ref="panel" class="zf-editor-settings zf-scrollbar" :style="{ maxHeight }" tabindex="-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-semibold text-primary">编辑器设置</span>
        <button
          type="button"
          class="zf-icon-btn zf-icon-btn--md -mr-1.5"
          aria-label="关闭设置"
          @click="close"
        >
          <i-heroicons-x-mark class="size-4" aria-hidden="true" />
        </button>
      </div>
      <template v-if="editor && config">
        <div class="zf-editor-settings__fields">
          <label :for="id + '-language'">语法高亮</label>
          <ZPinyinSelect
            :id="id + '-language'"
            :model-value="config.language"
            :disabled="config.disabled"
            filterable
            placeholder="选择语言"
            :append-to="menuContainer"
            @visible-change="selectOpen = $event"
            @update:model-value="editor.ensureLanguageCode"
          >
            <el-option
              v-for="language in Object.keys(editor.languages)"
              :key="language"
              :label="languageLabels[language] ?? language"
              :value="language"
            />
          </ZPinyinSelect>

          <label :for="id + '-encoding'">文件编码</label>
          <ZPinyinSelect
            :id="id + '-encoding'"
            :model-value="config.encoding"
            :disabled="config.disabled || editor.isDirty"
            filterable
            placeholder="选择编码"
            :append-to="menuContainer"
            @visible-change="selectOpen = $event"
            @update:model-value="editor.ensureEncoding"
          >
            <el-option
              v-for="encoding in editor.encodings"
              :key="encoding"
              :label="encoding"
              :value="encoding"
            />
          </ZPinyinSelect>
          <span class="col-start-2 -mt-1 text-xs text-secondary">
            {{ editor.isDirty ? '保存修改后可切换编码' : editor.encodingHint }}
          </span>

          <label :for="id + '-theme'">编辑主题</label>
          <el-select
            :id="id + '-theme'"
            v-model="config.theme"
            :disabled="config.disabled"
            placeholder="选择主题"
            :append-to="menuContainer"
            @visible-change="selectOpen = $event"
          >
            <el-option label="跟随页面" value="default" />
            <el-option
              v-for="theme in Object.keys(editor.themes)"
              :key="theme"
              :label="theme === 'oneDark' ? 'One Dark' : theme"
              :value="theme"
            />
          </el-select>
        </div>
        <div class="border-t border-border-light pt-2">
          <el-switch
            v-for="item in switches"
            :key="item.key"
            v-model="config[item.key]"
            class="zf-editor-settings__switch"
            :inactive-text="item.label"
            :aria-label="item.label"
            :disabled="config.disabled || (item.key === 'readonly' && !!readonlyReason)"
          />
          <p v-if="readonlyReason" class="text-xs leading-5 text-secondary">{{ readonlyReason }}</p>
        </div>
      </template>
      <el-switch
        v-if="codeWrap !== undefined"
        class="zf-editor-settings__switch"
        :model-value="codeWrap"
        title="仅在 Markdown 预览中折行显示过长的代码，不修改文件内容"
        inactive-text="代码块换行"
        aria-label="代码块换行"
        @update:model-value="emit('update:codeWrap', Boolean($event))"
      />
    </div>
  </el-popover>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import type FileCodeEditor from './FileCodeEditor.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { currentPageHeight } from '~/utils/models/window'

const props = withDefaults(
  defineProps<{
    editor?: InstanceType<typeof FileCodeEditor>
    readonlyReason: string
    codeWrap?: boolean
  }>(),
  { editor: undefined, codeWrap: undefined }
)
const emit = defineEmits<{ 'update:codeWrap': [value: boolean] }>()
const switches = [
  { key: 'lineNumbers', label: '显示行号' },
  { key: 'readonly', label: '只读模式' },
  { key: 'lineWrapping', label: '编辑区换行' },
] as const
const languageLabels: Record<string, string> = {
  plaintext: '纯文本',
  markdown: 'Markdown',
  html: 'HTML',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  json: 'JSON',
  css: 'CSS',
}
const id = useId()
const config = computed(() => props.editor?.config)
const visible = ref(false)
const selectOpen = ref(false)
const trigger = ref<HTMLButtonElement>()
const panel = ref<HTMLElement>()
// 下拉菜单挂在面板滚动区之外，避免被裁切或被外层浮层视作外部点击。
const menuContainer = computed(() => panel.value?.parentElement ?? undefined)
const { bottom, update: updateBounds } = useElementBounding(trigger)
const maxHeight = computed(() => Math.max(0, currentPageHeight.value - bottom.value - 28) + 'px')

function focusPanel() {
  if (visible.value && !selectOpen.value) panel.value?.focus({ preventScroll: true })
}
function close() {
  visible.value = false
  trigger.value?.focus({ preventScroll: true })
}
useDialogBackClose({ visible: () => visible.value, close })
useDialogBackClose({
  visible: () => visible.value && selectOpen.value,
  close: () => panel.value?.focus({ preventScroll: true }),
})
useModalLayerRegistration(() => visible.value && !selectOpen.value, {
  source: 'editor-settings',
  onEscape: close,
})
</script>

<style scoped>
.zf-editor-settings {
  @apply overflow-y-auto overscroll-contain px-4 pb-3 pt-2 text-sm text-regular outline-none;
}
.zf-editor-settings__fields {
  @apply grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 pb-4 pt-2;
}
.zf-editor-settings__switch {
  @apply flex min-h-10 w-full justify-between;
}
.zf-editor-settings__switch :deep(.el-switch__label) {
  @apply font-normal text-regular;
}
</style>
