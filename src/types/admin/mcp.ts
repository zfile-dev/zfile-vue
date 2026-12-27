export type McpScope = 'file:read' | 'file:write' | 'admin:read' | 'admin:write'
export type McpTab = 'keys' | 'audit' | 'settings' | 'guide'

export interface McpPolicy {
  access: 'off' | 'all' | 'selected'
  users: number[]
  limit: number
  days: number
  allowWrite: boolean
}

export interface McpAuditConfig {
  mode: 'all' | 'write' | 'off'
  retentionDays: number
}

export interface McpSettings {
  enabled: boolean
  scopes: McpScope[]
  policy: McpPolicy
  audit: McpAuditConfig | null
}

export interface McpConfigUpdate extends McpSettings {
  revision: string
}

export interface McpConfigResult extends McpConfigUpdate {
  endpointPath: string
  forceBackendAddress: string | null
  availableToolCount: number
  unlockedCapabilities: string[]
}

export interface McpCreatedKeyResult {
  id: number
  plainKey: string
  keyMasked: string
}

export interface McpGrant {
  tools: string[]
  operations: string[]
  allStorages: boolean
  storageIds: number[]
}

export interface McpKeySpec {
  name: string
  expiresAt: number
  revision?: number
  grant: McpGrant
}

export interface McpKey extends McpKeySpec {
  id: number
  revision: number
  userId: number
  masked: string
  createdAt: number
  lastUsedAt: number | null
  enabled: boolean
  revoked: boolean
  limited: boolean
  unavailableTools: Record<string, string[]>
}

export interface McpMember {
  id: number
  username: string
  nickname: string | null
  enabled: boolean
}

export interface McpTool {
  name: string
  description: string
  scope: McpScope
  scoped: boolean
  operations: string[]
}

export interface McpWorkspace {
  actorId: number
  enabled: boolean
  endpointPath: string
  forceBackendAddress: string | null
  personalAvailable: boolean
  auditAvailable: boolean
  limit: number
  days: number
  users: McpMember[]
  storages: { id: number; name: string; type: string }[]
  keys: McpKey[]
  tools: McpTool[]
}
