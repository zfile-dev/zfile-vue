export const inIntegerRange = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

export function turnstileErrors(input: {
  enabled: boolean
  site: string
  secret?: string
  configured?: boolean
  clear?: boolean
  verify?: boolean
  token?: string
}) {
  const errors: Partial<
    Record<'turnstileSiteKey' | 'turnstileSecret' | 'turnstileVerify', string>
  > = {}
  if (!input.enabled) return errors
  if (!input.site?.trim()) errors.turnstileSiteKey = '请输入 Site Key。'
  else if (input.site.length > 255) errors.turnstileSiteKey = 'Site Key 不能超过 255 个字符。'
  if (input.clear || (!input.configured && !input.secret?.trim()))
    errors.turnstileSecret = '请输入 Secret Key。'
  else if ((input.secret?.length ?? 0) > 255)
    errors.turnstileSecret = 'Secret Key 不能超过 255 个字符。'
  if (input.verify && !input.token) errors.turnstileVerify = '请先完成验证。'
  else if (input.verify && input.token && input.token.length > 2048)
    errors.turnstileVerify = '验证信息过长，请重新验证。'
  return errors
}
