// 窄视图保留相似名称中最先出现差异的片段，原名仍用于文件操作和无障碍标签。
export function distinguishFileNames(
  items: readonly { name: string; displayName?: string | null; type: string }[]
) {
  const groups = new Map<string, string[][]>()
  for (const item of items) {
    if (item.type !== 'FILE') continue
    const chars = Array.from(item.displayName || item.name)
    if (chars.length <= 16) continue
    const key = chars.slice(0, 4).join('') + chars.slice(-6).join('')
    const group = groups.get(key) ?? []
    group.push(chars)
    groups.set(key, group)
  }
  const labels = new Map<string, string>()
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const [first] = group
    let difference = 4
    while (
      difference < first.length &&
      group.every((name) => name[difference] === first[difference])
    )
      difference++
    if (difference === first.length && group.every((name) => name.length === difference)) continue
    for (const chars of group) {
      const name = chars.join('')
      const start = Math.max(3, difference - 2)
      const end = Math.min(chars.length, difference + 4)
      const dot = chars.lastIndexOf('.')
      const suffix = dot > 0 && chars.length - dot <= 9 ? dot : chars.length - 3
      const head =
        start === 3
          ? chars.slice(0, end).join('')
          : chars.slice(0, 3).join('') + '…' + chars.slice(start, end).join('')
      labels.set(
        name,
        end < suffix ? head + '…' + chars.slice(suffix).join('') : head + chars.slice(end).join('')
      )
    }
  }
  return labels
}

export function gridFileName(name: string, small: boolean) {
  const chars = Array.from(name)
  const dot = chars.lastIndexOf('.')
  const hasExtension = dot > 0 && chars.length - dot <= 9
  const length = hasExtension ? dot : chars.length
  const keep = small ? 10 : 13
  if (length <= keep) return name
  return chars.slice(0, keep - 4).join('') + '…' + chars.slice(length - 3).join('')
}
