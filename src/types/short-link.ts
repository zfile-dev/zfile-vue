export type ShortLinkItem = {
  id: number
  storageName?: string
  storageType?: { key: string; description: string }
  storageKey?: string
  storageTypeStr?: string
  shortKey: string
  url: string
  createDate?: string
  expireDate?: string | null
  expired?: boolean
  userId?: number
  username?: string
  nickname?: string
  shortLink: string
}
