import assert from 'node:assert/strict'
import test from 'node:test'
import { loadModule } from './test-module.mjs'

test('删除单条分享和清理过期、全部分享使用独立路径', async () => {
  const api = loadModule('api/home/share.ts', {
    '~/http/request': { default: (request) => request },
    '~/stores/global-config': { default: () => ({}) },
  })
  for (const key of ['all', 'expired', 'sample']) {
    assert.deepEqual(await api.deleteShareReq(key), {
      url: `/api/share/by-key/${key}`,
      method: 'DELETE',
    })
  }
  assert.equal((await api.deleteAllMySharesReq()).url, '/api/share/cleanup/all')
  assert.equal((await api.deleteExpiredSharesReq()).url, '/api/share/cleanup/expired')
})
