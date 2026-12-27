import { describe, expect, it } from 'vitest'
import { releaseGuides } from '../src/features/whats-new'
import release516 from '../src/features/whats-new/5.1.6'

describe('后台版本引导', () => {
  it('旧站首次进入 5.1.6 时可查看四个功能，已读后仍能手动打开', () => {
    const { unread } = releaseGuides('5.1.6', '5.1.5')
    expect(unread).toHaveLength(1)
    expect(unread[0].features.map(({ path, query }) => [path, query])).toEqual([
      ['/admin/storage-list', { field: 'mountPath' }],
      ['/admin/view-setting', { tab: 'preview' }],
      ['/admin/view-setting', { tab: 'icons' }],
      ['/admin/mcp-setting', undefined],
    ])
    expect(releaseGuides('5.1.6', '5.1.5', '5.1.6')).toEqual({ available: unread, unread: [] })
  })

  it.each([
    ['5.1.6', '5.1.6'],
    ['5.1.6', undefined],
    ['5.1.6', 'unknown'],
    ['5.1.5', '5.1.5'],
    ['5.1.6-beta1', '5.1.5'],
    ['unknown', '5.1.5'],
    ['5.1.7', '5.1.6'],
    ['5.1.6', '5.1.5', '5.1.8'],
  ])('运行版本 %s 从 %s 开始且已读 %s 时不自动展示', (current, baseline, seen) => {
    expect(releaseGuides(current, baseline, seen).unread).toEqual([])
  })

  it('跨版本按数值倒序合并，跳过空版本、未来版本和已读内容', () => {
    const catalog = [
      release516,
      { ...release516, version: '5.1.9' },
      { ...release516, version: '5.1.10' },
      { version: '5.1.11', features: [] },
      { ...release516, version: '5.2.0' },
    ]
    const { available, unread } = releaseGuides('v5.1.11+build', '5.1.5', '5.1.6', catalog)
    expect(available.map((x) => x.version)).toEqual(['5.1.10', '5.1.9', '5.1.6'])
    expect(unread.map((x) => x.version)).toEqual(['5.1.10', '5.1.9'])
  })
})
