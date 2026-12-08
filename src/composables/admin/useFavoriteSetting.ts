import { computed, ref } from 'vue'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import { ConfigRefreshError } from '~/api/admin/config-state'
import { loadSiteConfigReq, updateFavoriteSettingReq } from '~/api/admin/admin-setting'
import { useToast } from '~/composables/useToast'

export default function useFavoriteSetting() {
  const toast = useToast()
  const {
    configData: siteConfig,
    saveData: saveFavoriteConfig,
    configLoading,
    reloadConfig,
  } = useAdminConfigPage(loadSiteConfigReq, updateFavoriteSettingReq, undefined, {
    cacheKey: 'admin-config-site',
    successMessage: false,
    afterLoad: (data) => {
      if (data.favoriteEnabled == null) {
        data.favoriteEnabled = true
      }
      return data
    },
  })

  const favoriteEnabled = computed(() => Boolean(siteConfig.value?.favoriteEnabled))
  const favoriteSaving = ref(false)

  const handleFavoriteToggle = async (next: string | number | boolean) => {
    if (
      favoriteSaving.value ||
      !siteConfig.value ||
      Boolean(siteConfig.value.favoriteEnabled) === next
    ) {
      return
    }

    favoriteSaving.value = true
    const oldValue = siteConfig.value.favoriteEnabled
    siteConfig.value.favoriteEnabled = Boolean(next)
    try {
      const saved = await saveFavoriteConfig({ favoriteEnabled: next })
      if (!saved) {
        siteConfig.value.favoriteEnabled = oldValue
        return
      }
      toast.success(next ? '文件收藏已开启' : '文件收藏已关闭')
    } catch (error) {
      if (!(error instanceof ConfigRefreshError)) siteConfig.value.favoriteEnabled = oldValue
    } finally {
      favoriteSaving.value = false
    }
  }

  return {
    siteConfig,
    favoriteEnabled,
    favoriteSaving,
    handleFavoriteToggle,
    configLoading,
    reloadConfig,
  }
}
