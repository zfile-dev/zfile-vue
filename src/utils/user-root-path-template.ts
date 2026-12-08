export const rootPathVariableOptions = [
  { name: 'userId', token: '${userId}', label: '用户 ID' },
  { name: 'username', token: '${username}', label: '用户名' },
  { name: 'year', token: '${year}', label: '年份' },
  { name: 'month', token: '${month}', label: '月份（两位）' },
  { name: 'day', token: '${day}', label: '日期（两位）' },
] as const

export type RootPathVariableName = (typeof rootPathVariableOptions)[number]['name']

const variables = new Set<string>(rootPathVariableOptions.map((option) => option.name))

export const appendRootPathVariable = (path: string, name: RootPathVariableName): string => {
  const base = path || '/'
  return base + (base.endsWith('/') ? '' : '/') + '$' + '{' + name + '}'
}

export const canUseRootPathVariables = (userId: number | null | undefined): boolean => userId === 0

const invalidPath = (path: string) =>
  !path.startsWith('/') ||
  path.includes('\\') ||
  Array.from(path).some((character) => {
    const code = character.charCodeAt(0)
    return code < 32 || (code >= 127 && code <= 159)
  }) ||
  /%[0-9a-f]{2}/i.test(path) ||
  path.split('/').some((segment) => segment === '.' || segment === '..')

export const validateRootPathTemplate = (
  path: string,
  username: string,
  allowVariables: boolean
): string => {
  if (!path || invalidPath(path.trim())) {
    return '根目录必须以 / 开头，不能包含相对路径段、反斜杠、控制字符或 URL 编码'
  }
  if (!allowVariables && path.includes('${')) return '当前用户不支持目录变量'
  let error = ''
  const resolved = path.trim().replace(/\$\{([^{}]*)}/g, (_match, variable: string) => {
    if (!variables.has(variable)) error = `不支持的目录变量：\${${variable}}`
    if (variable !== 'username') return '1'
    if (
      !username?.trim() ||
      username.includes('/') ||
      username.includes('${') ||
      invalidPath('/' + username)
    ) {
      error = '当前用户名不能用于目录变量，请检查路径分隔符、相对路径段及 URL 编码'
    }
    return username
  })
  if (resolved.includes('${')) return '目录变量格式错误，请使用完整的 ${变量名}'
  if (!error && invalidPath(resolved)) error = '变量替换后的根目录不合法'
  return error
}

export const rootPathDateWarning = (path: string, userId: number | null | undefined): string => {
  if (userId !== 0 || !/\$\{(?:year|month|day)}/.test(path)) return ''
  return '日期变量在用户注册时取服务器日期并固化，已有用户的目录不会随日期变化。'
}
