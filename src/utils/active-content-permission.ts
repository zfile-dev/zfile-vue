import MessageBox from '~/components/messageBox/messageBox'

export const UPLOAD_ACTIVE_CONTENT_PERMISSION = 'uploadActiveContent'

export async function confirmActiveContentPermission(
  permissions: string[],
  currentPermissions: string[]
): Promise<boolean> {
  if (
    !permissions.includes(UPLOAD_ACTIVE_CONTENT_PERMISSION) ||
    currentPermissions.includes(UPLOAD_ACTIVE_CONTENT_PERMISSION)
  ) {
    return true
  }
  try {
    await MessageBox.prompt(
      '此权限允许上传 HTML、XHTML、SVG，或将普通文件改为这些类型。开启可执行内容在线预览后，文件中的脚本可在本站域名下执行，盗用访问者登录状态。建议仅授予可信用户。请输入「我确认风险」继续。',
      '授予上传可执行内容权限',
      {
        type: 'warning',
        inputPlaceholder: '我确认风险',
        inputValidator: (value) => value === '我确认风险' || '请输入「我确认风险」',
        confirmButtonText: '确认授予',
        cancelButtonText: '取消',
        closeOnClickModal: false,
      }
    )
    return true
  } catch (error) {
    if (error === 'cancel' || error === 'close') return false
    throw error
  }
}
