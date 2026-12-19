import { computed, ref, shallowRef } from 'vue'
import MessageBox from '~/components/messageBox/messageBox'

export interface AdminBatchDeleteOptions {
  title: string
  message: string
}

export const confirmAdminDelete = ({ title, message }: AdminBatchDeleteOptions): Promise<boolean> =>
  MessageBox.confirm(message, title, {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    danger: true,
  })
    .then(() => true)
    .catch(() => false)

export const useAdminBatchDelete = (entityName: string) => {
  const confirmBatchDelete = (count: number) =>
    confirmAdminDelete({
      title: `删除${entityName}`,
      message: `删除选中的 ${count} 条${entityName}？`,
    })

  return { confirmBatchDelete }
}

export interface AdminBatchDeleteFlowOptions<Row> {
  entityName: string
  getSelectionRows: () => Row[]
  deleteRows: (_rows: Row[]) => Promise<unknown>
  reload: () => void
}

export const useAdminBatchDeleteFlow = <Row>({
  entityName,
  getSelectionRows,
  deleteRows,
  reload,
}: AdminBatchDeleteFlowOptions<Row>) => {
  const toast = useToast()
  const { confirmBatchDelete } = useAdminBatchDelete(entityName)

  const batchDelete = () => {
    const rows = getSelectionRows()
    if (rows.length === 0) {
      toast.warning('请至少选择一条数据')
      return
    }
    confirmBatchDelete(rows.length).then((confirmed) => {
      if (!confirmed) return
      deleteRows(rows).then(() => {
        toast.success('删除成功')
        reload()
      })
    })
  }

  return { batchDelete }
}

export interface AdminLogDeleteOptions {
  entityName: string
  pageRows: readonly { id: number }[]
  selectedRows: readonly { id: number }[]
  target: { params: object; all: boolean; total: number } | null
  allowUnfiltered?: boolean
  reload: () => void
  deleteRows: (_data: { ids: number[] }) => Promise<unknown>
  deleteQuery: (_params: object, _all: boolean) => Promise<unknown>
}

export const useAdminLogDelete = (props: AdminLogDeleteOptions) => {
  const toast = useToast()
  const visible = ref(false)
  const deleting = ref(false)
  const scope = ref<'page' | 'query'>('page')
  const selection = computed(() => {
    const { target, pageRows, selectedRows } = props
    if (!target || !selectedRows.length) return null
    const pageIds = new Set(pageRows.map((row) => row.id))
    const ids = selectedRows.map((row) => row.id)
    if (new Set(ids).size !== ids.length || !ids.every((id) => pageIds.has(id))) return null
    const canExpand =
      ids.length === pageRows.length &&
      target.total > ids.length &&
      (!target.all || !!props.allowUnfiltered)
    return { ids, target, canExpand }
  })

  // 弹窗只展示打开时的范围。筛选、翻页或勾选变化后，旧确认不能用于新结果。
  const pending = shallowRef<typeof selection.value>(null)
  const open = () => {
    if (deleting.value || !selection.value) return
    pending.value = selection.value
    scope.value = 'page'
    visible.value = true
  }

  const confirm = async () => {
    const snapshot = pending.value
    if (!visible.value || !snapshot || deleting.value) return
    visible.value = false
    if (snapshot !== selection.value || (scope.value === 'query' && !snapshot.canExpand)) {
      toast.warning('查询结果或所选记录已变化，请重新确认')
      return
    }
    deleting.value = true
    try {
      if (scope.value === 'query') {
        await props.deleteQuery(snapshot.target.params, snapshot.target.all)
      } else {
        await props.deleteRows({ ids: snapshot.ids })
      }
      toast.success('删除成功')
      // 取消勾选会卸载操作栏，删除成功后仍需刷新所属列表。
      props.reload()
    } finally {
      deleting.value = false
    }
  }

  return { selection, pending, scope, visible, deleting, open, confirm }
}
