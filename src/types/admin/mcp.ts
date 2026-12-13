export type McpScope = 'file:read' | 'file:write' | 'admin:read' | 'admin:write'

export interface McpConfigUpdate {
  enabled: boolean
  scopes: McpScope[]
}

export interface McpConfigResult extends McpConfigUpdate {
  endpointPath: string
  forceBackendAddress: string | null
  hasKey: boolean
  keyMasked: string | null
  keyCreateTime: string | null
  keyLastUsedTime: string | null
  availableToolCount: number
  unlockedCapabilities: string[]
}

export interface McpCreatedKeyResult {
  plainKey: string
  keyMasked: string
  keyCreateTime: string
}
