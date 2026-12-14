<template>
  <div class="zf-code-editor">
    <CodeMirrorEditorPane
      v-if="modelValue"
      ref="editorRef"
      :file-name="fileName"
      :config="config"
      :theme="currentTheme"
      :language="currentLangCode"
      :code="encodeModelValue"
      :hide-save="hideSave"
      :readonly-reason="readonlyReason"
      @saved="onSaved"
      @change="emit('change', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import languageEncoding from 'detect-file-encoding-and-language'
import languages, { resolveLanguageName } from './languages'
import encodings from './encodings'
import themes from './themes'
import CodeMirrorEditorPane from './CodeMirrorEditorPane.vue'
import { ToolbarConfig } from './types'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

const encodingFallback = ref(false)
const encodingHint = ref('')

const storedTheme = useStorage('zfile-editor-theme', 'default')
const storedLineWrapping = useStorage('zfile-editor-line-wrapping', true)
const storedLineNumbers = useStorage('zfile-editor-line-numbers', true)
registerUserPreference({ key: 'zfile-editor-theme', ref: storedTheme })
registerUserPreference({ key: 'zfile-editor-line-wrapping', ref: storedLineWrapping })
registerUserPreference({ key: 'zfile-editor-line-numbers', ref: storedLineNumbers })

type LanguageFactory = () => unknown

const config: ToolbarConfig = reactive({
  disabled: true,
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
  hideSave: Boolean,
  readonlyReason: {
    type: String,
    default: '',
  },
})

const emit = defineEmits<{
  (_e: 'load-text', _text: string): void
  (_e: 'change', _text: string): void
}>()

const editorRef = ref<InstanceType<typeof CodeMirrorEditorPane>>()

watch(
  () => props.readonly,
  (readonly) => {
    config.readonly = readonly
  },
  { immediate: true }
)

const encodeModelValue = ref('')
const source = shallowRef(props.modelValue)
const savedText = ref<string>()
const normalize = (text: string) => text.replace(/\r\n/g, '\n')
const isDirty = computed(
  () =>
    savedText.value !== undefined && normalize(editorRef.value?.getCode() ?? '') !== savedText.value
)

// 重新选编码会从原始字节解码，保存后应读取实际上传的那一版。
const onSaved = (file: File, text: string) => {
  source.value = file
  savedText.value = normalize(text)
}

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
  if (config.disabled || isDirty.value) return
  encodingFallback.value = false
  encodingHint.value = '手动选择'
  processEncoding(encoding)
}

const detectEncoding = async () => {
  if (!source.value.size) {
    encodingHint.value = '空文件，默认使用 UTF-8'
    processEncoding('UTF-8')
    return
  }
  try {
    const { encoding, confidence } = await languageEncoding(props.modelValue)
    const score = confidence.encoding ?? 0
    if (encoding && score > 0.5) {
      encodingHint.value = `自动识别 · 置信度 ${Math.round(score * 100)}%`
      processEncoding(encoding)
      return
    }
  } catch (error) {
    console.warn('自动识别文件编码失败', error)
  }
  encodingFallback.value = true
  encodingHint.value = '未能识别，暂用 UTF-8'
  processEncoding('UTF-8')
}

const processEncoding = (encoding: string) => {
  config.disabled = true
  config.encoding = encoding
  const fd = new FileReader()
  fd.onload = function () {
    encodeModelValue.value = fd.result as string
    savedText.value = normalize(encodeModelValue.value)
    emit('load-text', encodeModelValue.value)
  }
  fd.onloadend = () => {
    config.disabled = false
  }
  fd.readAsText(source.value, encoding)
}

onBeforeMount(() => {
  ensureLanguageCode(props.language!)
  void detectEncoding()
})

defineExpose({
  isDirty,
  config,
  fileSize: computed(() => source.value.size),
  encodingFallback,
  encodingHint,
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
