import { it, vi, expect } from 'vitest'
import { ref, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import SiteFileIcon from '~/components/SiteFileIcon.vue'

const dark = ref(false)
vi.mock('~/components/FileTypeIcon.vue', () => ({
  default: { props: ['name'], template: '<svg :data-name="name"/>' },
}))
vi.mock('~/composables/useDarks', () => ({ default: () => ({ isDark: dark }) }))
vi.mock('~/stores/global-config', () => ({
  default: () => ({ serverAddress: 'https://site.test/base' }),
}))
vi.mock('~/stores/storage-config', () => ({
  default: () => ({
    fileIcons: {
      icons: { doc: { builtin: 'xls' } },
      extensions: { docx: { light: 'day', dark: 'night' } },
    },
  }),
}))

it('切换主题只切换图片，资源异常回到对应图标，预览与前台配置隔离', async () => {
  const icon = mount(SiteFileIcon, {
    props: { name: 'file-type-doc', fileName: 'note.docx' },
    attrs: { class: 'size-6' },
  })
  expect(icon.get('img').attributes('src')).toBe('https://site.test/base/api/site/file-icon/day')
  expect(icon.get('img').classes()).toContain('size-6')
  dark.value = true
  await nextTick()
  expect(icon.get('img').attributes('src')).toBe(
    'https://site.test/base/api/site/file-icon/night?dark=true'
  )
  await icon.get('img').trigger('error')
  expect(icon.get('svg').attributes('data-name')).toBe('file-type-doc')
  await icon.setProps({ fileName: 'note.doc' })
  expect(icon.get('svg').attributes('data-name')).toBe('file-type-xls')
  await icon.setProps({ preview: { dark: false } })
  expect(icon.get('svg').attributes('data-name')).toBe('file-type-doc')
  icon.unmount()
})
