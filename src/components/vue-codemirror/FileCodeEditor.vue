<template>
  <div class="zf-code-editor">
    <FileCodeEditorToolbar
      v-if="showToolbar"
      :file-name="fileName"
      :file-size="modelValue?.size"
      :config="config"
      :themes="Object.keys(themes)"
      :languages="Object.keys(languages)"
      :encodings="encodings"
      :disabled="config.disabled"
      :readonly="props.readonly"
      :readonly-reason="readonlyReason"
      :compact="compact"
      @encoding="ensureEncoding"
      @language="ensureLanguageCode"
      @update:config="handleConfigUpdate"
    />
    <CodeMirrorEditorPane
      v-if="modelValue"
      ref="editorRef"
      :file-name="fileName"
      :config="config"
      :theme="currentTheme"
      :language="currentLangCode"
      :code="encodeModelValue"
      :readonly-reason="readonlyReason"
      @saved="emit('saved')"
      @change="emit('change', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import languageEncoding from 'detect-file-encoding-and-language'
import languages, { resolveLanguageName } from './languages'
import encodings from './encodings'
import themes from './themes'
import FileCodeEditorToolbar from './FileCodeEditorToolbar.vue'
import CodeMirrorEditorPane from './CodeMirrorEditorPane.vue'
import { ToolbarConfig } from './types'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

const toast = useToast()

const storedTheme = useStorage('zfile-editor-theme', 'default')
const storedLineWrapping = useStorage('zfile-editor-line-wrapping', true)
const storedLineNumbers = useStorage('zfile-editor-line-numbers', true)
registerUserPreference({ key: 'zfile-editor-theme', ref: storedTheme })
registerUserPreference({ key: 'zfile-editor-line-wrapping', ref: storedLineWrapping })
registerUserPreference({ key: 'zfile-editor-line-numbers', ref: storedLineNumbers })

type LanguageFactory = () => unknown

const config: ToolbarConfig = reactive({
  disabled: false,
  readonly: false,
  indentWithTab: true,
  tabSize: 4,
  autofocus: true,
  height: '100%',
  language: 'javascript',
  encoding: 'UTF-8',
  theme: storedTheme.value,
  lineWrapping: storedLineWrapping.value,
  lineNumbers: storedLineNumbers.value,
})

const handleConfigUpdate = (newConfig: ToolbarConfig) => {
  Object.assign(config, newConfig)
}

watch(
  () => config.theme,
  (newVal) => {
    storedTheme.value = newVal
  }
)

watch(
  () => config.lineWrapping,
  (newVal) => {
    storedLineWrapping.value = newVal
  }
)

watch(
  () => config.lineNumbers,
  (newVal) => {
    storedLineNumbers.value = newVal
  }
)

watch(storedTheme, (value) => {
  config.theme = value
})
watch(storedLineWrapping, (value) => {
  config.lineWrapping = value
})
watch(storedLineNumbers, (value) => {
  config.lineNumbers = value
})

const langCodeMap = reactive(new Map<string, LanguageFactory>())
const currentLangCode = computed(() => langCodeMap.get(config.language)!)
const currentTheme = computed<Record<string, unknown> | unknown[] | undefined>(() => {
  return config.theme !== 'default'
    ? (themes[config.theme] as Record<string, unknown> | unknown[])
    : undefined
})

const props = defineProps({
  fileName: {
    type: String,
    required: true,
  },
  modelValue: {
    type: Blob,
    required: true,
  },
  language: {
    type: String,
    default: 'javascript',
  },
  readonly: {
    type: Boolean,
    default: false,
  },
  readonlyReason: {
    type: String,
    default: '',
  },
  compact: {
    type: Boolean,
    default: false,
  },
  showToolbar: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits<{
  (_e: 'load-text', _text: string): void
  (_e: 'change', _text: string): void
  (_e: 'saved'): void
}>()

const editorRef = ref<InstanceType<typeof CodeMirrorEditorPane>>()

watch(
  () => props.readonly,
  (readonly) => {
    config.readonly = readonly
  },
  { immediate: true }
)

const encodeModelValue = ref<string>('')

const ensureLanguageCode = async (targetLanguage: string) => {
  targetLanguage = resolveLanguageName(targetLanguage)
  config.language = targetLanguage
  const delayPromise = () => new Promise((resolve) => window.setTimeout(resolve, 260))
  if (langCodeMap.has(targetLanguage)) {
    await delayPromise()
  } else {
    const [result] = await Promise.all([languages[targetLanguage](), delayPromise()])
    const languageFactory =
      result && typeof result.default === 'function'
        ? (result.default as LanguageFactory)
        : () => []
    langCodeMap.set(targetLanguage, languageFactory)
  }
}

const ensureEncoding = (encoding: string) => {
  if (encoding) {
    config.encoding = encoding
    processEncoding(config.encoding)
  } else {
    languageEncoding(props.modelValue).then((fileInfo) => {
      if (fileInfo.encoding && fileInfo.confidence.encoding && fileInfo.confidence.encoding > 0.5) {
        toast.success(
          `检测到文件编码为 ${fileInfo.encoding}（置信度 ${fileInfo.confidence.encoding * 100}%）`
        )
      } else {
        toast.warning('自动检测文件编码未成功，将使用默认编码 UTF-8 打开。', {
          duration: 5000,
        })
        fileInfo.encoding = 'UTF-8'
      }

      config.encoding = fileInfo.encoding || 'UTF-8'
      processEncoding(config.encoding)
    })
  }
}

const processEncoding = (encoding: string) => {
  let fd = new FileReader()
  fd.onload = function () {
    encodeModelValue.value = fd.result as string
    emit('load-text', encodeModelValue.value)
  }
  fd.readAsText(props.modelValue, encoding)
}

onBeforeMount(() => {
  ensureLanguageCode(props.language!)
  ensureEncoding('')
})

defineExpose({
  getCode: (): string => editorRef.value?.getCode() ?? '',
  config,
  ensureEncoding,
  ensureLanguageCode,
  encodings,
  languages,
  themes,
})
</script>

<style scoped>
.zf-code-editor {
  @apply flex h-full flex-col;
}

.zf-code-editor :deep(.editor) {
  @apply min-h-0 flex-1;
}
</style>
