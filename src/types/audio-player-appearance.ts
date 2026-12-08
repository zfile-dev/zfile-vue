export type AudioThemeMode = 'night' | 'day' | 'album'
export type AudioRecordStyle = 'vinyl' | 'cover' | 'sleeve'

export interface AudioPalette {
  bg: string
  bgImage: string
  surface: string
  ink: string
  muted: string
  accent: string
  accentText: string
  lyricHighlight: string
  lyricInactive: string
  onAccent: string
  line: string
  hover: string
  selection: string
  glow: string
  dockBg: string
  dockSurface: string
  dockBorder: string
  dockShadow: string
  popoverShadow: string
}
