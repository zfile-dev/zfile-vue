import type { ReleaseGuide } from '~/types/admin/release-guide'
import release516 from './5.1.6'

const releases: ReleaseGuide[] = [release516]

function stableVersion(value?: string) {
  return value?.match(/^v?(\d+\.\d+\.\d+)(?:\+[\w.-]+)?$/)?.[1]
}

const compare = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true })

// 只展示已运行的正式版本。安装时的版本和本浏览器已读的版本均不重复提示。
export function releaseGuides(
  current: string,
  baseline?: string,
  seen?: string,
  catalog = releases
) {
  const version = stableVersion(current)
  const installed = stableVersion(baseline)
  const read = stableVersion(seen)
  const available = version
    ? catalog
        .filter((item) => item.features.length && compare(item.version, version) <= 0)
        .sort((a, b) => compare(b.version, a.version))
    : []
  const unread = available.filter(
    (item) =>
      installed &&
      compare(item.version, installed) > 0 &&
      (!read || compare(item.version, read) > 0)
  )
  return { available, unread }
}
