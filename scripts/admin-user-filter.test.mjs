import { loadModule as load } from './test-module.mjs'
import * as pinyin from 'pinyin-pro'
import assert from 'node:assert/strict'
import test from 'node:test'

const { parseUserFilterInput, userFilterParams, formatUserFilter, userOptionLabel } = await load(
  'utils/admin-user-filter.ts'
)
const { createPinyinMatcher } = await load('composables/usePinyinSelectFilter.ts', {
  'pinyin-pro': pinyin,
})
const plain = (value) => JSON.parse(JSON.stringify(value))

test('自由输入保留纯数字用户名，显式 #ID 才按用户 ID 查询', () => {
  for (const [input, expected] of [
    ['  小张  ', { userKeyword: '小张' }],
    ['123', { userKeyword: '123' }],
    [' #12 ', { userId: '12' }],
    ['#0', { userId: '0' }],
    ['#999999999999999999999', { userId: '999999999999999999999' }],
    ['', {}],
    ['   ', {}],
  ]) {
    assert.deepEqual(plain(userFilterParams(parseUserFilterInput(input))), expected)
  }
})

test('选择用户、改为关键词和清空时只发送当前模式', () => {
  const selected = { kind: 'id', id: 12, label: '张三（alice） #12' }
  assert.deepEqual(plain(userFilterParams(selected)), { userId: 12 })
  assert.deepEqual(plain(userFilterParams(parseUserFilterInput('小张'))), { userKeyword: '小张' })
  assert.deepEqual(plain(userFilterParams(null)), {})
  assert.equal(formatUserFilter(selected), '张三（alice） #12')
  assert.equal(formatUserFilter(parseUserFilterInput(' 张 ')), '包含“张”')
  assert.equal(formatUserFilter(null), '')
})

test('候选标签区分昵称、账号与 ID，同名昵称不重复显示', () => {
  const user = { id: 12, username: 'alice', nickname: '张三' }
  assert.equal(userOptionLabel(user), '张三（alice） #12')
  assert.equal(userOptionLabel({ ...user, nickname: 'alice' }), 'alice #12')
  assert.equal(userOptionLabel({ ...user, nickname: null }), 'alice #12')
})

test('用户候选支持全拼、首字母、原文、邮箱与组合词匹配', async () => {
  const matcher = createPinyinMatcher()
  const label = `${userOptionLabel({ id: 12, username: 'alice', nickname: '张三' })} a@example.com`
  for (const keyword of ['zhangsan', 'ZS', '张', 'alice', 'zs alice', '#12', 'a@example']) {
    assert.equal(await matcher.isMatchKeyword(keyword, label), true, keyword)
  }
  assert.equal(await matcher.isMatchKeyword('不存在', label), false)
  assert.equal(await matcher.isMatchKeyword('zs bob', label), false)
})
