export interface MarkdownResourceContext {
  filePath: string
  loadUrl: (path: string) => Promise<string>
}
