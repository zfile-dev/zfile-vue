import { computed } from 'vue'
import { getExtension } from '~/extensions/registry'
import useStorageConfigStore from '~/stores/storage-config'
import type { LicenseState } from '~/types/extension'

const createCommunityLicense = (): LicenseState => {
  const storageConfigStore = useStorageConfigStore()
  return {
    proAuthorized: computed(() => false),
    maxAuthorized: computed(() => false),
    licenseTier: computed(() => 'basic'),
    licenseExpiresAt: computed(() => null),
    licenseMaxUsers: computed(() => storageConfigStore.globalConfig.licenseMaxUsers ?? null),
    licenseMaxStorages: computed(() => storageConfigStore.globalConfig.licenseMaxStorages ?? null),
  }
}

export default function useEdition() {
  const useLicense = getExtension('license')
  return {
    isProEdition: Boolean(useLicense),
    ...(useLicense ? useLicense() : createCommunityLicense()),
  }
}
