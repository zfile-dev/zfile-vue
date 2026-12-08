import { LDAP_USER_TEMPLATE_ID } from '~/constant/user'
import { getExtension, getExtensionContributions } from '~/extensions/registry'
import type { UserListExtension } from '~/types/extension'

export default function useUserListExtension() {
  const extension: UserListExtension = getExtension('userList')?.() ?? {
    systemPermissions: [],
    hiddenUserIds: [LDAP_USER_TEMPLATE_ID],
    load: () => {},
  }
  const securityBadges = getExtensionContributions('userSecurityBadges')
  const hasExtraSecurityBadge = (user: Record<string, unknown>) =>
    securityBadges.some((badge) => badge.visible(user))
  return { ...extension, securityBadges, hasExtraSecurityBadge }
}
