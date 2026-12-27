import axios from '~/http/request'
import type {
  McpConfigResult,
  McpConfigUpdate,
  McpCreatedKeyResult,
  McpKeySpec,
  McpWorkspace,
} from '~/types/admin/mcp'

const base = '/api/mcp-console'

export const loadMcpConfigReq = () =>
  axios<McpConfigResult>({ url: '/api/admin/mcp/config', method: 'get' })

export const updateMcpConfigReq = (data: McpConfigUpdate) =>
  axios<void>({ url: '/api/admin/mcp/config', method: 'put', data })

export const loadMcpWorkspaceReq = () => axios<McpWorkspace>({ url: base, method: 'get' })
export const createMcpKeyReq = (data: McpKeySpec) =>
  axios<McpCreatedKeyResult>({ url: base + '/keys', method: 'post', data })
export const editMcpKeyReq = (id: number, data: McpKeySpec | Omit<McpKeySpec, 'grant'>) =>
  axios<void>({ url: base + '/keys/' + id, method: 'put', data })

export const rotateMcpKeyReq = (id: number, revision: number) =>
  axios<McpCreatedKeyResult>({
    url: base + '/keys/' + id + '/rotate?revision=' + revision,
    method: 'post',
  })

export const changeMcpKeyReq = (
  id: number,
  revision: number,
  action: 'enable' | 'disable' | 'revoke'
) =>
  axios<void>({
    url: base + '/keys/' + id + '/state?revision=' + revision + '&action=' + action,
    method: 'post',
  })

export const hasHttpResponse = (err: unknown): boolean =>
  Boolean(
    err &&
    typeof err === 'object' &&
    (('response' in err && (err as { response?: unknown }).response) ||
      ('status' in err && 'data' in err))
  )
