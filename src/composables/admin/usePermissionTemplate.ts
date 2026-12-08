import { computed, ref, type Ref } from 'vue'
import { useToast } from '~/composables/useToast'
import MessageBox from '~/components/messageBox/messageBox'
import useEdition from '~/composables/useEdition'
import { listPermissionTemplateReq } from '~/api/admin/admin-permission-template'
import { confirmActiveContentPermission } from '~/utils/active-content-permission'

export interface PermissionTemplate {
  id: string | number | null
  name: string
  permissions: string[]
}

export function usePermissionTemplate(permissionGroups: Ref<any[]>) {
  const toast = useToast()
  const license = useEdition()

  const permissionMap = computed<Record<string, any>>(() => {
    const map: Record<string, any> = {}
    permissionGroups.value.forEach((g) => g.permissions.forEach((p: any) => (map[p.value] = p)))
    return map
  })
  const allPermissionValues = computed(() =>
    permissionGroups.value.flatMap((g) => g.permissions.map((p: any) => p.value))
  )

  const templates = ref<PermissionTemplate[]>([])
  const loadTemplates = () => {
    return listPermissionTemplateReq().then((res) => {
      templates.value = (res.data || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        permissions: t.permissions || [],
      }))
    })
  }

  const completeDeps = (values: string[]) => {
    const set = new Set(values || [])
    let changed = true
    while (changed) {
      changed = false
      for (const v of [...set]) {
        permissionMap.value[v]?.requires?.forEach((dep: string) => {
          if (!set.has(dep)) {
            set.add(dep)
            changed = true
          }
        })
      }
    }
    return [...set].filter((v) => allPermissionValues.value.includes(v))
  }

  const stripLockedPro = (values: string[]) => {
    if (license.proAuthorized.value) return values
    const removed: string[] = []
    const kept = values.filter((v) => {
      if (permissionMap.value[v]?.pro) {
        removed.push(permissionMap.value[v].name)
        return false
      }
      return true
    })
    if (removed.length > 0) {
      toast.warning(`未获得 Pro 授权，已跳过模板中的 Pro 权限：${removed.join(', ')}`)
    }
    return kept
  }

  const keepGrantablePro = (values: string[], existing: string[] = []) => {
    if (license.proAuthorized.value) return { kept: values, skipped: [] as string[] }
    const skipped: string[] = []
    const kept = values.filter((v) => {
      if (!permissionMap.value[v]?.pro || existing.includes(v)) return true
      skipped.push(permissionMap.value[v].name)
      return false
    })
    return { kept, skipped }
  }

  // 套用模板会覆盖目标集合，补齐依赖并过滤当前授权不可用的 Pro 权限。
  const resolveTemplate = (tpl: PermissionTemplate) => stripLockedPro(completeDeps(tpl.permissions))

  const guardTemplateApply = async (
    tpl: PermissionTemplate,
    overwriteTarget: string | null,
    onConfirm: () => void
  ) => {
    if (!(await confirmActiveContentPermission(resolveTemplate(tpl), []))) return
    if (!overwriteTarget) {
      onConfirm()
      return
    }
    MessageBox.confirm(`确定套用模板「${tpl.name}」？${overwriteTarget}将被覆盖。`, '套用模板', {
      confirmButtonText: '套用',
      cancelButtonText: '取消',
      type: 'warning',
      callback: (action) => {
        if (action === 'confirm') onConfirm()
      },
    })
  }

  return {
    templates,
    loadTemplates,
    completeDeps,
    keepGrantablePro,
    resolveTemplate,
    guardTemplateApply,
  }
}
