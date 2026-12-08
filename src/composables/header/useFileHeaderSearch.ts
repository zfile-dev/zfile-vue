import { computed } from 'vue'
import { getExtension } from '~/extensions/registry'
import type { FileHeaderSearch, FileHeaderSearchContext } from '~/types/extension'

const unavailableSearch: FileHeaderSearch = { searchAvailable: computed(() => false) }

export default function useFileHeaderSearch(context: FileHeaderSearchContext): FileHeaderSearch {
  return getExtension('fileHeaderSearch')?.(context) ?? unavailableSearch
}
