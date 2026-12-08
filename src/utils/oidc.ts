import { stripTrailingSlash } from '~/utils'

const OIDC_DISCOVERY_PATH = '/.well-known/openid-configuration'

export const buildOidcDiscoveryUrl = (issuer: string) => {
  const normalizedIssuer = stripTrailingSlash(issuer.trim())
  return normalizedIssuer ? `${normalizedIssuer}${OIDC_DISCOVERY_PATH}` : ''
}

export const isValidOidcIssuerUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !!url.hostname && !url.search && !url.hash
  } catch (_error) {
    return false
  }
}
