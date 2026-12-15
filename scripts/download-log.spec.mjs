import { it, vi, expect, afterEach } from 'vitest'
import useDownloadLog from '~/composables/file/useDownloadLog'
import { reportDownloadLogBatchReq } from '~/api/home/download-log'
import { deferred } from './deferred.mjs'

vi.mock('~/api/home/download-log', () => ({ reportDownloadLogBatchReq: vi.fn() }))
vi.mock('~/stores/global-config', () => ({
  default: () => ({ zfileConfig: { downloadLog: { batchSize: 2, flushInterval: 100 } } }),
}))
afterEach(async () => {
  await useDownloadLog().flushLogs()
  vi.useRealTimers()
  vi.clearAllMocks()
})

it('达到批量阈值立即提交，新日志在首批进行中仍按时单独发送', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(1700000000000)
  const first = deferred()
  reportDownloadLogBatchReq.mockReturnValueOnce(first.promise)
  const log = useDownloadLog()
  log.reportPreview('team', 'share', '/a')
  await vi.advanceTimersByTimeAsync(99)
  expect(reportDownloadLogBatchReq).not.toHaveBeenCalled()
  log.reportFileDownload('team', '/b', 'fileBatch', 2, ['b', { name: 'c' }])
  expect(reportDownloadLogBatchReq).toHaveBeenCalledWith([
    expect.objectContaining({
      timestamp: 1700000000000,
      downloadType: 'preview',
      storageKey: 'team',
      shareKey: 'share',
      path: '/a',
    }),
    expect.objectContaining({ fileList: '["b","c"]', fileCount: 2, downloadType: 'fileBatch' }),
  ])
  log.reportShareDownload('share', '/d', 'share')
  await vi.advanceTimersByTimeAsync(99)
  expect(reportDownloadLogBatchReq).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(1)
  expect(reportDownloadLogBatchReq).toHaveBeenLastCalledWith([
    expect.objectContaining({ shareKey: 'share', path: '/d' }),
  ])
  first.resolve()
  await vi.runAllTimersAsync()
  expect(reportDownloadLogBatchReq).toHaveBeenCalledTimes(2)
})
it('卸载时仅通过 beacon 发送未提交的队列', async () => {
  const beacon = vi.fn(() => true)
  vi.stubGlobal('navigator', { sendBeacon: beacon })
  const log = useDownloadLog()
  window.dispatchEvent(new Event('beforeunload'))
  expect(beacon).not.toHaveBeenCalled()
  log.reportPreview('team', undefined, '/document')
  window.dispatchEvent(new Event('beforeunload'))
  const [url, blob] = beacon.mock.calls[0]
  expect(url).toBe('/api/log/download/batch')
  const text = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsText(blob)
  })
  expect(JSON.parse(text)).toEqual([
    expect.objectContaining({ storageKey: 'team', path: '/document', downloadType: 'preview' }),
  ])
})
