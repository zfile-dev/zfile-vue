<template>
  <ResponsivePathPicker
    v-model="visibleProxy"
    :title="pickerTitle"
    :context="context"
    :current-path="selectPath"
    :rows="rows"
    :list-loading="listLoading"
    :confirm-loading="loading"
    :confirm-text="confirmText"
    :direction="direction"
    :can-create-folder="storageConfigStore.permission.newFolder"
    :error-message="errorMessage"
    :empty-description="
      storageConfigStore.permission.newFolder
        ? '可新建文件夹作为目标，也可选择当前目录'
        : '可以选择当前目录'
    "
    @row-click="onEnterFolder"
    @path-click="onChangePath"
    @create-folder="onNewFolder"
    @confirm="handleConfirm"
    @retry="loadFileList()"
    @close="handleClose"
    @closed="emit('closed')"
  />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import ResponsivePathPicker from '~/components/common/path-picker/ResponsivePathPicker.vue'
import type { PathPickerDirection, PathPickerRow } from '~/components/common/path-picker/types'
import { concatPath } from '~/utils'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
import { loadFileListReq } from '~/api/home/home'
import useStorageConfigStore from '~/stores/storage-config'
import useFilePwd from '~/composables/file/useFilePwd'
import useFileOperator from '~/composables/file/useFileOperator'
import type { DialogCloseType } from '~/components/common/dialog/types'

interface FolderItem {
  name: string
  displayName?: string
  path: string
  type: string
  passwordProtected?: boolean
}

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    title?: string
    context?: string
    storageKey: string
    basePath?: string
    loading?: boolean
  }>(),
  {
    modelValue: false,
    title: '选择文件夹',
    context: '',
    basePath: '/',
    loading: false,
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [result: { value: string; type: 'confirm' }]
  close: [result: { value: string; type: DialogCloseType }]
  closed: []
}>()

const toast = useToast()
const storageConfigStore = useStorageConfigStore()
const { getPathPwd, putPathPwd, popPassword } = useFilePwd()
const { newFolder } = useFileOperator()

const visibleProxy = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})
const pickerTitle = computed(() =>
  props.title === '移动' || props.title === '复制' ? `${props.title}到` : props.title
)
const confirmText = computed(() =>
  props.title === '移动' || props.title === '复制' ? `${props.title}到此处` : '选择当前目录'
)
const selectPath = ref(props.basePath)
const fileList = ref<FolderItem[]>([])
const listLoading = ref(false)
const errorMessage = ref('')
const direction = ref<PathPickerDirection>('forward')
const rows = computed<PathPickerRow[]>(() =>
  fileList.value.map((item) => ({
    key: concatPath(item.path, item.name),
    name: item.displayName || item.name,
    type: 'FOLDER',
    passwordProtected: item.passwordProtected,
  }))
)

let requestSeq = 0

const loadFileList = async (password?: string, rememberPassword?: boolean) => {
  const seq = ++requestSeq
  const path = selectPath.value
  const requestPassword = password ?? getPathPwd(path, { ignoreTempPassword: true })
  listLoading.value = true
  errorMessage.value = ''

  try {
    const response = await loadFileListReq({
      storageKey: props.storageKey,
      path,
      password: requestPassword,
    })
    if (seq !== requestSeq || !props.modelValue) return
    const data = response.data as { files: FolderItem[]; passwordPattern?: string }
    fileList.value = data.files.filter((item) => item.type === 'FOLDER')
    if (data.passwordPattern && requestPassword) {
      putPathPwd(data.passwordPattern, requestPassword, rememberPassword)
    }
  } catch (error) {
    if (seq !== requestSeq || !props.modelValue) return
    const code = getErrorCode(error)
    const requiresPassword =
      code === constant.responseCode.INVALID_PASSWORD ||
      code === constant.responseCode.REQUIRED_PASSWORD

    if (requiresPassword) {
      try {
        const result = await popPassword({
          title: code === constant.responseCode.INVALID_PASSWORD ? '密码错误' : '提示',
          message:
            code === constant.responseCode.INVALID_PASSWORD
              ? '文件夹密码错误，请重新输入：'
              : '此文件夹已加密，请输入密码：',
          defaultValue: getPathPwd(path, { ignoreTempPassword: true }),
          initialInputErrorMessage:
            code === constant.responseCode.INVALID_PASSWORD ? '密码错误，请重新输入' : '',
        })
        if (seq === requestSeq && props.modelValue) {
          await loadFileList(result.value, result.checkbox)
        }
      } catch (promptError) {
        if (seq !== requestSeq || !props.modelValue) return
        if (promptError === 'cancel' || promptError === 'close') {
          if (path !== '/') {
            direction.value = 'back'
            selectPath.value = concatPath(
              '/',
              path.split('/').filter(Boolean).slice(0, -1).join('/')
            )
            await loadFileList()
          } else {
            fileList.value = []
            errorMessage.value = '需要目录密码才能浏览，请重试'
          }
          return
        }
        console.error('输入目录密码失败', promptError)
        fileList.value = []
        errorMessage.value = '打开目录密码输入框失败，请重试'
      }
    } else {
      fileList.value = []
      errorMessage.value = getErrorMessage(error, '加载目录失败')
      toast.error(errorMessage.value)
    }
  } finally {
    if (seq === requestSeq) listLoading.value = false
  }
}

const onEnterFolder = (path: string) => {
  if (props.loading || path === selectPath.value) return
  direction.value = 'forward'
  selectPath.value = path
  void loadFileList()
}

const onChangePath = (path: string) => {
  if (props.loading || path === selectPath.value) return
  direction.value = 'back'
  selectPath.value = path
  void loadFileList()
}

const onNewFolder = async () => {
  if (!storageConfigStore.permission.newFolder || props.loading) return
  const path = selectPath.value
  try {
    await newFolder(path)
    if (props.modelValue && selectPath.value === path) await loadFileList()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('新建文件夹失败', error)
    }
  }
}

const handleConfirm = () => {
  if (props.loading || listLoading.value || errorMessage.value) return
  emit('confirm', { value: selectPath.value, type: 'confirm' })
}

const handleClose = (type: DialogCloseType) => {
  requestSeq++
  emit('close', { value: selectPath.value, type })
}

watch(
  () => [props.modelValue, props.storageKey, props.basePath] as const,
  ([visible]) => {
    if (!visible) {
      requestSeq++
      return
    }
    selectPath.value = props.basePath
    direction.value = 'forward'
    fileList.value = []
    void loadFileList()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  requestSeq++
})
</script>
