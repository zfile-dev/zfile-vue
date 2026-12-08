import { copyUserReq, checkUsernameDuplicateReq, getUserInfoReq } from '~/api/admin/admin-user'
import createCopyEntityDialog from '~/composables/admin/copy-entity-dialog'
import { confirmActiveContentPermission } from '~/utils/active-content-permission'

interface UserCopyFormData {
  toUsername: string
  toNickname: string
  toPassword: string
  fromId: number | string | null
}

interface UserRow {
  id: number | string
  username?: string
  nickname?: string
}

interface UsernameDuplicateResponse {
  data: boolean
}

const rules = {
  toUsername: [
    { required: true, message: '请输入新用户名' },
    { min: 1, max: 255, message: '长度应在 1 到 255 个字符', trigger: 'blur' },
    {
      validator: (_rule: unknown, value: string, callback: (_error?: Error) => void) => {
        if (value === undefined || value === null || value === '') {
          callback()
          return
        }
        checkUsernameDuplicateReq({ username: value }).then((res: UsernameDuplicateResponse) => {
          if (res.data) {
            callback(new Error('该用户名已存在，请修改。'))
          } else {
            callback()
          }
        })
      },
    },
  ],
  toNickname: [{ required: true, message: '请输入新用户昵称', trigger: 'blur' }],
}

const useCopyDialog = createCopyEntityDialog<UserCopyFormData, UserRow>({
  createForm: () => ({ toUsername: '', toNickname: '', toPassword: '', fromId: null }),
  fill: (form, row) => {
    form.fromId = row.id
    form.toUsername = ''
    form.toNickname = row.nickname || ''
  },
  submit: async (form) => {
    const { data: source } = await getUserInfoReq(form.fromId!)
    const permissions = [
      ...(source.defaultPermissions ?? []),
      ...source.userStorageSourceList.flatMap(
        (item: { permissions: string[] | null }) => item.permissions ?? []
      ),
    ]
    if (!(await confirmActiveContentPermission(permissions, []))) return false
    await copyUserReq(form)
  },
})

export default function useUserCopy() {
  const { formRef: userCopyFormRef, ...dialog } = useCopyDialog()
  return { ...dialog, rules, userCopyFormRef }
}
