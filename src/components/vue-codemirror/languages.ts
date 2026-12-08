type LanguageFactory = () => unknown
type LanguageModule = { default: LanguageFactory }

const languageAliases: Record<string, string> = {
  bat: 'shell',
  c: 'cpp',
  gitignore: 'plaintext',
  h: 'cpp',
  ini: 'plaintext',
  js: 'javascript',
  kt: 'java',
  less: 'css',
  log: 'plaintext',
  properties: 'plaintext',
  py: 'python',
  rb: 'ruby',
  sass: 'css',
  scss: 'css',
  sh: 'shell',
  text: 'plaintext',
  ts: 'typescript',
  txt: 'plaintext',
  yml: 'yaml',
}

const importers = import.meta.glob('./lang-code/*/index.ts')
const languages: Record<string, () => Promise<LanguageModule>> = {}
Object.keys(importers).forEach((fileName) => {
  const language = fileName.replace('./lang-code/', '').replace('/index.ts', '')
  languages[language] = importers[fileName] as () => Promise<LanguageModule>
})

// plaintext 走「空扩展」而非 null；codemirror Extension 允许空数组，null 会触发 `Cannot read properties of null (reading 'extension')`
languages.plaintext = () => Promise.resolve({ default: () => [] })

export const resolveLanguageName = (language?: string) => {
  const normalizedLanguage = (language || '').toLowerCase()
  if (languages[normalizedLanguage]) {
    return normalizedLanguage
  }
  return languageAliases[normalizedLanguage] || 'plaintext'
}

export default languages
