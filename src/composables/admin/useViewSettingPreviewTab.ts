import { inject, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export default function useViewSettingPreviewTab() {
  const activeTab = inject<Ref<string> | undefined>('viewSettingActiveTab', undefined)
  const router = useRouter()
  const route = useRoute()

  const goToPreviewTab = () => {
    if (activeTab) {
      activeTab.value = 'preview'
    } else {
      router.replace({ query: { ...route.query, tab: 'preview' } })
    }
  }

  return { goToPreviewTab }
}
