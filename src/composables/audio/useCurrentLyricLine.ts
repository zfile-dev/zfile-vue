import { computed } from 'vue'
import useAudioPlayerStore from '~/stores/audio-player'

function binarySearchLine<T extends { time: number }>(lines: T[], time: number): number {
  let lo = 0
  let hi = lines.length - 1
  let result = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].time <= time) {
      result = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return result
}

export default function useCurrentLyricLine() {
  const store = useAudioPlayerStore()

  const activeIndex = computed(() => {
    const lyrics = store.currentLyrics
    if (!lyrics || !lyrics.synced || lyrics.lines.length === 0) return -1
    return binarySearchLine(lyrics.lines, store.currentTime)
  })

  return { activeIndex }
}
