import { formatPathForDisplay } from '~/utils/models/path'

export const fileSearchScopes = [
  { value: 'search_current_folder', label: '当前目录', description: '仅搜索当前文件夹' },
  {
    value: 'search_current_folder_and_child',
    label: '含子目录',
    description: '搜索当前文件夹及其子文件夹',
  },
  { value: 'search_all', label: '整个存储源', description: '搜索当前存储源中的全部文件夹' },
]

export const formatFileSearchLocation = (
  storageName: string | undefined,
  mode: string,
  path: string
) =>
  [storageName, mode === 'search_all' ? '' : formatPathForDisplay(path)].filter(Boolean).join(' › ')
