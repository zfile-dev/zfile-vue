import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(
  new URL('../src/pages/admin/storage-edit/components/oauth-authorization.ts', import.meta.url),
  'utf8'
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
})
const { checkOAuthResult, parseOAuthTokens, validateOAuthTokens } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
)
const session = {
  state: 'zfile-paste.current-session',
  redirectUri: 'http://localhost:18998/onedrive/callback',
  authorizationUrl: 'https://login.example.org/authorize',
}

for (const code of ['8f2d4a613c095b7e2d6c8140a37b952', '6d3a8f90c215b4767e0a193bd5824c6f']) {
  test('百度直接接收纯授权码：' + code.length, () => {
    const result = checkOAuthResult(`  ${code}  `, true)
    assert.equal(result.value, code)
    assert.equal(result.error, '')
    assert.deepEqual(result.checks, [{ label: '格式检查通过', ok: true }])
  })
}
for (const value of [
  'https://example.org/?code=abc',
  '授权码',
  'abc def',
  '••••••',
  '{"code":"abc"}',
]) {
  test('百度拒绝非授权码：' + value, () => {
    assert.equal(
      checkOAuthResult(value, true).error,
      '请复制百度结果页中的授权码，只粘贴字母和数字。'
    )
  })
}
test('URL 同时核对授权码、会话和地址，补齐省略的协议', () => {
  const result = checkOAuthResult(
    'localhost:18998/onedrive/callback?code=abc&state=zfile-paste.current-session',
    false,
    session
  )
  assert.equal(result.error, '')
  assert.equal(result.value, session.redirectUri + '?code=abc&state=' + session.state)
  assert.deepEqual(
    result.checks.map((item) => item.ok),
    [true, true, true]
  )
})
for (const [url, index] of [
  [session.redirectUri + '?code=abc&state=old', 1],
  ['https://other.example.org/onedrive/callback?code=abc&state=' + session.state, 2],
]) {
  test('URL 拒绝不匹配的检查项：' + index, () => {
    const result = checkOAuthResult(url, false, session)
    assert.notEqual(result.error, '')
    assert.equal(result.checks[index].ok, false)
  })
}
test('拒绝重复 code 与被更改的回调 query', () => {
  assert.notEqual(
    checkOAuthResult(
      session.redirectUri + '?code=abc&code=def&state=' + session.state,
      false,
      session
    ).error,
    ''
  )
  assert.notEqual(
    checkOAuthResult(session.redirectUri + '?tenant=two&code=abc&state=' + session.state, false, {
      ...session,
      redirectUri: session.redirectUri + '?tenant=one',
    }).error,
    ''
  )
})
test('缺少会话和用户取消授权给出对应错误', () => {
  assert.match(checkOAuthResult(session.redirectUri + '?code=abc', false).error, /先打开授权页面/)
  assert.equal(
    checkOAuthResult(
      session.redirectUri + '?error=access_denied&state=' + session.state,
      false,
      session
    ).error,
    '授权已取消，请重新打开授权页并同意授权。'
  )
})
test('导入完整令牌包并保留绝对到期秒值', () => {
  assert.deepEqual(
    parseOAuthTokens(
      '{"accessToken":" access ","refreshToken":" refresh ","expiresAt":2100000000}'
    ),
    { accessToken: 'access', refreshToken: 'refresh', expiresIn: 2100000000 }
  )
  assert.equal(
    parseOAuthTokens('{"accessToken":"access","refreshToken":"refresh"}').expiresIn,
    null
  )
})
for (const value of [
  '{}',
  '{"accessToken":"access"}',
  '{"accessToken":"******","refreshToken":"valid"}',
  '{"accessToken":"access","refreshToken":"refresh","expiresAt":-1}',
]) {
  test('拒绝不完整的令牌包：' + value, () => assert.throws(() => parseOAuthTokens(value)))
}
test('分别填写时成对验证，拒绝脱敏占位符', () => {
  assert.equal(validateOAuthTokens('access', 'refresh'), '')
  assert.notEqual(validateOAuthTokens('access', ''), '')
  assert.notEqual(validateOAuthTokens('access', '••••••'), '')
})
