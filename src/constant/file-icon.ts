const iconModules = import.meta.glob('~/assets/icons/file-type-*.svg', {
  eager: true,
})

const iconFileType: string[] = []
for (const path in iconModules) {
  const match = path.match(/\/file-type-([^/]+)\.svg$/)
  if (match) {
    iconFileType.push(match[1])
  }
}

const iconFileTypeSet = new Set(iconFileType)

export const iconAliasMap: Record<string, string> = {
  yml: 'yaml',
  sass: 'css',
  scss: 'css',
  xlsx: 'xls',
  xlsm: 'xls',
  pptx: 'ppt',
  docx: 'doc',
  wps: 'doc',
  dps: 'ppt',
  et: 'xls',
  ett: 'xls',
  wpt: 'doc',
  odt: 'doc',
  ods: 'xls',
  odp: 'ppt',
  ott: 'doc',
  ots: 'xls',
  otp: 'ppt',
  fodt: 'doc',
  fods: 'xls',
  com: 'exe',
  executable: 'exe',
  text: 'file',
  document: 'file',
  jpeg: 'image',
  htm: 'html',
  mjs: 'js',
  cjs: 'js',
  jsx: 'js',
  mts: 'ts',
  cts: 'ts',
}

export const getFileIconName = (name: string): string | null => {
  if (iconFileTypeSet.has(name)) {
    return name
  }
  const alias = iconAliasMap[name]
  return alias && iconFileTypeSet.has(alias) ? alias : null
}

export { iconFileType }
