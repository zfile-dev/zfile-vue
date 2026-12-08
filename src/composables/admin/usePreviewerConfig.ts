import { computed, ref, type Ref } from 'vue'
import { constant } from '~/constant'
import { sortPreviewersByPriority, splitSuffixList } from '~/utils'

interface PreviewerConfigItem {
  key: string
  name: string
  priority: number
}

interface PreviewerMetadataItem {
  key: string
  settingKey: string | null
  editable: boolean
  defaultSuffixes?: string[]
  fixedSuffixes?: string[]
}

export interface PreviewerOrderItem extends PreviewerConfigItem, PreviewerMetadataItem {}

export interface ConflictResult {
  status: 'shadowed' | 'shadowing' | null
  others: string[]
}

interface ConflictInvolved {
  key: string
  name: string
  priority: number
  isActive: boolean
  editable: boolean
}

interface ConflictSummaryItem {
  suffix: string
  activeName: string
  involved: ConflictInvolved[]
  conflicted: boolean
}

interface ResetPreviewChange {
  name: string
  key: string
  currentSuffixes: string[]
  defaultSuffixes: string[]
}

interface ResetPreview {
  suffixChanges: ResetPreviewChange[]
  priorityChanged: boolean
  currentOrderNames: string[]
  defaultOrderNames: string[]
}

type SiteSettingRecord = Record<string, unknown>

const fileTypeMap = constant.fileTypeMap as Record<string, string[]>
const previewerConfig = constant.previewerConfig as Record<string, PreviewerConfigItem>

export default function usePreviewerConfig(siteSetting: Ref<SiteSettingRecord | null>) {
  // key 必须与 constant/index.ts 的 previewerConfig 保持一致。
  const previewerMetadata: PreviewerMetadataItem[] = [
    {
      key: 'video',
      settingKey: 'customVideoSuffix',
      editable: true,
      defaultSuffixes: fileTypeMap.video,
    },
    {
      key: 'audio',
      settingKey: 'customAudioSuffix',
      editable: true,
      defaultSuffixes: fileTypeMap.audio,
    },
    {
      key: 'image',
      settingKey: 'customImageSuffix',
      editable: true,
      defaultSuffixes: fileTypeMap.image,
    },
    { key: 'pdf', settingKey: null, editable: false, fixedSuffixes: ['pdf'] },
    {
      key: 'text',
      settingKey: 'customTextSuffix',
      editable: true,
      defaultSuffixes: fileTypeMap.text,
    },
    {
      key: 'office',
      settingKey: 'customOfficeSuffix',
      editable: true,
      defaultSuffixes: fileTypeMap.office,
    },
    {
      key: 'three3d',
      settingKey: null,
      editable: false,
      fixedSuffixes: fileTypeMap.three3d,
    },
    {
      key: 'kkfileview',
      settingKey: 'customKkFileViewSuffix',
      editable: true,
      defaultSuffixes: fileTypeMap.kkfileview,
    },
  ]

  const previewerOrder = ref<PreviewerOrderItem[]>([])

  const previewerSettingKeys = [
    ...previewerMetadata.filter((m) => m.settingKey).map((m) => m.settingKey as string),
    'previewerPriority',
  ]
  let previewerSnapshot: Record<string, unknown> = {}

  const capturePreviewerSnapshot = () => {
    previewerSnapshot = {}
    for (const key of previewerSettingKeys) {
      previewerSnapshot[key] = siteSetting.value?.[key] ?? ''
    }
  }

  const isPreviewerDirty = computed(() => {
    if (!siteSetting.value) return false
    return previewerSettingKeys.some(
      (key) => (siteSetting.value?.[key] ?? '') !== (previewerSnapshot[key] ?? '')
    )
  })

  const initPreviewerOrder = () => {
    let baseList: PreviewerOrderItem[] = Object.values(previewerConfig).map((previewer) => {
      const meta = previewerMetadata.find((m) => m.key === previewer.key)
      return {
        ...previewer,
        ...(meta || {}),
      } as PreviewerOrderItem
    })

    if (siteSetting.value?.previewerPriority) {
      try {
        const priorityMap = JSON.parse(String(siteSetting.value.previewerPriority)) as Record<
          string,
          number
        >
        baseList = sortPreviewersByPriority(baseList, priorityMap)
      } catch (e) {
        console.error('Failed to parse previewerPriority', e)
        baseList = sortPreviewersByPriority(baseList)
      }
    } else {
      const defaultOrderKeys = [
        'video',
        'audio',
        'image',
        'pdf',
        'text',
        'office',
        'three3d',
        'kkfileview',
      ]
      baseList.sort((a, b) => {
        return defaultOrderKeys.indexOf(a.key) - defaultOrderKeys.indexOf(b.key)
      })
    }

    previewerOrder.value = baseList
    capturePreviewerSnapshot()
  }

  const updatePreviewerPriority = () => {
    const priorityMap: Record<string, number> = {}
    previewerOrder.value.forEach((item, index) => {
      priorityMap[item.key] = index
    })
    if (siteSetting.value) {
      siteSetting.value.previewerPriority = JSON.stringify(priorityMap)
    }
  }

  const getSuffixes = (key: string): string[] => {
    const meta = previewerMetadata.find((m) => m.key === key)
    if (!meta) return []

    if (!meta.editable) {
      return meta.fixedSuffixes || []
    }

    if (!meta.settingKey) {
      return []
    }

    const val = siteSetting.value?.[meta.settingKey]
    if (val === undefined || val === null || typeof val !== 'string') return []
    return splitSuffixList(val)
  }

  const setSuffixes = (key: string, suffixes: string[]) => {
    const meta = previewerMetadata.find((m) => m.key === key)
    if (meta && meta.editable && meta.settingKey && siteSetting.value) {
      siteSetting.value[meta.settingKey] = suffixes.join(',')
    }
  }

  const resetSuffixes = (key: string) => {
    const meta = previewerMetadata.find((m) => m.key === key)
    if (meta && meta.editable && meta.settingKey && meta.defaultSuffixes && siteSetting.value) {
      siteSetting.value[meta.settingKey] = meta.defaultSuffixes.join(',')
    }
  }

  const resetPriority = () => {
    if (!siteSetting.value) return
    const defaultOrderKeys = [
      'video',
      'audio',
      'image',
      'pdf',
      'text',
      'office',
      'three3d',
      'kkfileview',
    ]
    previewerOrder.value.sort((a, b) => {
      return defaultOrderKeys.indexOf(a.key) - defaultOrderKeys.indexOf(b.key)
    })
    siteSetting.value.previewerPriority = ''
  }

  const resetAllPreviewers = () => {
    if (!siteSetting.value) return
    previewerMetadata.forEach((meta) => {
      if (meta.editable && meta.settingKey && meta.defaultSuffixes) {
        siteSetting.value![meta.settingKey] = meta.defaultSuffixes.join(',')
      }
    })
    resetPriority()
  }

  const getResetPreview = (): ResetPreview => {
    const defaultOrderKeys = [
      'video',
      'audio',
      'image',
      'pdf',
      'text',
      'office',
      'three3d',
      'kkfileview',
    ]

    const suffixChanges: ResetPreviewChange[] = []
    previewerMetadata.forEach((meta) => {
      if (!meta.editable || !meta.settingKey || !meta.defaultSuffixes) return
      const current = getSuffixes(meta.key)
      const defaults = meta.defaultSuffixes
      const defaultSet = new Set(defaults)
      const same = current.length === defaults.length && current.every((s) => defaultSet.has(s))
      if (!same) {
        const config = previewerConfig[meta.key]
        suffixChanges.push({
          name: config?.name || meta.key,
          key: meta.key,
          currentSuffixes: current,
          defaultSuffixes: defaults,
        })
      }
    })

    const currentOrderKeys = previewerOrder.value.map((p) => p.key)
    const priorityChanged = JSON.stringify(currentOrderKeys) !== JSON.stringify(defaultOrderKeys)

    return {
      suffixChanges,
      priorityChanged,
      currentOrderNames: previewerOrder.value.map((p) => p.name),
      defaultOrderNames: defaultOrderKeys.map((key) => previewerConfig[key]?.name || key),
    }
  }

  const checkConflict = (suffix: string, currentKey: string): ConflictResult | null => {
    const currentIndex = previewerOrder.value.findIndex((p) => p.key === currentKey)
    if (currentIndex === -1) return null

    let status: ConflictResult['status'] = null
    const others: string[] = []

    previewerOrder.value.forEach((previewer, index) => {
      if (previewer.key === currentKey) return

      const suffixes = getSuffixes(previewer.key)
      if (suffixes.includes(suffix)) {
        others.push(previewer.name)

        if (index < currentIndex) {
          status = 'shadowed'
        } else if (status !== 'shadowed') {
          status = 'shadowing'
        }
      }
    })

    if (others.length > 0) {
      return { status, others }
    }
    return null
  }

  const conflictSummary = computed<ConflictSummaryItem[]>(() => {
    const suffixMap: Record<string, PreviewerOrderItem[]> = {}
    previewerOrder.value.forEach((previewer) => {
      const suffixes = getSuffixes(previewer.key)
      suffixes.forEach((suffix) => {
        if (!suffixMap[suffix]) suffixMap[suffix] = []
        suffixMap[suffix].push(previewer)
      })
    })

    const result: ConflictSummaryItem[] = []
    for (const [suffix, previewers] of Object.entries(suffixMap)) {
      if (previewers.length > 1) {
        const active = previewers[0]
        result.push({
          suffix,
          activeName: active.name,
          involved: previewers.map((p) => {
            const meta = previewerMetadata.find((m) => m.key === p.key)
            return {
              key: p.key,
              name: p.name,
              priority: previewerOrder.value.findIndex((o) => o.key === p.key) + 1,
              isActive: p.key === active.key,
              editable: !!meta?.editable,
            }
          }),
          conflicted: true,
        })
      }
    }

    return result.sort((a, b) => a.suffix.localeCompare(b.suffix))
  })

  const removeSuffixFromPreviewer = (previewerKey: string, suffix: string) => {
    const meta = previewerMetadata.find((m) => m.key === previewerKey)
    if (!meta?.editable) return false
    const current = getSuffixes(previewerKey)
    if (!current.includes(suffix)) return false
    setSuffixes(
      previewerKey,
      current.filter((s) => s !== suffix)
    )
    return true
  }

  const keepOnlyActiveForSuffix = (suffix: string) => {
    const involved = previewerOrder.value.filter((p) => getSuffixes(p.key).includes(suffix))
    if (involved.length <= 1) return 0
    let removed = 0
    for (let i = 1; i < involved.length; i++) {
      if (removeSuffixFromPreviewer(involved[i].key, suffix)) removed += 1
    }
    return removed
  }

  const keepOnlyActiveForAll = () => {
    const suffixMap: Record<string, string[]> = {}
    previewerOrder.value.forEach((previewer) => {
      getSuffixes(previewer.key).forEach((suffix) => {
        if (!suffixMap[suffix]) suffixMap[suffix] = []
        suffixMap[suffix].push(previewer.key)
      })
    })
    let removed = 0
    Object.entries(suffixMap).forEach(([suffix, keys]) => {
      if (keys.length > 1) removed += keepOnlyActiveForSuffix(suffix)
    })
    return removed
  }

  // 仅在原位置集合内重排涉及的预览器，不动其余项位置
  const reorderInvolvedPreviewers = (oldKeys: string[], newKeys: string[]) => {
    if (oldKeys.length !== newKeys.length) return
    if (oldKeys.every((k, i) => k === newKeys[i])) return

    const positions = oldKeys
      .map((k) => previewerOrder.value.findIndex((p) => p.key === k))
      .filter((idx) => idx !== -1)
      .sort((a, b) => a - b)

    if (positions.length !== newKeys.length) return

    const itemsByKey = new Map(previewerOrder.value.map((p) => [p.key, p]))
    const newOrder = [...previewerOrder.value]
    newKeys.forEach((key, i) => {
      const item = itemsByKey.get(key)
      if (item) newOrder[positions[i]] = item
    })
    previewerOrder.value = newOrder
    updatePreviewerPriority()
  }

  const getSettings = (): SiteSettingRecord =>
    Object.fromEntries(previewerSettingKeys.map((key) => [key, siteSetting.value?.[key]]))

  const applySettings = (settings: SiteSettingRecord, order: PreviewerOrderItem[]) => {
    if (!siteSetting.value) return
    for (const key of previewerSettingKeys) siteSetting.value[key] = settings[key]
    previewerOrder.value = order.map((item) => ({ ...item }))
  }

  return {
    getSettings,
    applySettings,
    previewerOrder,
    initPreviewerOrder,
    updatePreviewerPriority,
    getSuffixes,
    setSuffixes,
    resetSuffixes,
    resetAllPreviewers,
    resetPriority,
    getResetPreview,
    checkConflict,
    conflictSummary,
    isPreviewerDirty,
    removeSuffixFromPreviewer,
    keepOnlyActiveForSuffix,
    keepOnlyActiveForAll,
    reorderInvolvedPreviewers,
  }
}
