export interface ReleaseFeature {
  title: string
  description: string
  action: string
  illustration: 'mount' | 'preview' | 'icons' | 'mcp'
  path: string
  query?: Record<string, string>
  selector: string
  hint: string
}

export interface ReleaseGuide {
  version: string
  features: ReleaseFeature[]
}
