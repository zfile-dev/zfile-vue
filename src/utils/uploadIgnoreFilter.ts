/** 忽略规则只匹配文件名，目录路径不参加匹配。 */

function patternToRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${escaped}$`, 'i')
}

export interface IgnoredFileInfo {
  path: string
  rule: string
}

export function parseIgnorePatterns(patterns: string): (filename: string) => string | null {
  if (!patterns || !patterns.trim()) {
    return () => null
  }
  const rules = patterns
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const entries = rules.map((rule) => ({ rule, regex: patternToRegex(rule) }))
  if (entries.length === 0) {
    return () => null
  }
  return (filename: string) => {
    const hit = entries.find((e) => e.regex.test(filename))
    return hit ? hit.rule : null
  }
}

export function filterIgnoredFiles<T extends File>(
  files: T[],
  patterns: string,
  getPath?: (file: T) => string
): [T[], IgnoredFileInfo[]] {
  const matchRule = parseIgnorePatterns(patterns)
  const passed: T[] = []
  const ignored: IgnoredFileInfo[] = []
  for (const file of files) {
    const rule = matchRule(file.name)
    if (rule) {
      ignored.push({ path: getPath ? getPath(file) : file.name, rule })
    } else {
      passed.push(file)
    }
  }
  return [passed, ignored]
}
