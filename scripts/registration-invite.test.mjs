import assert from 'node:assert/strict'
import test from 'node:test'
import { effectScope, ref } from 'vue'
import { deferred } from './deferred.mjs'
import { loadModule } from './test-module.mjs'

const serverTime = loadModule('utils/server-time.ts', {
  './models/time': loadModule('utils/models/time.ts'),
})
const { isInviteBatchExpired, countAvailableInviteUses, inviteCodeStatus } = loadModule(
  '../src/utils/registration-invite.ts',
  { './server-time': serverTime }
)
const now = Date.parse('2026-11-16T04:00:00Z')
const batch = {
  enabled: true,
  exhausted: false,
  expiresAt: null,
  maxUseCount: 10,
  usedCount: 3,
  remainingUses: 7,
}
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
        { ...batch, remainingUses: 5, expiresAt: '2026-12-01 00:00:00' },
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

test('邀请码余量只计算尚可使用的次数，保留撤销前的使用记录', () => {
  assert.equal(countAvailableInviteUses([{ ...batch, remainingUses: 0 }], now), 0)
  assert.equal(countAvailableInviteUses([{ ...batch, remainingUses: 4 }], now), 4)
})

test('固定时刻跨日按 GMT+8 传输，客户端时区不影响过期判断', () => {
  const instant = new Date('2026-11-16T16:05:06Z')
  assert.equal(serverTime.formatServerTime(instant), '2026-11-17 00:05:06')
  assert.equal(serverTime.parseServerTime('2026-11-17 00:05:06'), instant.getTime())
  const local = serverTime.serverTimeToLocal('2026-11-17 00:05:06')
  assert.equal(Date.parse(local.replace(' ', 'T')), instant.getTime())
})

const { useInviteRows } = loadModule('components/admin/registration/useInviteRows.ts', {
  '~/utils/http-error': loadModule('utils/http-error.ts'),
})

function inviteDetails(t) {
  const selected = ref()
  const pending = []
  const scope = effectScope()
  t.after(() => scope.stop())
  const state = scope.run(() =>
    useInviteRows(
      () => selected.value,
      (id) => {
        const request = deferred()
        pending.push({ id, ...request })
        return request.promise
      }
    )
  )
  return { selected, pending, ...state }
}

test('快速切换邀请码批次时，先返回的新数据不会被旧批次覆盖', async (t) => {
  const { selected, pending, loading, rows } = inviteDetails(t)
  selected.value = 1
  selected.value = undefined
  selected.value = 2
  assert.deepEqual(
    pending.map((r) => r.id),
    [1, 2]
  )
  pending[1].resolve({ data: [{ batchId: 2 }] })
  await pending[1].promise
  pending[0].resolve({ data: [{ batchId: 1 }] })
  await pending[0].promise
  assert.deepEqual(rows.value, [{ batchId: 2 }])
  assert.equal(loading.value, false)
})

test('关闭重开相同明细，旧请求失败不能结束新请求的加载状态', async (t) => {
  const { selected, pending, loading, rows } = inviteDetails(t)
  selected.value = 1
  selected.value = undefined
  assert.equal(loading.value, false)
  selected.value = 1
  pending[0].reject(new Error('旧请求失败'))
  await assert.rejects(pending[0].promise)
  assert.equal(loading.value, true)
  pending[1].resolve({ data: [{ id: 9 }] })
  await pending[1].promise
  assert.equal(loading.value, false)
  assert.deepEqual(rows.value, [{ id: 9 }])
  selected.value = undefined
  assert.deepEqual(rows.value, [])
})

test('邀请码明细读取失败时能重试当前批次，切换后不保留之前的错误', async (t) => {
  const { selected, pending, loading, rows, loadError, retry } = inviteDetails(t)
  selected.value = 1
  pending[0].reject(new Error('读取失败'))
  await assert.rejects(pending[0].promise)
  assert.equal(loadError.value, '读取失败')
  retry()
  retry()
  assert.equal(pending.length, 2)
  assert.equal(pending[1].id, 1)
  assert.equal(loading.value, true)
  pending[1].resolve({ data: [{ id: 9 }] })
  await pending[1].promise
  assert.equal(loadError.value, '')
  assert.deepEqual(rows.value, [{ id: 9 }])
  selected.value = 2
  pending[2].reject(new Error('读取失败'))
  await assert.rejects(pending[2].promise)
  selected.value = undefined
  assert.equal(loadError.value, '')
  assert.deepEqual(rows.value, [])
})
