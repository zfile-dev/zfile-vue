import assert from 'node:assert/strict'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const aliyunPage = (content) => `<script>
window.__ICE_PAGE_PROPS__=${JSON.stringify({ docDetailData: { storeData: { data: { content } } } })};
</script>`
const aliyunContent = `<table><tr><td>地域</td><td>地域ID</td><td>外网Endpoint</td></tr>
<tr><td>\n华东<span class="help-letter-space"></span>1（杭州）\n</td><td>cn-hangzhou</td>
<td>oss-cn-hangzhou.aliyuncs.com</td><td>oss-cn-hangzhou-internal.aliyuncs.com</td></tr></table>`

const mount = async (t, aliyun = aliyunPage(aliyunContent)) => {
  const root = await mkdtemp(path.join(tmpdir(), 'zfile-regions-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await mkdir(path.join(root, 'scripts'))
  await mkdir(path.join(root, 'src/constant'), { recursive: true })
  await copyFile(
    new URL('./sync-storage-regions.mjs', import.meta.url),
    path.join(root, 'scripts/sync-storage-regions.mjs')
  )
  const source =
    "const before = true\nlet region = {\n  aliyun: [\n    { name: '旧地域', val: 'old.aliyuncs.com' },\n  ],\n}\nexport { region, before }\n"
  const config = path.join(root, 'src/constant/index.ts')
  await writeFile(config, source)
  const responses = {
    'help.aliyun.com': aliyun,
    'cloud.tencent.com':
      '<table><tr><td><span data-slate-string="true">大阪</span></td><td><span data-slate-string="true">ap-osaka</span></td><td>cos.ap-osaka.myqcloud.com</td></tr></table>',
    'console.huaweicloud.com': {
      endpoints: [{ name: '华北', endpoint: 'obs.cn-north-1.myhuaweicloud.com' }],
    },
    'developer.qiniu.com':
      '<table><tr><td>华东</td><td>z0</td><td>s3.cn-east-1.qiniucs.com</td></tr></table>',
  }
  await writeFile(
    path.join(root, 'fetch.mjs'),
    `
const responses = ${JSON.stringify(responses)}
globalThis.fetch = async (url) => {
  const body = responses[new URL(url).hostname]
  if (body === undefined) throw new Error('意外请求：' + url)
  return new Response(typeof body === 'string' ? body : JSON.stringify(body))
}
`
  )
  const run = (...args) =>
    spawnSync(
      process.execPath,
      ['--import', './fetch.mjs', 'scripts/sync-storage-regions.mjs', ...args],
      { cwd: root, encoding: 'utf8' }
    )
  return { run, config, source }
}

test('区域同步解码页面 JSON 后提取名称与外网地址，只读模式保留配置', async (t) => {
  const { run, config, source } = await mount(t)
  const result = run('--json')
  assert.equal(result.status, 0, result.stderr)
  const data = JSON.parse(result.stdout)
  assert.deepEqual(data.aliyun, [{ name: '华东1（杭州）', val: 'oss-cn-hangzhou.aliyuncs.com' }])
  assert.deepEqual(data.tencent, [{ name: '大阪', val: 'cos.ap-osaka.myqcloud.com' }])
  assert.deepEqual(data.qiniu, [{ name: '华东', val: 's3-cn-east-1.qiniucs.com' }])
  assert.equal(await readFile(config, 'utf8'), source)
})

test('区域同步写入全部厂商并保留区域配置之外的代码', async (t) => {
  const { run, config } = await mount(t)
  const result = run('--write')
  assert.equal(result.status, 0, result.stderr)
  const source = await readFile(config, 'utf8')
  const { region, before } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  )
  assert.equal(before, true)
  assert.deepEqual(Object.keys(region), ['aliyun', 'tencent', 'huawei', 'qiniu'])
  assert.deepEqual(region.aliyun, [{ name: '华东1（杭州）', val: 'oss-cn-hangzhou.aliyuncs.com' }])
  assert.equal(run('--write').status, 0)
  assert.equal(await readFile(config, 'utf8'), source)
})

for (const [label, page] of [
  ['缺少页面数据', '<html>文档暂不可用</html>'],
  ['页面数据损坏', '<script>window.__ICE_PAGE_PROPS__={bad};</script>'],
  ['正文缺失', aliyunPage(null)],
  ['区域为空', aliyunPage('<table></table>')],
]) {
  test(`区域同步${label}时返回失败，整次写入中止`, async (t) => {
    const { run, config, source } = await mount(t, page)
    for (const mode of ['--json', '--write']) {
      const result = run(mode)
      assert.equal(result.status, 1)
      if (mode === '--json') assert.ok(JSON.parse(result.stdout).aliyun.error)
    }
    assert.equal(await readFile(config, 'utf8'), source)
  })
}
