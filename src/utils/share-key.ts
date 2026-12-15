export function normalizeShareKey(input: string) {
  const raw = input.trim()
  const match = raw.match(/\/share\/([^/?#]+)/)
  if (match) {
    try {
      return decodeURIComponent(match[1])
    } catch {
      return match[1]
    }
  }
  return raw
}
