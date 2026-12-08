export type OidcDiscoveryResult = {
  issuer: string
  authorizationEndpoint: string
  tokenEndpoint: string
  userInfoEndpoint?: string
  jwksUri: string
}
