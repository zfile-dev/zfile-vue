export type AdminUserOption = {
  id: number
  username: string
  nickname: string | null
  email: string | null
  enable: boolean
}

export type AdminUserFilterValue =
  | { kind: 'id'; id: number | string; label: string }
  | { kind: 'keyword'; keyword: string }
  | null
