import { computed, ref } from 'vue'
import { getExtension } from '~/extensions/registry'
import type { FileSearchState } from '~/types/extension'

const idleSearch: FileSearchState = {
  showSearchResult: ref(false),
  searchRunning: computed(() => false),
  searchStopped: computed(() => false),
  searchResultKeyword: ref(''),
  searchResultMode: ref(''),
  searchAction: async () => {},
  resetSearch: () => {},
  suspendSearch: () => {},
}

export default function useFileSearch(): FileSearchState {
  return getExtension('fileSearch')?.() ?? idleSearch
}
