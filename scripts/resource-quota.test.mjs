import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import vm from 'node:vm'
import test from 'node:test'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const load = async (path) => {
  const source = await readFile(new URL(`../src/${path}`, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  vm.runInNewContext(outputText, { exports, require, console })
  return exports
}

const { isQuotaReached, buildResourceQuotaNotice, buildQuotaLimitTooltip } =
  await load('utils/resource-quota.ts')

test('配额上限判定覆盖不限制、未达上限、达上限与升级存量超额', () => {
  assert.equal(isQuotaReached(100, null), false)
  assert.equal(isQuotaReached(100, undefined), false)
  assert.equal(isQuotaReached(null, 5), false)
  assert.equal(isQuotaReached(4, 5), false)
  assert.equal(isQuotaReached(5, 5), true)
  assert.equal(isQuotaReached(7, 5), true)
  assert.equal(isQuotaReached(7, 8), false)
  assert.equal(isQuotaReached(8, 8), true)
  assert.equal(isQuotaReached(12, 8), true)
})

test('提示文案区分恰好达上限与存量超额，并明确既有资源不受影响', () => {
  const atLimit = buildResourceQuotaNotice('用户', 5, 5)
  assert.equal(atLimit.title, '已达免费版 5 个用户上限')
  assert.match(atLimit.description, /已有用户可继续正常使用和编辑/)
  assert.match(atLimit.description, /不可继续新增或复制/)

  const overLimit = buildResourceQuotaNotice('存储源', 11, 8)
  assert.equal(overLimit.title, '已超过免费版 8 个存储源上限（当前 11 个）')
  assert.match(overLimit.description, /已有存储源可继续正常使用和编辑/)
  assert.match(overLimit.description, /不可继续新增或复制/)

  assert.equal(
    buildQuotaLimitTooltip('存储源', 8, '复制'),
    '免费版最多支持 8 个存储源，升级 Pro 或 Max 版可继续复制'
  )
})
