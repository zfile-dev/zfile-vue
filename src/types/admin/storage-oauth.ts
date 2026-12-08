export interface OAuthApplication {
  type: string
  clientId?: string
  clientSecret?: string
  redirectUri?: string
}

export interface OAuthAuthorization {
  authorizationUrl: string
  state: string
  redirectUri: string
}

export interface OAuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn?: number | null
}

export interface OAuthCredentialResult extends OAuthTokens {
  method: 'exchange' | 'import'
  proxyId?: number
}
