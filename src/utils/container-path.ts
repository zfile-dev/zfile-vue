import type { CriticalPathItem, MountItem } from '~/api/admin/admin-system'
import type { DockerMountInfo } from '~/api/admin/admin-monitor'
import { normalizeAbsolutePath } from '~/utils'

const ENGINE_SOCKET_PATHS: readonly string[] = ['/var/run/docker.sock', '/run/podman/podman.sock']

export const isPathUnderMount = (targetPath: string, mountPath: string): boolean => {
  if (!targetPath || !mountPath) {
    return false
  }
  const normalizedTarget = normalizePath(targetPath)
  const normalizedMount = normalizePath(mountPath)
  if (normalizedTarget === normalizedMount) {
    return true
  }
  return normalizedTarget.startsWith(normalizedMount + '/')
}

export const findMatchingMount = (
  targetPath: string,
  mounts: MountItem[] | undefined | null
): MountItem | undefined => {
  if (!targetPath || !mounts || mounts.length === 0) {
    return undefined
  }
  let matched: MountItem | undefined
  for (const mount of mounts) {
    if (isPathUnderMount(targetPath, mount.path)) {
      if (!matched || mount.path.length > matched.path.length) {
        matched = mount
      }
    }
  }
  return matched
}

/** 候选目录保留只读挂载，排除引擎 socket 以及与应用关键路径互相包含的挂载。 */
export const filterSelectableMounts = (
  bindMounts: MountItem[] | undefined | null,
  criticalPaths: CriticalPathItem[] | undefined | null
): MountItem[] => {
  if (!bindMounts || bindMounts.length === 0) {
    return []
  }
  const criticalContainerPaths = (criticalPaths ?? [])
    .map((item) => item.containerPath)
    .filter((path): path is string => !!path && !!path.trim())

  return bindMounts.filter((mount) => {
    if (!mount.path) {
      return false
    }
    const normalizedMountPath = normalizePath(mount.path)
    if (ENGINE_SOCKET_PATHS.includes(normalizedMountPath)) {
      return false
    }
    const overlapsCriticalPath = criticalContainerPaths.some(
      (criticalPath) =>
        isPathUnderMount(mount.path, criticalPath) || isPathUnderMount(criticalPath, mount.path)
    )
    return !overlapsCriticalPath
  })
}

export const findDockerMountSource = (
  containerPath: string,
  dockerMounts: DockerMountInfo[] | undefined | null
): string | undefined => {
  const target = normalizePath(containerPath)
  if (!target || !dockerMounts) {
    return undefined
  }
  const matched = dockerMounts.find(
    (mount) => !!mount.destination && normalizePath(mount.destination) === target
  )
  return matched?.source || undefined
}

export const toHostPath = (
  targetPath: string,
  mountPath: string,
  mountHostPath: string
): string => {
  const subPath = normalizePath(targetPath)
    .slice(normalizePath(mountPath).length)
    .replace(/^\/+/, '')
  if (!subPath) {
    return mountHostPath
  }
  const windowsHost = mountHostPath.includes('\\') && !mountHostPath.includes('/')
  const separator = windowsHost ? '\\' : '/'
  const base = mountHostPath.replace(/[\\/]+$/, '')
  return `${base}${separator}${windowsHost ? subPath.replace(/\//g, '\\') : subPath}`
}

const normalizePath = (input: string): string => {
  const trimmed = (input || '').trim()
  if (/^[a-zA-Z]:/.test(trimmed)) {
    return trimmed
  }
  return normalizeAbsolutePath(trimmed, { emptyAs: '' })
}
