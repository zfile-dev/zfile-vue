/** 计分规则须与服务端 PasswordPolicyService.calcStrength 一致。0 表示未设置，1 至 3 表示弱至强。 */
export function getPasswordStrengthLevel(password: string, minLength = 8): number {
  if (!password) {
    return 0
  }
  let score = 0
  if (password.length >= minLength) score += 1
  if (/[A-Za-z]/.test(password) && /\d/.test(password)) score += 1
  if (/[^A-Za-z\d]/.test(password)) score += 1
  return score <= 1 ? 1 : score
}

export const ADMIN_PASSWORD_MAX_LENGTH = 255

export const PASSWORD_STRENGTH_LABELS: Record<number, string> = {
  1: '较弱',
  2: '中等',
  3: '较强',
}

export interface PasswordStrengthItem {
  key: 'length' | 'alnum' | 'symbol'
  label: string
  met: boolean
}

export function getPasswordStrengthItems(password: string, minLength = 8): PasswordStrengthItem[] {
  const pwd = password || ''
  return [
    { key: 'length', label: `长度 ≥ ${minLength}`, met: pwd.length >= minLength },
    { key: 'alnum', label: '含字母与数字', met: /[A-Za-z]/.test(pwd) && /\d/.test(pwd) },
    { key: 'symbol', label: '含符号', met: /[^A-Za-z\d]/.test(pwd) },
  ]
}

/** 空密码交由 required 校验，非空密码先校验长度再校验强度。 */
export function getPasswordRuleError(
  password: string,
  minLevel: number,
  minLength = 8,
  maxLength?: number
): string | null {
  if (!password) {
    return null
  }
  const min = minLength || 8
  if (password.length < min) {
    return `密码长度至少 ${min} 位`
  }
  if (maxLength != null && password.length > maxLength) {
    return `密码长度不能超过 ${maxLength} 位`
  }
  if (minLevel > 0 && getPasswordStrengthLevel(password, minLength) < minLevel) {
    return `密码强度需至少达到「${PASSWORD_STRENGTH_LABELS[minLevel] || ''}」`
  }
  return null
}

export function createPasswordStrengthRule(
  getMinLevel: () => number,
  getMinLength: () => number,
  maxLength?: number
) {
  return {
    validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
      const err = getPasswordRuleError(value, getMinLevel() || 0, getMinLength() || 8, maxLength)
      if (err) {
        callback(new Error(err))
        return
      }
      callback()
    },
    trigger: 'change',
  }
}

export function createConfirmPasswordRule(
  getPassword: () => string,
  trigger: string | string[] = ['change', 'blur']
) {
  return {
    validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
      if (value !== getPassword()) {
        callback(new Error('两次输入的密码不一致'))
        return
      }
      callback()
    },
    trigger,
  }
}
