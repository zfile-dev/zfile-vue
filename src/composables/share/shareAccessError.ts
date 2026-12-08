import { getErrorCode, getErrorMessage } from '~/utils/http-error'

export function getShareLinkError(error: unknown) {
  switch (getErrorCode(error)) {
    case '41033':
      return {
        title: '未找到该分享',
        description: '请核对分享码是否完整，再试一次。',
        editCode: true,
      }
    case '41034':
      return {
        title: '分享已过期',
        description: '可联系分享者延长有效期，或使用新的分享码。',
        editCode: false,
      }
    default:
      return null
  }
}

export function describeShareAccessError(error: unknown) {
  return (
    getShareLinkError(error) ?? {
      title: '读取分享失败',
      description: getErrorMessage(error, '请稍后再试。'),
      editCode: true,
    }
  )
}

export type ShareAccessError = ReturnType<typeof describeShareAccessError>
