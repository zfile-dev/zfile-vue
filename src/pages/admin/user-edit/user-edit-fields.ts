import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'

export const USER_ROW_FIELDS = {
  enable: ['enable'],
  username: ['username'],
  nickname: ['nickname'],
  email: ['email', 'emailVerified'],
  loginPolicy: ['loginPolicy'],
  password: ['password'],
  defaults: ['defaultPermissions'],
} as const

export type UserRowName = keyof typeof USER_ROW_FIELDS

export const USER_SECTION_ROWS: Record<string, readonly UserRowName[]> = {
  'user-edit-account': ['enable', 'username', 'nickname', 'email', 'loginPolicy', 'password'],
  'user-edit-defaults': ['defaults'],
}

const fieldContext = defineSettingFieldContext<UserRowName>('userEditFieldChanges')

export const provideUserEditFieldChanges = fieldContext.provide
