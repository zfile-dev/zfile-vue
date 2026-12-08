export type PreviewSortField = 'name' | 'time' | 'size'

export interface PreviewFile {
  name: string
  type: 'FOLDER' | 'FILE'
  time: string
  size: number
  encrypted?: boolean
}

export const previewFolders: PreviewFile[] = [
  { name: '公开文档', type: 'FOLDER', time: '2025-03-20 09:15', size: 0 },
  { name: '私密资料', type: 'FOLDER', time: '2025-06-15 16:30', size: 0, encrypted: true },
]

export const homeFiles: PreviewFile[] = [
  ...previewFolders,
  { name: '季度报告.pdf', type: 'FILE', time: '2025-06-30 14:00', size: 2097152 },
  { name: '会议纪要.docx', type: 'FILE', time: '2025-02-14 11:20', size: 524288 },
]

const fileSeries = [
  ['需求清单', 'xlsx'],
  ['设计评审', 'pdf'],
  ['项目周报', 'docx'],
  ['发布记录', 'md'],
  ['界面截图', 'png'],
  ['演示文稿', 'pptx'],
]
export const browseFiles: PreviewFile[] = [
  ...homeFiles,
  ...Array.from({ length: 1230 }, (_, index): PreviewFile => {
    const [title, extension] = fileSeries[index % fileSeries.length]
    const number = Math.floor(index / fileSeries.length) + 1
    const time = new Date(Date.UTC(2025, 0, 1, 9, index * 137))
    return {
      name: `${title} ${String(number).padStart(3, '0')}.${extension}`,
      type: 'FILE',
      time: time.toISOString().slice(0, 16).replace('T', ' '),
      size: (((index * 137) % 8192) + 1) * 1024,
    }
  }),
]

const names = new Intl.Collator('zh-CN', { numeric: true })
export function sortPreviewFiles(
  files: PreviewFile[],
  field: PreviewSortField,
  descending: boolean,
  folderFirst: boolean
) {
  return [...files].sort((a, b) => {
    if (folderFirst && a.type !== b.type) return a.type === 'FOLDER' ? -1 : 1
    const byField =
      field === 'size' ? a.size - b.size : field === 'time' ? a.time.localeCompare(b.time) : 0
    const result = byField || names.compare(a.name, b.name)
    return descending ? -result : result
  })
}
