type CopyItemType = Extract<FileItemType, 'FILE' | 'FOLDER'>

const splitCopyName = (name: string, type: CopyItemType): { stem: string; extension: string } => {
  if (type === 'FOLDER') {
    return { stem: name, extension: '' }
  }

  const extensionIndex = name.lastIndexOf('.')
  if (extensionIndex <= 0) {
    return { stem: name, extension: '' }
  }

  return {
    stem: name.slice(0, extensionIndex),
    extension: name.slice(extensionIndex),
  }
}

export const reserveCopyName = (name: string, type: CopyItemType, reservedNames: Set<string>) => {
  const { stem, extension } = splitCopyName(name, type)
  const numberedStem = stem.match(/^(.*) \((\d+)\)$/)
  const baseStem = numberedStem?.[1] || stem
  let index = numberedStem ? Number(numberedStem[2]) + 1 : 1
  let candidate = `${baseStem} (${index})${extension}`

  while (reservedNames.has(candidate)) {
    index += 1
    candidate = `${baseStem} (${index})${extension}`
  }

  reservedNames.add(candidate)
  return candidate
}
