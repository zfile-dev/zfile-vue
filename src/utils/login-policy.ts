export function allowsLogin(policy: string | undefined, method: string) {
  return policy == null || policy === 'inherit' || policy.split(',').includes(method)
}

export const localLoginMethods = [
  { value: 'password', label: '密码登录' },
  { value: 'email', label: '邮箱验证码' },
  { value: 'passkey', label: 'Passkey' },
]
