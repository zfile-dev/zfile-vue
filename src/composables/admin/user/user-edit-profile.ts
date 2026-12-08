import { getExtensionContributions } from '~/extensions/registry'
import type { UserEditProfile, UserEditTarget } from '~/types/extension'

export const resolveUserEditProfile = (user: UserEditTarget): UserEditProfile => {
  for (const describe of getExtensionContributions('userEditProfiles')) {
    const profile = describe(user)
    if (profile) return profile
  }
  return {}
}
