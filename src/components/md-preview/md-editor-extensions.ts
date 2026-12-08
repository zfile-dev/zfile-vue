import { config } from 'md-editor-v3'
import mermaidUrl from 'mermaid/dist/mermaid.min.js?url'
import prettierUrl from 'prettier/standalone.js?url'
import prettierMarkdownUrl from 'prettier/plugins/markdown.js?url'

export interface MarkdownExtensionNeeds {
  highlight: boolean
  katex: boolean
  mermaid: boolean
}

const extensionKeys = ['highlight', 'katex', 'mermaid'] as const

const fenceRE = /^ {0,3}(?:`{3,}|~{3,})/m
const mermaidFenceRE = /^ {0,3}(?:`{3,}|~{3,})\s*mermaid\b/im

export const ALL_MARKDOWN_EXTENSIONS: MarkdownExtensionNeeds = {
  highlight: true,
  katex: true,
  mermaid: true,
}

export const detectMarkdownExtensions = (text: string): MarkdownExtensionNeeds => ({
  highlight: fenceRE.test(text),
  katex: text.includes('$'),
  mermaid: mermaidFenceRE.test(text),
})

export const mergeMarkdownExtensions = (
  current: MarkdownExtensionNeeds,
  next: MarkdownExtensionNeeds
): MarkdownExtensionNeeds => ({
  highlight: current.highlight || next.highlight,
  katex: current.katex || next.katex,
  mermaid: current.mermaid || next.mermaid,
})

export const coversMarkdownExtensions = (
  current: MarkdownExtensionNeeds,
  next: MarkdownExtensionNeeds
) => extensionKeys.every((key) => current[key] || !next[key])

config({
  editorExtensions: {
    mermaid: { js: mermaidUrl },
    prettier: { standaloneJs: prettierUrl, parserMarkdownJs: prettierMarkdownUrl },
  },
})

let highlightTask: Promise<void> | undefined
let katexTask: Promise<void> | undefined
let mermaidTask: Promise<void> | undefined
let mermaidInstance: { initialize: (options: Record<string, unknown>) => void } | undefined

const loadGlobalScript = (src: string, name: string) =>
  new Promise<unknown>((resolve, reject) => {
    const loaded = Reflect.get(window, name)
    if (loaded) {
      resolve(loaded)
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => resolve(Reflect.get(window, name))
    script.onerror = () => reject(new Error(`脚本加载失败：${src}`))
    document.head.appendChild(script)
  })

const loadHighlight = () =>
  (highlightTask ??= import('./md-editor-highlight').then(({ default: instance }) => {
    config({ editorExtensions: { highlight: { instance } } })
  }))

const loadKatex = () =>
  (katexTask ??= import('./md-editor-katex').then(({ default: instance }) => {
    config({ editorExtensions: { katex: { instance } } })
  }))

const loadMermaid = () =>
  (mermaidTask ??= loadGlobalScript(mermaidUrl, 'mermaid').then((instance) => {
    mermaidInstance = instance as typeof mermaidInstance
    config({ editorExtensions: { mermaid: { instance } } })
  }))

export const applyMermaidTheme = (dark: boolean) => {
  mermaidInstance?.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'default' })
}

export const loadMarkdownExtensions = async (needs: MarkdownExtensionNeeds) => {
  await Promise.all([
    needs.highlight && loadHighlight(),
    needs.katex && loadKatex(),
    needs.mermaid && loadMermaid(),
  ])
}
