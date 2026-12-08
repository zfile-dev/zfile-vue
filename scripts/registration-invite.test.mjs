import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const source = await readFile(
  new URL('../src/utils/registration-invite.ts', import.meta.url),
  'utf8'
)
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
})
const { isInviteBatchExpired, countAvailableInviteUses, inviteCodeStatus } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
)
const now = new Date(2026, 10, 16, 12).getTime()
const batch = { enabled: true, exhausted: false, expiresAt: null, maxUseCount: 10, usedCount: 3 }
const code = { revoked: false, exhausted: false }

test('邀请码到期边界与后端 expires_at > now 契约一致', () => {
  assert.equal(isInviteBatchExpired({ expiresAt: null }, now), false)
  assert.equal(isInviteBatchExpired({ expiresAt: '2026-11-16 12:00:01' }, now), false)
  assert.equal(isInviteBatchExpired({ expiresAt: '2026-11-16 12:00:00' }, now), true)
  assert.equal(isInviteBatchExpired({ expiresAt: '2026-09-25 00:00:00' }, now), true)
})

test('邀请码剩余次数排除过期、停用和耗尽批次', () => {
  assert.equal(
    countAvailableInviteUses(
      [
        batch,
        { ...batch, expiresAt: '2026-09-25 00:00:00' },
        { ...batch, enabled: false },
        { ...batch, exhausted: true },
        { ...batch, maxUseCount: 6, usedCount: 1, expiresAt: '2026-12-01 00:00:00' },
      ],
      now
    ),
    12
  )
})

test('CSV 有效状态同时考虑邀请码与批次的约束', () => {
  assert.equal(inviteCodeStatus(code, batch, now), '有效')
  assert.equal(
    inviteCodeStatus(code, { ...batch, expiresAt: '2026-09-25 00:00:00' }, now),
    '已过期'
  )
  assert.equal(inviteCodeStatus(code, { ...batch, enabled: false }, now), '批次已停用')
  assert.equal(inviteCodeStatus({ ...code, revoked: true }, batch, now), '已撤销')
  assert.equal(inviteCodeStatus({ ...code, exhausted: true }, batch, now), '已耗尽')
})
