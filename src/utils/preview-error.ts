export function previewHttpError(status: number) {
  const reason =
    status === 401 || status === 403
      ? '请检查访问权限或重新登录'
      : status === 404
        ? '请确认文件仍然存在'
        : '请稍后重试'
  return '文件服务返回 HTTP ' + status + '，' + reason + '。'
}
