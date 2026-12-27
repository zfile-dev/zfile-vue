export interface FileIconRule {
  inherit?: true
  parent?: string
  light?: string
  builtin?: string
  dark?: string
}

export interface FileIconConfig {
  version: 1
  icons: Record<string, FileIconRule>
  extensions: Record<string, FileIconRule>
}
