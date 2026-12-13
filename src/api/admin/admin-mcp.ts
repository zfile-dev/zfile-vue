import axios from '~/http/request'
import type { McpConfigResult, McpConfigUpdate, McpCreatedKeyResult } from '~/types/admin/mcp'

export const loadMcpConfigReq = () =>
  axios<McpConfigResult>({ url: '/api/admin/mcp/config', method: 'get' })

export const updateMcpConfigReq = ({ enabled, scopes }: McpConfigUpdate) =>
  axios<void>({ url: '/api/admin/mcp/config', method: 'put', data: { enabled, scopes } })

export const createMcpKeyReq = () =>
  axios<McpCreatedKeyResult>({ url: '/api/admin/mcp/key', method: 'post' })

export const deleteMcpKeyReq = () => axios<void>({ url: '/api/admin/mcp/key', method: 'delete' })

export const hasHttpResponse = (err: unknown): boolean =>
  Boolean(
    err &&
    typeof err === 'object' &&
    (('response' in err && (err as { response?: unknown }).response) ||
      ('status' in err && 'data' in err))
  )
