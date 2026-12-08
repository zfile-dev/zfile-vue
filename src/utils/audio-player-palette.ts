import type { AudioPalette } from '~/types/audio-player-appearance'

export const audioDayPalette: AudioPalette = {
  bg: '#ffffff',
  bgImage: 'radial-gradient(ellipse at 24% 40%, var(--zf-audio-glow), transparent 68%)',
  surface: '#ffffff',
  ink: '#18181b',
  muted: '#6b6e75',
  accent: '#409eff',
  accentText: '#2563eb',
  lyricHighlight: '#2563eb',
  lyricInactive: 'rgb(24 24 27 / 0.32)',
  onAccent: '#ffffff',
  line: '#e4e7ed',
  hover: '#f1f5f9',
  selection: '#ecf5ff',
  glow: 'rgb(64 158 255 / 0.045)',
  dockBg: '#ffffff',
  dockSurface: '#ffffff',
  dockBorder: '#dcdfe6',
  dockShadow: '0 2px 6px -1px rgb(15 23 42 / 0.05), 0 12px 28px -8px rgb(15 23 42 / 0.11)',
  popoverShadow: '0 8px 24px rgb(15 23 42 / 0.1)',
}

export const audioNightPalette: AudioPalette = {
  bg: '#0a0a0a',
  bgImage: 'radial-gradient(ellipse at 24% 40%, var(--zf-audio-glow), transparent 68%)',
  surface: '#18181a',
  ink: '#f4f4f5',
  muted: '#909399',
  accent: '#2563eb',
  accentText: '#60a5fa',
  lyricHighlight: '#60a5fa',
  lyricInactive: 'rgb(255 255 255 / 0.3)',
  onAccent: '#eff6ff',
  line: '#2b2b2e',
  hover: '#262626',
  selection: 'rgb(37 99 235 / 0.18)',
  glow: 'rgb(37 99 235 / 0.1)',
  dockBg: '#141414',
  dockSurface: '#1a1a1c',
  dockBorder: '#303033',
  dockShadow: '0 1px 2px rgb(0 0 0 / 0.55), 0 14px 32px -6px rgb(0 0 0 / 0.72)',
  popoverShadow: '0 10px 28px rgb(0 0 0 / 0.55)',
}

interface ColorBucket {
  count: number
  score: number
  red: number
  green: number
  blue: number
}

function rgbToHsl(red: number, green: number, blue: number): [number, number, number] {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const l = (max + min) / 2
  let h = 0
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta + (g < b ? 6 : 0)) * 60
    else if (max === g) h = ((b - r) / delta + 2) * 60
    else h = ((r - g) / delta + 4) * 60
  }
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1))
  return [h, s, l]
}

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360
  return diff > 180 ? 360 - diff : diff
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function extractAudioPalette(pixels: Uint8ClampedArray): AudioPalette {
  if (pixels.length === 0 || pixels.length % 4 !== 0) {
    throw new Error('封面像素数据无效')
  }
  const buckets = new Map<number, ColorBucket>()
  let total = 0
  let redTotal = 0
  let greenTotal = 0
  let blueTotal = 0

  for (let offset = 0; offset < pixels.length; offset += 4) {
    if (pixels[offset + 3] < 128) continue
    const red = pixels[offset]
    const green = pixels[offset + 1]
    const blue = pixels[offset + 2]
    total += 1
    redTotal += red
    greenTotal += green
    blueTotal += blue

    const [, saturation, lightness] = rgbToHsl(red, green, blue)
    if (lightness < 0.08 || lightness > 0.92) continue

    const lightnessWeight = 1 - Math.abs(lightness - 0.48) * 1.1
    const vibrantWeight = (1 + saturation * 4.5) * Math.max(0.25, lightnessWeight)
    const key = (red >> 4) * 256 + (green >> 4) * 16 + (blue >> 4)
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = { count: 0, score: 0, red: 0, green: 0, blue: 0 }
      buckets.set(key, bucket)
    }
    bucket.count += 1
    bucket.score += vibrantWeight
    bucket.red += red
    bucket.green += green
    bucket.blue += blue
  }

  if (total === 0) throw new Error('封面没有可见像素')

  const candidates = Array.from(buckets.values())
    .map((bucket) => {
      const avgR = bucket.red / bucket.count
      const avgG = bucket.green / bucket.count
      const avgB = bucket.blue / bucket.count
      const [h, s, l] = rgbToHsl(avgR, avgG, avgB)
      return { h, s, l, score: bucket.score, count: bucket.count }
    })
    .sort((a, b) => b.score - a.score)

  const fallback = rgbToHsl(redTotal / total, greenTotal / total, blueTotal / total)
  const primary = candidates[0] ?? {
    h: fallback[0],
    s: fallback[1],
    l: fallback[2],
    score: 1,
    count: total,
  }

  const secondaryCandidate = candidates.find((item) => {
    const dist = hueDistance(item.h, primary.h)
    return dist >= 22 && dist <= 105 && item.count >= Math.max(2, total * 0.02)
  })

  const h1 = Math.round(primary.h) % 360
  const h2 = secondaryCandidate ? Math.round(secondaryCandidate.h) % 360 : (h1 + 332) % 360

  const isLowSaturation = primary.s < 0.16
  const s1 = isLowSaturation
    ? Math.round(clamp(primary.s * 110, 10, 22))
    : Math.round(clamp(primary.s * 68, 24, 52))
  const s2 = secondaryCandidate
    ? Math.round(clamp(secondaryCandidate.s * 58, 16, 46))
    : Math.round(clamp(s1 * 0.78, 10, 38))
  const sEnd = Math.max(8, Math.round(s2 * 0.62))

  const bgFrom = `hsl(${h1} ${s1}% 22%)`
  const bgMid = `hsl(${h2} ${s2}% 13%)`
  const bgTo = `hsl(${h2} ${sEnd}% 7%)`
  const accentSat = isLowSaturation
    ? Math.round(clamp(s1 * 1.4, 16, 30))
    : Math.round(clamp(primary.s * 76, 42, 72))
  const accentLight = isLowSaturation ? 82 : 76

  return {
    bg: bgMid,
    bgImage: `radial-gradient(circle at 26% 45%, rgb(255 255 255 / 0.08), transparent 58%), linear-gradient(135deg, ${bgFrom}, ${bgMid} 55%, ${bgTo})`,
    surface: `hsl(${h2} ${Math.round(s2 * 0.78)}% 14%)`,
    ink: '#f8fafc',
    muted: `hsl(${h1} ${Math.min(18, s1)}% 72%)`,
    accent: `hsl(${h1} ${accentSat}% ${accentLight}%)`,
    accentText: `hsl(${h1} ${accentSat}% ${Math.min(86, accentLight + 4)}%)`,
    lyricHighlight: '#ffffff',
    lyricInactive: 'rgb(255 255 255 / 0.34)',
    onAccent: `hsl(${h1} 22% 14%)`,
    line: 'rgb(255 255 255 / 0.12)',
    hover: 'rgb(255 255 255 / 0.09)',
    selection: `hsl(${h1} ${Math.min(48, s1 + 8)}% 56% / 0.22)`,
    glow: 'rgb(255 255 255 / 0.08)',
    dockBg: `hsl(${h2} ${Math.round(s2 * 0.85)}% 9% / 0.86)`,
    dockSurface: `hsl(${h2} ${Math.round(s2 * 0.85)}% 13%)`,
    dockBorder: 'rgb(255 255 255 / 0.14)',
    dockShadow: '0 12px 35px rgb(0 0 0 / 0.45)',
    popoverShadow: '0 12px 32px rgb(0 0 0 / 0.48)',
  }
}
