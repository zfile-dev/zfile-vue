const modules = import.meta.glob('/src/assets/icons/storage-*.svg', {
  eager: true,
  import: 'default',
}) as Record<string, string>

export function getStorageIcon(key: string): string | undefined {
  return modules[`/src/assets/icons/storage-${key}.svg`]
}
