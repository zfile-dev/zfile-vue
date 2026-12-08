import { watch } from 'vue'
import useDialog from '~/components/common/dialog/useDialog'
import { newFileReq } from '~/api/home/file-operator'
import useRouterData from '~/composables/useRouterData'
import useFileData from '~/composables/file/useFileData'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import useStorageConfigStore from '~/stores/storage-config'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

const AUTO_OPEN_STORAGE_KEY = 'zfile:newFile:autoOpen'
// 创建后等待列表刷新出新文件的最长时间，超时则放弃自动打开（分页 / 排序导致不在当前列表时的兜底）
const AUTO_OPEN_WAIT_MS = 6000

const TEMPLATE_EXTENSION_MAP: Record<string, string> = {
  TXT: '.txt',
  MARKDOWN: '.md',
  JSON: '.json',
  DOCX: '.docx',
  XLSX: '.xlsx',
  PPTX: '.pptx',
}

const readAutoOpenPref = (): boolean => {
  const stored = localStorage.getItem(AUTO_OPEN_STORAGE_KEY)
  return stored === null ? true : stored === 'true'
}

const { visible, loading, openDialog, closeDialog, openLoading, closeLoading } = useDialog()
const name = ref('')
const templateType = ref('TXT')
const autoOpen = ref(readAutoOpenPref())
const targetBasePath = ref('')

// 同一时刻只保留一个待自动打开的 watcher：连续创建时取消上一个，避免旧 watcher 在新文件已打开后又把用户带回旧文件
let pendingAutoOpenCleanup: (() => void) | null = null

watch(autoOpen, (val) => {
  localStorage.setItem(AUTO_OPEN_STORAGE_KEY, String(val))
})
registerUserPreference({ key: AUTO_OPEN_STORAGE_KEY, ref: autoOpen })

export default function useFileNewFile() {
  const toast = useToast()
  const { storageKey, currentPath } = useRouterData()
  const { loadFile, openRow } = useFileData()
  const fileDataStore = useFileDataStore()
  const storageConfigStore = useStorageConfigStore()

  const autoOpenCreatedFile = (createdName: string, createdBasePath: string) => {
    pendingAutoOpenCleanup?.()

    let stopWatch: (() => void) | null = null
    let timer: ReturnType<typeof setTimeout> | null = null

    const cleanup = () => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      if (stopWatch) {
        stopWatch()
        stopWatch = null
      }
      if (pendingAutoOpenCleanup === cleanup) {
        pendingAutoOpenCleanup = null
      }
    }

    stopWatch = watch(
      () => fileDataStore.fileListSource,
      (list) => {
        if (currentPath.value !== createdBasePath) {
          cleanup()
          return
        }
        const target = (list as FileListItem[]).find(
          (item) => item.name === createdName && item.type === 'FILE'
        )
        if (target) {
          cleanup()
          openRow(target)
        }
      }
    )

    timer = setTimeout(cleanup, AUTO_OPEN_WAIT_MS)
    pendingAutoOpenCleanup = cleanup
  }

  /** 返回的 Promise 只表示打开操作结束，不等待用户创建文件。 */
  const newFile = (basePath?: string | null, presetType?: string | null): Promise<void> => {
    if (!storageConfigStore.permission.newFile) {
      toast.warning('没有新建文件的权限')
      return Promise.resolve()
    }

    targetBasePath.value = typeof basePath === 'string' ? basePath : currentPath.value
    name.value = ''
    templateType.value =
      typeof presetType === 'string' && presetType in TEMPLATE_EXTENSION_MAP ? presetType : 'TXT'
    autoOpen.value = readAutoOpenPref()
    openDialog()
    return Promise.resolve()
  }

  const confirm = () => {
    if (loading.value) {
      return
    }
    if (!storageConfigStore.permission.newFile) {
      toast.warning('没有新建文件的权限')
      closeDialog()
      return
    }

    const fileName = name.value.trim()
    if (!fileName) {
      toast.warning('文件名称不能为空')
      return
    }
    if (fileName.includes('/') || fileName.includes('\\')) {
      toast.warning('文件名称不能包含路径分隔符')
      return
    }
    const extension = TEMPLATE_EXTENSION_MAP[templateType.value] || ''
    if (extension && fileName.toLowerCase().endsWith(extension)) {
      toast.warning(`文件名称无需包含 ${extension} 扩展名`)
      return
    }

    const requestBasePath = targetBasePath.value
    const shouldAutoOpen = autoOpen.value

    openLoading()
    newFileReq({
      storageKey: storageKey.value,
      path: requestBasePath,
      name: fileName,
      templateType: templateType.value,
    })
      .then((res) => {
        toast.success('创建成功')
        closeDialog()
        const createdName = res?.data?.name
        if (shouldAutoOpen && createdName) {
          autoOpenCreatedFile(createdName, requestBasePath)
        }
        loadFile()
      })
      .finally(() => {
        closeLoading()
      })
  }

  return {
    visible,
    loading,
    name,
    templateType,
    autoOpen,
    newFile,
    confirm,
  }
}
