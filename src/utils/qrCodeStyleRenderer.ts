import { svgToDataUri } from '~/utils/svg-data-uri'

export const qrCodeBaseStyleOrder = ['a1', 'a2', 'sp1', 'aa1', 'ab2'] as const

export const qrCodeBackgroundPresets = [
  {
    key: 'img1',
    renderer: 'rendererImage',
    options: {
      type: 0,
      size: 96,
      opacity: 100,
      posType: 0,
    },
  },
  {
    key: 'img2',
    renderer: 'rendererResImage',
    options: {
      contrast: 0,
      exposure: 0,
      alignType: 1,
      timingType: 1,
    },
  },
] as const

export const qrCodeStyleOrder = [
  ...qrCodeBaseStyleOrder,
  ...qrCodeBackgroundPresets.map((item) => item.key),
]

export type QrCodeStyleKey =
  | (typeof qrCodeBaseStyleOrder)[number]
  | (typeof qrCodeBackgroundPresets)[number]['key']

type QrCodeObject = object

export interface QrCodeRenderers {
  encodeData: (_options: object) => QrCodeObject
  rendererRect: (_qr: QrCodeObject) => string
  rendererRound: (_qr: QrCodeObject) => string
  rendererDSJ: (_qr: QrCodeObject) => string
  rendererLine: (_qr: QrCodeObject) => string
  rendererFuncB: (_qr: QrCodeObject) => string
  rendererImage: (_qr: QrCodeObject, _options?: Record<string, unknown>) => string
  rendererResImage: (_qr: QrCodeObject, _options?: Record<string, unknown>) => Promise<string>
}

let qrCodeStyleRendererPromise: Promise<QrCodeRenderers> | null = null

const generateQrCode = (
  opts: { text: string; correctLevel: number; isSpace: boolean },
  renderer: (_qr: QrCodeObject) => string,
  renderers: QrCodeRenderers
) => {
  const qrCode = renderers.encodeData(opts)
  return svgToDataUri(renderer(qrCode))
}

export const loadQrCodeRenderers = async (): Promise<QrCodeRenderers> => {
  if (!qrCodeStyleRendererPromise) {
    qrCodeStyleRendererPromise = import('beautify-qrcode').then((mod) => {
      const modAny = mod as unknown as Record<string, unknown>
      return {
        encodeData: mod.encodeData,
        rendererRect: mod.rendererRect,
        rendererRound: mod.rendererRound,
        rendererDSJ: mod.rendererDSJ,
        rendererLine: mod.rendererLine,
        rendererFuncB: mod.rendererFuncB,
        rendererImage: modAny.rendererImage as (
          _qr: QrCodeObject,
          _options?: Record<string, unknown>
        ) => string,
        rendererResImage: modAny.rendererResImage as (
          _qr: QrCodeObject,
          _options?: Record<string, unknown>
        ) => Promise<string>,
      }
    })
  }

  return qrCodeStyleRendererPromise
}

export const buildBaseQrCodeStyles = (
  opts: { text: string; correctLevel: number; isSpace: boolean },
  renderers: QrCodeRenderers
) => {
  return {
    a1: generateQrCode(opts, renderers.rendererRect, renderers),
    a2: generateQrCode(opts, renderers.rendererRound, renderers),
    sp1: generateQrCode(opts, renderers.rendererDSJ, renderers),
    aa1: generateQrCode(opts, renderers.rendererLine, renderers),
    ab2: generateQrCode(opts, renderers.rendererFuncB, renderers),
  }
}

export const buildBackgroundQrCodeStyles = async (
  opts: { text: string; correctLevel: number; isSpace: boolean },
  renderers: QrCodeRenderers,
  backgroundImage: string
) => {
  if (!backgroundImage) return {}

  const qrCode = renderers.encodeData(opts)
  const entries = await Promise.all(
    qrCodeBackgroundPresets.map(async (preset) => {
      try {
        const svgText =
          preset.renderer === 'rendererImage'
            ? renderers.rendererImage(qrCode, {
                ...preset.options,
                backgroudImage: backgroundImage,
              })
            : await renderers.rendererResImage(qrCode, {
                ...preset.options,
                backgroudImage: backgroundImage,
              })

        return [preset.key, svgToDataUri(svgText)] as const
      } catch (error) {
        console.error(`[QrCode] 背景图样式 ${preset.key} 生成失败`, error)
        return null
      }
    })
  )

  const backgroundStyles: Record<string, string> = {}
  for (const entry of entries) {
    if (!entry) continue
    backgroundStyles[entry[0]] = entry[1]
  }

  return backgroundStyles
}

export const buildAllQrCodeStyles = async (
  opts: { text: string; correctLevel: number; isSpace: boolean },
  backgroundImage: string
) => {
  const renderers = await loadQrCodeRenderers()
  const baseStyles = buildBaseQrCodeStyles(opts, renderers)
  const backgroundStyles = await buildBackgroundQrCodeStyles(opts, renderers, backgroundImage)
  return {
    ...baseStyles,
    ...backgroundStyles,
  }
}
