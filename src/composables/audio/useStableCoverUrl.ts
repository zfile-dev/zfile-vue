import { ref, watch } from 'vue'
import useAudioPlayerStore from '~/stores/audio-player'

/** 新曲目的封面尚在解析时沿用上一张，避免面板底色闪烁。 */
export default function useStableCoverUrl() {
  const store = useAudioPlayerStore()
  const stableCoverUrl = ref<string | undefined>(store.currentMetadata?.coverBlobUrl)

  watch(
    [() => store.currentMetadata?.coverBlobUrl, () => store.isMetadataLoading],
    ([coverBlobUrl, loading]) => {
      if (coverBlobUrl) {
        stableCoverUrl.value = coverBlobUrl
        return
      }
      if (loading) return
      stableCoverUrl.value = undefined
    },
    { immediate: true, flush: 'post' }
  )

  return { stableCoverUrl }
}
