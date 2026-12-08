import assert from 'node:assert/strict'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const mount = async (t, files = {}) => {
  const root = await mkdtemp(path.join(tmpdir(), 'zfile-checks-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  for (const directory of ['scripts', 'src/pages/admin', 'src/components/admin', 'src/layouts']) {
    await mkdir(path.join(root, directory), { recursive: true })
  }
  for (const name of ['check-style-regressions.sh', 'admin-components-report.mjs']) {
    await copyFile(new URL(name, import.meta.url), path.join(root, 'scripts', name))
  }
  for (const name of ['admin-style-debt-baseline.tsv', 'frontend-style-debt-baseline.tsv']) {
    await writeFile(path.join(root, 'scripts', name), '')
  }
  const write = async (file, content) => {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true })
    await writeFile(path.join(root, file), content)
  }
  await write('src/layouts/admin.vue', '<template><router-view /></template>')
  for (const [file, content] of Object.entries(files)) await write(file, content)
  return {
    write,
    style: () =>
      spawnSync('bash', ['scripts/check-style-regressions.sh'], { cwd: root, encoding: 'utf8' }),
    components: (...args) =>
      spawnSync(process.execPath, ['scripts/admin-components-report.mjs', ...args], {
        cwd: root,
        encoding: 'utf8',
      }),
  }
}

test('公共与 Pro 页面使用语义颜色、公共组件及有效样式时通过检查', async (t) => {
  const fixture = await mount(t, {
    'src/components/admin/shared/StatusCard.vue':
      '<template><div class="text-secondary" /></template>',
    'src/pages/admin/index.vue': '<template><StatusCard /></template>',
    'src/pro/pages/admin/license/index.vue':
      '<template><StatusCard /></template>\n<style>.status { display: flex; }</style>',
  })
  for (const result of [fixture.style(), fixture.components('--check')]) {
    assert.equal(result.status, 0, result.stdout + result.stderr)
  }
})

for (const [label, file, content] of [
  [
    '多行空样式',
    'src/components/StatusCard.vue',
    '<template><div /></template>\n<style scoped>\n\n</style>',
  ],
  [
    'Pro 后台物理颜色',
    'src/pro/pages/admin/license/index.vue',
    '<template><div class="bg-red-500" /></template>',
  ],
  [
    'Pro 前台物理颜色',
    'src/pro/components/StatusCard.vue',
    '<template><div class="text-gray-500" /></template>',
  ],
  [
    'Pro 后台原生页头',
    'src/pro/pages/admin/license/index.vue',
    '<template><h1>授权</h1></template>',
  ],
  ['Pro 原生弹窗', 'src/pro/components/StatusCard.vue', '<template><el-dialog /></template>'],
  ['Pro 后台根级组件', 'src/pro/components/admin/StatusCard.vue', '<template><div /></template>'],
  [
    '缺少 outline-style 的焦点轮廓',
    'src/components/StatusCard.vue',
    '<template><button class="focus-visible:outline-2 focus-visible:outline-zp" /></template>',
  ],
  [
    '对看板容器手写 shadow-sm',
    'src/pages/admin/dashboard/TestCard.vue',
    '<template><AdminDashboardSection class="shadow-sm" /></template>',
  ],
]) {
  test(`样式检查拒绝${label}`, async (t) => {
    const fixture = await mount(t, { [file]: content })
    const result = fixture.style()
    assert.equal(result.status, 1, result.stdout + result.stderr)
    assert.ok(result.stdout.includes(file))
  })
}

test('Pro 路由经 TS 动态引用的组件计入用量，并检查组件命名', async (t) => {
  const fixture = await mount(t, {
    'src/pro/pages/admin/license/index.vue':
      '<script setup>import components from "./components"</script><template><component :is="components[0]" /></template>',
    'src/pro/pages/admin/license/components.ts':
      'export default [() => import("~/pro/components/admin/shared/StatusCard.vue")]',
    'src/pro/components/admin/shared/StatusCard.vue': '<template><div /></template>',
  })
  let result = fixture.components()
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout, /\| StatusCard \| 0 \| 1 \|/)
  await fixture.write(
    'src/pro/pages/admin/license/components.ts',
    'import WrongName from "~/pro/components/admin/shared/StatusCard.vue"; export default [WrongName]'
  )
  result = fixture.components('--check')
  assert.equal(result.status, 1)
})

test('扩展注册导入的组件参与文件名检查', async (t) => {
  const fixture = await mount(t, {
    'src/pro/custom.register.ts':
      'registerSlotComponent("admin.test", () => import("~/pro/components/admin/shared/status-card.vue"))',
    'src/pro/components/admin/shared/status-card.vue': '<template><div /></template>',
  })
  const result = fixture.components('--check')
  assert.equal(result.status, 1)
  assert.ok(result.stdout.includes('status-card.vue'))
})

test('Pro 页面组件标签需与显式导入保持一致', async (t) => {
  const fixture = await mount(t, {
    'src/pro/pages/admin/license/index.vue':
      '<script setup>import StatusCard from "./components/StatusCard.vue"</script><template><status-card /></template>',
    'src/pro/pages/admin/license/components/StatusCard.vue': '<template><div /></template>',
  })
  assert.equal(fixture.components('--check').status, 1)
})

test('公共与 Pro 的同一路由可以复用私有组件，跨路由引用被拒绝', async (t) => {
  const fixture = await mount(t, {
    'src/pages/admin/license/components/StatusCard.vue': '<template><div /></template>',
    'src/pro/pages/admin/license/index.vue':
      '<script setup>import StatusCard from "~/pages/admin/license/components/StatusCard.vue"</script><template><StatusCard /></template>',
  })
  assert.equal(fixture.components('--check').status, 0)
  await fixture.write(
    'src/pro/pages/admin/users/index.vue',
    '<script setup>import StatusCard from "~/pages/admin/license/components/StatusCard.vue"</script><template><StatusCard /></template>'
  )
  assert.equal(fixture.components('--check').status, 1)
})
