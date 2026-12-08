import type { Ref } from 'vue'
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

  const confirmDeleteByQuery = (total: number, extra = '') =>
    confirmAdminDelete({
      title: `按条件删除${entityName}`,
      message: `删除当前查询条件下的 ${total} 条${entityName}？${extra}`,
    })

  return { confirmBatchDelete, confirmDeleteByQuery }
}

export interface AdminBatchDeleteFlowOptions<Row> {
  entityName: string
  getSelectionRows: () => Row[]
  deleteRows: (_rows: Row[]) => Promise<unknown>
  byQuery?: {
    total: Ref<number>
    request: () => Promise<unknown>
  }
  reload: () => void
}

export const useAdminBatchDeleteFlow = <Row>({
  entityName,
  getSelectionRows,
  deleteRows,
  byQuery,
  reload,
}: AdminBatchDeleteFlowOptions<Row>) => {
  const toast = useToast()
  const { confirmBatchDelete, confirmDeleteByQuery } = useAdminBatchDelete(entityName)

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

  const batchDeleteByQuery = () => {
    if (!byQuery) return
    if (byQuery.total.value === 0) {
      toast.warning(`当前查询条件下没有可删除的${entityName}`)
      return
    }
    confirmDeleteByQuery(byQuery.total.value, '（如数量不对，请先点击查询）').then((confirmed) => {
      if (!confirmed) return
      byQuery.request().then(() => {
        toast.success('删除成功')
        reload()
      })
    })
  }

  return { batchDelete, batchDeleteByQuery }
}
