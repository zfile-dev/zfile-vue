import type { McpKey, McpWorkspace, McpTool, McpGrant } from '~/types/admin/mcp'
import { formatLocalDateTime } from '~/utils/models/time'
import { concatPath } from '~/utils/models/path'

export function resolveEndpointAddress(
  config: Pick<McpWorkspace, 'endpointPath' | 'forceBackendAddress'> | null | undefined,
  serverAddress?: string
) {
  if (!config?.endpointPath) return ''
  try {
    const forced = config.forceBackendAddress?.trim()
    const url = forced ? new URL(forced) : new URL(serverAddress || '', window.location.origin)
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    )
      return ''
    return concatPath(url.origin, url.pathname, config.endpointPath)
  } catch {
    return ''
  }
}

export const time = (value?: number | null) =>
  value ? (formatLocalDateTime(value) ?? '') : '尚未调用'
export const expiry = (k: McpKey) => (k.expiresAt ? time(k.expiresAt).slice(0, 10) : '长期有效')
export const keyStates = {
  active: '启用中',
  paused: '已停用',
  limited: '受限制',
  expired: '已过期',
  revoked: '已撤销',
} as const
export const keyState = (k: McpKey, now = Date.now()) =>
  k.revoked
    ? 'revoked'
    : k.expiresAt && k.expiresAt <= now
      ? 'expired'
      : !k.enabled
        ? 'paused'
        : k.limited
          ? 'limited'
          : 'active'
export const live = (k: McpKey, now = Date.now()) =>
  !k.revoked && (!k.expiresAt || k.expiresAt > now)
export const canEditKey = (space: McpWorkspace, key: McpKey, now = Date.now()) =>
  space.enabled && key.userId === space.actorId && live(key, now)
export function memberLabel(space: McpWorkspace, id?: number | null, recordedName?: string | null) {
  const member = space.users.find((u) => u.id === id)
  if (recordedName && recordedName !== member?.username) return recordedName
  if (!member) return id == null ? '未记录' : '用户 ID ' + id
  return member.nickname && member.nickname !== member.username
    ? member.nickname + '（' + member.username + '）'
    : member.username
}
export const unavailableStores = (space: McpWorkspace, grant: McpGrant) => {
  const permitted = new Set(space.storages.map((s) => s.id))
  return grant.allStorages ? [] : grant.storageIds.filter((id) => !permitted.has(id))
}
export const storesLabel = (space: McpWorkspace, grant: McpGrant, full = false) => {
  if (grant.allStorages) return '全部授权存储源'
  if (!grant.storageIds.length) return '无授权'
  if (!full && grant.storageIds.length > 1) return grant.storageIds.length + ' 个存储源'
  return grant.storageIds
    .map((id) => space.storages.find((s) => s.id === id)?.name || '存储源 #' + id)
    .join('、')
}
const titles: Record<string, string> = {
  file_list: '浏览目录',
  file_info: '读取文件信息',
  file_write_text: '写入文本',
  file_read_text: '读取文本',
  file_delete: '删除文件或目录',
  file_share_create: '创建对外分享',
  file_link_create: '生成文件链接',
  file_move: '移动文件',
  file_copy: '复制文件',
  file_rename: '重命名',
  file_upload: '上传文件',
  file_upload_complete: '完成分块上传',
  file_download: '下载文件',
  file_search: '搜索文件',
  user_save: '保存用户资料与授权',
  access_rule_policy_save: '替换访问规则',
  access_rule_copy: '复制访问规则',
  user_copy: '复制用户',
  user_permissions_batch: '批量调整权限',
  user_toggle: '调整用户启用状态',
  config_patch: '修改站点设置',
  share_delete: '删除分享',
  shortlink_delete: '删除短链',
  storage_save: '保存存储源',
  storage_test: '测试存储连接',
  ldap_get: '读取 LDAP 配置',
  ldap_save: '更新 LDAP 配置',
  ldap_test: '测试 LDAP 连接或用户映射',
  sso_directory_sync: '同步选中的组织成员',
  sso_directory_mapping: '更新组织成员映射',
  sso_directory_schedule: '调整定时同步',
  sso_directory_permissions: '更新组织成员授权',
  logs_level_set: '临时调整日志级别',
  system_monitor: '查询系统监控',
  system_diagnostic_run: '执行系统诊断',
  system_diagnostic_status: '查询诊断进度',
  system_overview: '读取系统概况',
  permission_list: '查询权限定义',
  logs_query: '查询日志',
}
export const toolLabel = (space: McpWorkspace, name: string, target?: Record<string, unknown>) => {
  const id = name.replace(/^zfile_/, '')
  if (id === 'user_save' && target?.fields) {
    if (target.id === 1) return '修改管理员资料与授权'
    return target.id ? '修改用户资料与授权' : '创建普通用户'
  }
  if (id === 'file_delete' && typeof target?.deleteItemsCount === 'number') {
    const { deleteItemsCount: total, deleteFolderCount: folders } = target
    if (!total || typeof folders !== 'number') return '删除 ' + total + ' 个条目'
    const files = total - folders
    return (
      '删除 ' +
      [files && files + ' 个文件', folders && folders + ' 个目录'].filter(Boolean).join('和 ')
    )
  }
  if (id === 'file_write_text' && target?.conflictStrategy === 'overwrite') return '覆盖同名文件'
  if (titles[id]) return titles[id]
  const t = space.tools.find((x) => x.name === name)
  return t?.description.split(/[。；，、（(]/)[0] || name
}
export const grantTitle = (space: McpWorkspace, grant: McpGrant) => {
  const tools = space.tools.filter((t) => grant.tools.includes(t.name))
  if (!tools.length) return '无可用工具'
  const scopes = tools.map((t) => t.scope)
  if (scopes.includes('admin:write')) return '后台管理'
  if (scopes.includes('admin:read'))
    return scopes.includes('file:write') ? '自定义权限' : '后台只读'
  if (!scopes.includes('file:write')) return '文件只读'
  return grant.tools.includes('zfile_file_delete') ? '文件读写' : '自定义权限'
}
const category: Record<string, string> = {
  file: '文件管理',
  favorite: '收藏',
  storage: '存储源',
  user: '用户管理',
  permission: '权限模板',
  dircache: '目录缓存',
  access: '访问规则',
  share: '分享',
  shortlink: '短链',
  config: '系统配置',
  system: '系统与诊断',
  logs: '日志',
  sso: '单点登录',
  mail: '邮件服务',
  ldap: 'LDAP',
  thumbnail: '缩略图',
  preview: '预览',
  my: '个人空间',
  visitor: '分享访问',
}
export const groupName = (t: Pick<McpTool, 'name'>) =>
  t.name.startsWith('zfile_sso_directory_') ? '组织同步' : category[t.name.split('_')[1]] || '其他'

const preferredGroups = ['文件管理', '收藏', '存储源', '用户管理', '个人空间']
export function groupTools<T extends Pick<McpTool, 'name'>>(tools: T[]) {
  const groups = new Map<string, T[]>(preferredGroups.map((name) => [name, []]))
  for (const tool of tools) {
    const name = groupName(tool)
    if (!groups.has(name)) groups.set(name, [])
    groups.get(name)!.push(tool)
  }
  return [...groups].filter(([, rows]) => rows.length).map(([name, rows]) => ({ name, rows }))
}

export const operationNames: Record<string, string> = {
  switch: '改变用户或存储源启用状态',
  grant: '全量替换用户的存储授权',
  sensitive: '更改登录安全、站点与预览服务地址、密钥或自定义脚本',
  credentials: '重置其他用户的密码或邮箱',
}
export const scopeName: Record<string, string> = {
  'file:read': '文件只读',
  'file:write': '文件写入',
  'admin:read': '后台只读',
  'admin:write': '后台写入',
}
export const verdicts: Record<string, string> = {
  success: '成功',
  partial: '部分失败',
  denied: '已拦截',
  error: '失败',
}
export function formatTarget(target?: Record<string, unknown>) {
  if (!target) return ''
  const items = target.deleteItems || target.shareEntries
  const path = Array.isArray(items) ? items[0]?.path : undefined
  const top = [
    target.storageKey,
    path,
    target.storageId ? '存储源 #' + target.storageId : '',
    target.sharePath || target.path,
    target.name,
    target.id ? 'ID ' + target.id : '',
    typeof target.source === 'string' ? values.source[target.source] || target.source : '',
    target.section,
    target.scope,
    target.service,
    target.url,
  ].filter(Boolean)
  return (
    top.join(' · ') ||
    Object.keys(target)
      .filter((k) => k.endsWith('Count'))
      .map((k) => String(target[k]) + ' 项')
      .join('、') ||
    '—'
  )
}
const values: Record<string, Record<string, string>> = {
  source: {
    audit: '系统操作审计日志',
    login: '登录日志',
    download: '下载日志',
    runtime: '运行日志',
    loginFailure: '登录失败',
  },
  decision: { allow: '允许', deny: '拒绝' },
  ruleKind: {
    path: '路径规则',
    allow_extensions: '仅允许扩展名',
    deny_extensions: '禁止扩展名',
    deny_name_contains: '禁止文件名关键词',
  },
  capability: { view: '查看', upload: '上传' },
  scopeType: { all: '全部用户', users: '仅指定用户', exclude_users: '排除指定用户' },
  viewMode: { hidden: '仅隐藏', inaccessible: '禁止操作' },
  objectType: { file: '文件', dir: '目录', all: '文件和目录' },
  pathMatchType: { exact: '精确匹配', tree: '包含下级', glob: '通配符' },
  grantMode: { merge: '合并', replace: '全量替换' },
  operation: { ADD: '增加', REPLACE: '替换', REMOVE: '移除' },
}
export function visibleTarget(target: Record<string, unknown>) {
  const valueText = (value: unknown, key = ''): string => {
    if (typeof value === 'boolean') return value ? '是' : '否'
    if (typeof value === 'string') {
      const text = values[key]?.[value]
      return typeof text === 'string' ? text : value
    }
    if (key === 'defaultPermissions' && Array.isArray(value) && !value.length) return '清空'
    if (Array.isArray(value)) return value.map((item) => valueText(item, key)).join('\n')
    if (value && typeof value === 'object') {
      const row = value as Record<string, unknown>
      if (row.name && (key === 'deleteItems' || key === 'shareEntries')) {
        const parent = String(row.path || '').replace(/\/$/, '')
        return (parent ? parent + '/' : '') + row.name + (row.type === 'FOLDER' ? '/' : '')
      }
      return Object.entries(row)
        .filter(([k, v]) => {
          if (!k.endsWith('Count')) return true
          const items = row[k.slice(0, -5)]
          return !Array.isArray(items) || items.length !== v
        })
        .map(([k, v]) => fieldLabel(k) + ' ' + valueText(v, k))
        .join(' · ')
    }
    return String(value)
  }
  const labels: Record<string, string> = {
    defaultPermissions: '默认权限',
    enableAccess: '同时开启访问',
    templateId: '模板 ID',
    applyToRename: '应用于重命名',
    checkPathChildrenOnFolderOperations: '检查下级目录规则',
    checkInaccessibleChildrenOnDelete: '删除时检查受限子项',
    checkUploadChildrenOnMoveRename: '移动或重命名时检查子项上传规则',
    checkUploadChildrenOnCopy: '复制时检查子项上传规则',
    item: '规则条目',
    ruleKind: '规则类型',
    decision: '裁决',
    viewMode: '可见性',
    objectType: '作用对象',
    pathMatchType: '路径匹配方式',
    scopeType: '适用范围',
    priority: '优先级',
    deleteFolder: '删除目录',
    service: '服务',
    onlyOfficeUrl: 'OnlyOffice 地址',
    onlyOfficeCallbackBaseUrl: 'OnlyOffice 回调地址',
    kkFileViewUrl: 'kkFileView 地址',
    frontDomain: '前端地址',
    forceBackendAddress: '强制后端地址',
    storageSourceId: '存储源 ID',
    rootPath: '授权根目录',
    proxyLimitSpeed: '下载限速（KB/s）',
    proxyUploadLimitSpeed: '上传限速（KB/s）',
    toName: '新名称',
    toKey: '新别名',
    toNickname: '新昵称',
    passwordMode: '密码处理',
    templateType: '模板类型',
    recipient: '收件人',
    shareType: '分享类型',
    ttlSeconds: '有效期（秒）',
    maxMemoryMb: '内存上限（MB）',
    refreshIntervalSeconds: '刷新间隔（秒）',
    defaultTtlSeconds: '默认缓存时间（秒）',
    clearOldCache: '清除原缓存',
    thumbnailEnabled: '启用缩略图',
    thumbnailFormats: '缩略图格式',
    userPermissionList: '用户授权',
    userStorageSourceList: '存储授权',
    logger: '记录器',
    durationMinutes: '有效期（分钟）',
    action: '执行动作',
    taskId: '任务 ID',
    runId: '同步任务',
    previewId: '预览 ID',
    enabled: '启用状态',
    hour: '执行小时',
    loginPolicy: '登录策略',
    keys: '所选项目',
    fileKey: '日志文件',
    providerId: '应用 ID',
    departmentIds: '部门',
    usernameField: '用户名字段',
    displayNameField: '昵称字段',
    probeUsername: '测试用户名',
    skipCertificateVerification: '跳过证书校验',
    protocol: '协议',
    serverAddress: '服务器地址',
    preview: '预览',
    download: '下载',
    packageDownload: '打包下载',
    batchDownload: '批量下载',
    storageKey: '存储源',
    storageId: '存储源 ID',
    storageIds: '存储源 ID',
    targetStorageIds: '目标存储源',
    userId: '用户 ID',
    userIds: '用户 ID',
    id: '对象 ID',
    fromId: '源用户 ID',
    toUsername: '新用户名',
    fields: '修改字段',
    enable: '启用状态',
    expireTime: '有效期',
    expireDate: '到期时间',
    permanent: '永久',
    fullPath: '完整路径',
    path: '路径',
    name: '名称',
    nameList: '源名称',
    targetNameList: '目标名称',
    type: '类型',
    newName: '新名称',
    targetPath: '目标路径',
    scope: '范围',
    conflictStrategy: '同名处理',
    permissions: '操作权限',
    permission: '分享权限',
    sharePath: '分享路径',
    shareEntries: '分享条目',
    shareKeys: '分享',
    shareKey: '分享',
    items: '条目',
    rules: '规则',
    grants: '授权',
    paths: '路径',
    section: '配置分组',
    parameters: '驱动参数',
    mountPath: '挂载路径',
    url: '连接地址',
    endPoint: '服务端点',
    endPointScheme: '协议',
    host: '主机',
    port: '端口',
    proxyId: '网络代理 ID',
    username: '用户名',
    password: '密码',
    verifyHostKey: '校验主机密钥',
    requireSigning: '要求签名',
    requireEncryption: '要求加密',
    otherCount: '其他变更数',
    grantMode: '授权更新方式',
    size: '字节数',
    deleteItems: '删除条目',
    operation: '操作',
    characters: '文本字符数',
    ignoreFolderPassword: '忽略文件夹密码',
    mode: '模式',
    level: '日志级别',
    source: '日志类型',
    query: '查询条件',
    page: '页码',
    limit: '条数上限',
    beforeId: '起始记录 ID',
    actorId: '操作人 ID',
    actions: '动作',
    types: '类型',
    result: '结果',
    searchDate: '日期范围',
    downloadType: '下载类型',
    startTime: '开始时间',
    endTime: '结束时间',
    maxBytes: '字节上限',
    maxLines: '行数上限',
    startLine: '起始行',
    async: '异步执行',
    searchMode: '搜索范围',
    waitMillis: '等待毫秒数',
    orderBy: '排序字段',
    orderDirection: '排序方向',
    capability: '能力',
    offset: '偏移量',
  }
  const fieldLabel = (key: string) => {
    if (labels[key]) return labels[key]
    if (!key.endsWith('Count')) return key
    const base = key.slice(0, -5)
    return (labels[base] || base) + '数量'
  }
  return Object.entries(target).map(([key, value]) => {
    const count = target[key + 'Count']
    const omitted = Array.isArray(value) && typeof count === 'number' && count > value.length
    const suffix = omitted ? '\n另有 ' + (count - value.length) + ' 项未展示' : ''
    return {
      key,
      label: fieldLabel(key),
      value: valueText(value, key) + suffix,
    }
  })
}
