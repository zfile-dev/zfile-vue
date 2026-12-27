import { getUserOptionsReq } from '~/api/admin/admin-user'
import type { RulePreviewUser, RulePreviewUserOption } from '~/types/admin/rule-preview'

const ANONYMOUS_ID = 2

export default function useRulePreviewUsers() {
  const users = ref<RulePreviewUser[]>([])
  const userId = ref<number>()

  const options = computed<RulePreviewUserOption[]>(() =>
    users.value.map((user) => ({
      id: user.id,
      label: user.id === ANONYMOUS_ID ? '匿名访客' : user.nickname || user.username,
      secondary: user.nickname && user.id !== ANONYMOUS_ID ? user.username : undefined,
    }))
  )

  onMounted(async () => {
    const res = await getUserOptionsReq()
    users.value = res.data.map(({ id, username, nickname }) => ({
      id,
      username,
      nickname: nickname ?? undefined,
    }))
    userId.value = users.value.find((user) => user.id === ANONYMOUS_ID)?.id ?? users.value[0]?.id
  })

  return { users, userId, options }
}
