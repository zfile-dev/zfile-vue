import { ref } from 'vue'
import useRouterData from '../useRouterData'
import useFileSelect from './useFileSelect'

interface ShareDialogEntry {
  name: string
  type: 'FILE' | 'FOLDER'
}

export interface ShareDialogContext {
  storageKey: string
  sharePath: string
  shareEntries: ShareDialogEntry[]
}

interface ShareDialogExpose {
  openDialog: (context: ShareDialogContext) => void
}

type ShareDialogRef = {
  value?: ShareDialogExpose | null
}

const createShareDialogRef = ref<ShareDialogExpose | null>(null)

const { storageKey, currentPath } = useRouterData()
const { selectRows, selectStatistics } = useFileSelect()

export default function useFileShare() {
  const toast = useToast()
  const createShareContext = (): ShareDialogContext => {
    return {
      storageKey: String(storageKey.value ?? ''),
      sharePath: currentPath.value || '/',
      shareEntries: selectRows.value.map((item) => ({
        name: item.name,
        type: item.type === 'FOLDER' ? 'FOLDER' : 'FILE',
      })),
    }
  }

  const openCreateShareDialog = () => {
    if (!selectStatistics.value.isSelected) {
      toast.warning('请先选择要分享的文件或文件夹')
      return
    }

    createShareDialogRef.value?.openDialog(createShareContext())
  }

  const setCreateShareDialogRef = (dialogRef?: ShareDialogRef | null) => {
    createShareDialogRef.value = dialogRef?.value ?? null
  }

  return {
    openCreateShareDialog,
    setCreateShareDialogRef,
  }
}
