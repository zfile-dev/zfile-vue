import type { Plugin } from 'vite'

const KATEX_CSS_RE = /[\\/]katex[\\/]dist[\\/]katex(?:\.min)?\.css$/
const LEGACY_FONT_RE =
  /,\s*url\([^)]+\.woff\)\s*format\("woff"\),\s*url\([^)]+\.ttf\)\s*format\("truetype"\)/g

export const KatexWoff2Fonts = (): Plugin => ({
  name: 'zfile-katex-woff2-fonts',
  apply: 'build',
  enforce: 'pre',
  transform(code, id) {
    if (!KATEX_CSS_RE.test(id.split('?')[0])) return
    return { code: code.replace(LEGACY_FONT_RE, ''), map: null }
  },
})
