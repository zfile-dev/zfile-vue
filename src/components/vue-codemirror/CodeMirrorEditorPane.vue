<template>
  <div class="editor" :class="{ 'hide-line-numbers': !config.lineNumbers }">
    <div class="main">
      <Codemirror
        v-model="code"
        :style="{
          width: '100%',
          height: config.height,
          backgroundColor: 'var(--el-bg-color)',
          color: 'var(--el-text-color-primary)',
        }"
        :placeholder="config.readonly || config.disabled ? '' : '在此输入内容…'"
        :extensions="extensions"
        :autofocus="config.autofocus"
        :disabled="config.readonly || config.disabled"
        :indent-with-tab="config.indentWithTab"
        :tab-size="config.tabSize"
        @update="handleStateUpdate"
        @ready="handleReady"
      />
    </div>
    <div class="divider"></div>
    <div class="footer zf-editor__footer">
      <div v-if="!hideSave" class="buttons">
        <el-tooltip :content="readonlyReason || '保存'" placement="top">
          <span class="inline-flex">
            <el-button
              class="item"
              :icon="CheckBadgeIcon"
              :disabled="config.readonly || config.disabled || !!readonlyReason"
              @click="saveFile"
            >
              保存
            </el-button>
          </span>
        </el-tooltip>
      </div>
      <div class="infos">
        <span class="item">空格：{{ config.tabSize }}</span>
        <span class="item">总长度：{{ state.length }}</span>
        <span class="item">行数：{{ state.lines }}</span>
        <span class="item">光标：{{ state.cursor }}</span>
        <span class="item">已选：{{ state.selected }}</span>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch } from 'vue'
import { EditorView, ViewUpdate } from '@codemirror/view'
import { syntaxHighlighting } from '@codemirror/language'
import { oneDarkHighlightStyle } from '@codemirror/theme-one-dark'
import useDarks from '~/composables/useDarks'
import { Codemirror } from 'vue-codemirror'
import type { PropType } from 'vue'
import { ToolbarConfig } from './types'
import { Compartment, EditorState } from '@codemirror/state'
import { ElTooltip } from 'element-plus'

const toast = useToast()
const lineWrappingComp = new Compartment()
const { isDark } = useDarks()
const darkSyntax = [
  syntaxHighlighting(oneDarkHighlightStyle),
  EditorView.theme(
    { '.cm-activeLine': { backgroundColor: 'var(--el-fill-color-light)' } },
    { dark: true }
  ),
]

const props = defineProps({
  hideSave: Boolean,
  readonlyReason: {
    type: String,
    default: '',
  },
  fileName: {
    type: String,
    required: true,
  },
  config: {
    type: Object as PropType<ToolbarConfig>,
    required: true,
  },
  code: {
    type: String,
    required: true,
  },
  theme: {
    type: [Object, Array],
    default: null,
  },
  language: {
    type: Function,
    default: null,
  },
})

const emit = defineEmits<{
  (_e: 'saved', _file: File, _text: string): void
  (_e: 'change', _text: string): void
}>()

const code = ref(props.code)
const extensions = computed(() => {
  const result = []

  if (props.config.lineWrapping) {
    result.push(lineWrappingComp.of(EditorView.lineWrapping))
  }

  if (props.language) {
    const langExt = props.language()
    if (langExt != null) result.push(langExt)
  }
  if (props.theme) {
    result.push(props.theme)
  } else if (isDark.value) {
    result.push(darkSyntax)
  }
  return result
})

const cmView = ref<EditorView>()
const cmState = ref<EditorState>()
const handleReady = ({ view, state }: { view: EditorView; state: EditorState }) => {
  cmView.value = view
  cmState.value = state
}

const state = reactive({
  lines: null as null | number,
  cursor: null as null | number,
  selected: null as null | number,
  length: null as null | number,
})

const handleStateUpdate = (viewUpdate: ViewUpdate) => {
  if (viewUpdate.docChanged) {
    emit('change', viewUpdate.state.doc.toString())
  }
  const ranges = viewUpdate.state.selection.ranges
  state.selected = ranges.reduce((plus, range) => plus + range.to - range.from, 0)
  state.cursor = ranges[0].anchor
  state.length = viewUpdate.state.doc.length
  state.lines = viewUpdate.state.doc.lines
}

// 顶层注册即随实例自动回收，且能捕获挂载前的 props.code 变化（解码后回灌）
watch(
  () => props.code,
  (_code) => {
    code.value = _code
  }
)

import { useEventListener } from '@vueuse/core'
useEventListener(window, 'keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 's') {
    event.preventDefault()
    saveFile()
  }
})

import useFileUpload from '~/composables/file/upload/useFileUpload'
import CheckBadgeIcon from '~icons/heroicons/check-badge'
const { silentUploadFile } = useFileUpload()
let iconvLitePromise: Promise<typeof import('iconv-lite')> | null = null
const loadIconvLite = async () => {
  if (!iconvLitePromise) {
    console.info('[CodeEditor] 首次非 UTF-8 保存，开始懒加载 iconv-lite')
    iconvLitePromise = import('iconv-lite')
  }

  try {
    return await iconvLitePromise
  } catch (error) {
    iconvLitePromise = null
    throw error
  }
}

const buildUploadFile = async (text: string) => {
  const encoding = props.config.encoding || 'utf-8'

  if (/^utf-?8$/i.test(encoding)) {
    return new File([new TextEncoder().encode(text)], props.fileName, {
      type: 'text/plain',
    })
  }

  try {
    const iconv = await loadIconvLite()
    return new File([new Uint8Array(iconv.encode(text, encoding))], props.fileName, {
      type: 'text/plain',
    })
  } catch (error) {
    console.error('[CodeEditor] iconv-lite 加载失败，回退 UTF-8 保存', error)
    toast.warning('编码模块加载失败，已回退 UTF-8 保存')
    return new File([new TextEncoder().encode(text)], props.fileName, {
      type: 'text/plain',
    })
  }
}

const saveFile = async () => {
  if (props.hideSave) return
  if (props.readonlyReason) {
    toast.warning(props.readonlyReason)
    return
  }
  if (props.config?.disabled || props.config?.readonly) {
    toast.warning('只读状态下不允许保存文件')
    return
  }

  const text = code.value
  const file = await buildUploadFile(text)
  silentUploadFile(file, { onSuccess: () => emit('saved', file, text) })
}

defineExpose({
  getCode: () => code.value,
})
</script>

<style lang="scss" scoped>
.editor {
  @apply flex h-full flex-col;

  :deep(.cm-editor) {
    @apply h-full;
  }

  :deep(.cm-gutters) {
    background-color: var(--zf-tile-bg);
    border-right: 1px solid var(--el-border-color-light);
    color: var(--el-text-color-secondary);
  }

  :deep(.cm-lineNumbers .cm-gutterElement) {
    color: var(--el-text-color-secondary);
  }

  :deep(.cm-activeLineGutter) {
    background-color: var(--el-fill-color-light);
  }

  &.hide-line-numbers {
    :deep(.cm-gutters) {
      display: none;
    }
  }

  .divider {
    height: 1px;
    background-color: var(--el-border-color-light);
  }

  .main {
    @apply min-h-0 flex-1 overflow-hidden;
    display: flex;
    width: 100%;

    > * {
      @apply flex-1;
    }

    .code {
      width: 30%;
      height: 100px;
      margin: 0;
      padding: 0.4em;
      overflow: scroll;
      border-left: 1px solid var(--el-border-color-light);
      font-family: monospace;
    }
  }

  .zf-editor__footer {
    @apply flex w-full flex-col justify-between gap-y-3 bg-surface py-2 sm:flex-row sm:items-center;

    .buttons {
      @apply w-full sm:w-auto;

      .item {
        @apply inline-flex cursor-pointer items-center justify-center rounded-zf-sm border border-border bg-surface px-3 py-1.5 text-xs font-medium text-regular shadow-sm transition-colors hover:bg-zf-hover hover:text-primary;
      }
    }

    .infos {
      @apply hidden flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-secondary lg:flex;

      .item {
        @apply whitespace-nowrap;
      }
    }
  }
}
</style>
