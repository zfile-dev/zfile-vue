import { ref } from 'vue'

export const createSearchHistory = (storageKey: string, maxHistory = 10) => {
  const loadFromStorage = (): string[] => {
    try {
      const data = localStorage.getItem(storageKey)
      return data ? JSON.parse(data) : []
    } catch {
      return []
    }
  }

  const history = ref<string[]>(loadFromStorage())

  const persist = () => {
    localStorage.setItem(storageKey, JSON.stringify(history.value))
  }

  const addHistory = (keyword: string) => {
    const trimmed = keyword.trim()
    if (!trimmed) return
    history.value = [trimmed, ...history.value.filter((item) => item !== trimmed)].slice(
      0,
      maxHistory
    )
    persist()
  }

  const removeHistory = (keyword: string) => {
    history.value = history.value.filter((item) => item !== keyword)
    persist()
  }

  const clearHistory = () => {
    history.value = []
    persist()
  }

  return () => ({ history, addHistory, removeHistory, clearHistory })
}
