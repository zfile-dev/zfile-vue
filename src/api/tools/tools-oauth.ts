import axios from '~/http/request'
import type { OAuthApplication, OAuthAuthorization, OAuthTokens } from '~/types/admin/storage-oauth'

export const createOAuthAuthorizationReq = (
  data: OAuthApplication
): Promise<ApiResponse<OAuthAuthorization>> =>
  axios({
    url: '/api/admin/tools/oauth2/authorize',
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })

export const exchangeOAuthTokenReq = (data: {
  type: string
  callbackUrl: string
  state: string
  proxyId?: number
}): Promise<ApiResponse<OAuthTokens>> =>
  axios({
    url: '/api/admin/tools/oauth2/exchange',
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
