import { expect, it } from 'vitest'
import { distinguishFileNames, gridFileName } from '~/utils/file-display-name'

it('keeps the differing month, extension and Unicode characters in compact names', () => {
  const names = ['十一月', '十二月'].map(
    (month) => '📁项目需求与协作分工说明（' + month + '修订版，供团队评审使用）.txt'
  )
  const files = names.map((name) => ({ name, type: 'FILE' }))
  expect(distinguishFileNames(files.slice(0, 1)).size).toBe(0)
  const labels = distinguishFileNames(files)
  expect(labels.get(names[0])).toMatch(/^📁项目….*十一月.*…\.txt$/)
  expect(labels.get(names[1])).toContain('十二月')
})

it('keeps the extension and end of a long name on two-line grid cards', () => {
  const file = '项目需求与协作分工说明（十二月修订版）.txt'
  expect(gridFileName(file, true)).toMatch(/^项目.*…订版）\.txt$/)
  expect(gridFileName(file, false)).toContain('订版）.txt')
  expect(gridFileName('交付说明.txt', true)).toBe('交付说明.txt')
})
