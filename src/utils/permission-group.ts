import type { PermissionGroup } from '~/types/admin/permission-group'

export interface GroupedPermissionNames {
  category: string
  label: string
  names: string[]
}

export const groupPermissions = (
  groups: PermissionGroup[],
  permissions: string[] | null | undefined
): GroupedPermissionNames[] => {
  const selected = new Set(permissions || [])
  return groups
    .map((group) => ({
      category: group.category,
      label: group.label,
      names: group.permissions
        .filter((permission) => selected.has(permission.value))
        .map((permission) => permission.name),
    }))
    .filter((group) => group.names.length > 0)
}

interface DependencyGroup {
  permissions: { value: string; requires?: string[] }[]
}

const flattenPermissions = (groups: DependencyGroup[]) => groups.flatMap((g) => g.permissions)

export const collectDependents = (groups: DependencyGroup[], seeds: string[]): Set<string> => {
  const result = new Set(seeds)
  const permissions = flattenPermissions(groups)
  let changed = true
  while (changed) {
    changed = false
    for (const perm of permissions) {
      if (result.has(perm.value)) continue
      if (perm.requires?.some((dep) => result.has(dep))) {
        result.add(perm.value)
        changed = true
      }
    }
  }
  return result
}

export const collectRequirements = (groups: DependencyGroup[], seeds: string[]): Set<string> => {
  const result = new Set(seeds)
  const requiresMap = new Map(flattenPermissions(groups).map((p) => [p.value, p.requires || []]))
  let changed = true
  while (changed) {
    changed = false
    for (const value of [...result]) {
      for (const dep of requiresMap.get(value) || []) {
        if (!result.has(dep)) {
          result.add(dep)
          changed = true
        }
      }
    }
  }
  return result
}
