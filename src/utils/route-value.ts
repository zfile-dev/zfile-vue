export const normalizeRouteValue = (value: unknown, fallback = ''): string => {
  if (Array.isArray(value)) {
    return value.length > 0 ? String(value[0] || fallback) : fallback
  }
  if (value === undefined || value === null) {
    return fallback
  }
  return String(value)
}
