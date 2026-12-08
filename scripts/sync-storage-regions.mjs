import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const INDEX_TS = path.resolve(__dirname, '../src/constant/index.ts')

const TIMEOUT_MS = 30000

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
}
const paint = (code, s) => `${code}${s}${ANSI.reset}`
const bold = (s) => paint(ANSI.bold, s)
const dim = (s) => paint(ANSI.dim, s)
const red = (s) => paint(ANSI.red, s)
const green = (s) => paint(ANSI.green, s)
const yellow = (s) => paint(ANSI.yellow, s)
const cyan = (s) => paint(ANSI.cyan, s)

async function httpGet(url, { json = false } = {}) {
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      Accept: json ? 'application/json' : 'text/html,application/xhtml+xml',
      'Accept-Language': 'zh-CN,zh;q=0.9',
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return json ? res.json() : res.text()
}

const stripTags = (s) => s.replace(/<[^>]*>/g, '')

const decodeEntities = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')

const cellText = (html) => decodeEntities(stripTags(html)).replace(/\s+/g, ' ').trim()

function dedupeByVal(items) {
  const seen = new Map()
  for (const it of items) if (it.val && !seen.has(it.val)) seen.set(it.val, it)
  return [...seen.values()]
}

const normName = (s) => s.replace(/\s/g, '')

async function fetchHuawei() {
  const url =
    'https://console.huaweicloud.com/apiexplorer/new/v1/endpoints/OBS/search?offset=0&limit=100'
  const data = await httpGet(url, { json: true })
  const list = (data.endpoints || [])
    .filter((e) => e.endpoint && e.name)
    .map((e) => ({ name: e.name, val: e.endpoint }))
  return dedupeByVal(list)
}

async function fetchAliyun() {
  const page = await httpGet('https://help.aliyun.com/zh/oss/user-guide/regions-and-endpoints')
  const state = [...page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1].match(/window\.__ICE_PAGE_PROPS__\s*=\s*([\s\S]*);\s*$/))
    .find(Boolean)
  if (!state) throw new Error('阿里云文档缺少页面数据 __ICE_PAGE_PROPS__')
  const data = JSON.parse(state[1])
  const html = data.docDetailData?.storeData?.data?.content
  if (typeof html !== 'string' || !html.trim()) {
    throw new Error('阿里云文档缺少正文 content')
  }
  const out = []
  for (const row of html.match(/<tr[\s\S]*?<\/tr>/g) || []) {
    const tds = row.match(/<td[\s\S]*?<\/td>/g) || []
    if (tds.length < 3) continue
    // 中文名在第 1 列，被 help-letter-space 空 span 拆开，去标签后再去掉全部空白
    const name = cellText(tds[0]).replace(/\s+/g, '')
    const endpoints = [...row.matchAll(/oss-[a-z0-9-]+\.aliyuncs\.com/g)].map((m) => m[0])
    const ext = endpoints.find((e) => !e.includes('internal'))
    if (name && ext) out.push({ name, val: ext })
  }
  return dedupeByVal(out)
}

/** 腾讯文档的表格正文来自渲染接口，地区名称可能带大区前缀。 */
async function fetchTencent() {
  const html = await httpGet('https://cloud.tencent.com/document/api/436/6224')
  const out = []
  for (const row of html.match(/<tr[\s\S]*?<\/tr>/g) || []) {
    const region = (row.match(/cos\.([a-z0-9-]+)\.myqcloud\.com/) || [])[1]
    if (!region || region === 'accelerate') continue
    const cells = [...row.matchAll(/data-slate-string="true">([\s\S]*?)<\/span>/g)]
      .map((m) => decodeEntities(stripTags(m[1])).trim())
      .filter(Boolean)
    // 真实中文地域名总在 region-id 单元格的前一格：
    //   境内 [名, id, 域名]；境外含大区前缀 [大区, 公有云地域, 名, id, 域名]
    const idIdx = cells.findIndex((t) => t === region)
    const name = idIdx > 0 ? cells[idIdx - 1] : cells[0] || region
    out.push({ name, val: `cos.${region}.myqcloud.com` })
  }
  return dedupeByVal(out)
}

/** 七牛公布的 s3.<region> 需要转为项目使用的 s3-<region>。 */
async function fetchQiniu() {
  const html = await httpGet('https://developer.qiniu.com/kodo/4088/s3-access-domainname')
  const out = []
  for (const row of html.match(/<tr[\s\S]*?<\/tr>/g) || []) {
    const tds = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => cellText(m[1]))
    if (tds.length < 3) continue
    const m = tds[2].match(/s3\.([a-z0-9-]+)\.qiniucs\.com/)
    if (tds[0] && m) out.push({ name: tds[0], val: `s3-${m[1]}.qiniucs.com` })
  }
  return dedupeByVal(out)
}

const PROVIDERS = [
  { key: 'aliyun', label: '阿里云 OSS', fetch: fetchAliyun },
  { key: 'tencent', label: '腾讯云 COS', fetch: fetchTencent },
  { key: 'huawei', label: '华为云 OBS', fetch: fetchHuawei },
  { key: 'qiniu', label: '七牛云 Kodo', fetch: fetchQiniu },
]

function parseExisting(tsText) {
  const block = tsText.match(/let region = \{([\s\S]*?)\n\}/)
  if (!block) throw new Error(`未能在 ${INDEX_TS} 中定位 region 定义`)
  const result = {}
  const providerRe = /(\w+):\s*\[([\s\S]*?)\n {2}\],/g
  let pm
  while ((pm = providerRe.exec(block[1]))) {
    const items = []
    const itemRe = /name:\s*'([^']*)'[\s\S]*?val:\s*'([^']*)'/g
    let im
    while ((im = itemRe.exec(pm[2]))) items.push({ name: im[1], val: im[2] })
    result[pm[1]] = items
  }
  return result
}

/** 区域列表由脚本重建，各厂商的数据源注释需要原样保留。 */
function extractComments(tsText) {
  const comments = {}
  const block = (tsText.match(/let region = \{([\s\S]*?)\n\}/) || [])[1] || ''
  const re = /(\w+):\s*\[\s*\n\s*(\/\/[^\n]*)/g
  let m
  while ((m = re.exec(block))) comments[m[1]] = m[2].trim()
  return comments
}

function buildRegionBlock(fetched, comments) {
  let out = 'let region = {\n'
  for (const f of fetched) {
    out += `  ${f.key}: [\n`
    if (comments[f.key]) out += `    ${comments[f.key]}\n`
    for (const it of f.official)
      out += `    { name: '${it.name.replace(/'/g, "\\'")}', val: '${it.val}' },\n`
    out += '  ],\n'
  }
  return out + '}'
}

function writeBack(fetched) {
  const failed = fetched.filter((f) => f.error || !f.official || f.official.length === 0)
  if (failed.length) {
    console.error(red('✗ 以下厂商抓取/解析失败，已中止写入（避免清空区域数据）：'))
    for (const f of failed) console.error(`    ${f.label}：${f.error || '解析到 0 条'}`)
    process.exitCode = 1
    return
  }
  const tsText = fs.readFileSync(INDEX_TS, 'utf8')
  if (!/let region = \{[\s\S]*?\n\}/.test(tsText)) {
    throw new Error('未能定位 region 块，写入中止')
  }
  const next = tsText.replace(
    /let region = \{[\s\S]*?\n\}/,
    buildRegionBlock(fetched, extractComments(tsText))
  )
  if (next === tsText) {
    console.log(green('✓ 区域配置已与官方数据一致'))
    return
  }
  fs.writeFileSync(INDEX_TS, next)
  const total = fetched.reduce((n, f) => n + f.official.length, 0)
  console.log(green(`✓ 已用官方数据整体覆盖 region：共 ${total} 条`))
  for (const f of fetched) console.log(dim(`    ${f.label}：${f.official.length} 条`))
  console.log(dim('  下一步：pnpm format 与 pnpm typecheck 复核。'))
}

function diffProvider(existing, official) {
  const exByVal = new Map(existing.map((i) => [i.val, i]))
  const ofByVal = new Map(official.map((i) => [i.val, i]))
  const added = official.filter((i) => !exByVal.has(i.val))
  const removed = existing.filter((i) => !ofByVal.has(i.val))
  const renamed = official
    .filter((i) => exByVal.has(i.val) && normName(exByVal.get(i.val).name) !== normName(i.name))
    .map((i) => ({ val: i.val, oldName: exByVal.get(i.val).name, newName: i.name }))
  return { added, removed, renamed }
}

function printReport(reports) {
  let totalAdded = 0
  let totalRemoved = 0
  console.log(
    bold('\n对象存储区域同步检查\n') +
      dim('  对比官方最新数据与 src/constant/index.ts（只读，不改文件）\n')
  )

  for (const r of reports) {
    console.log(bold(`── ${r.label} ──`))
    if (r.error) {
      console.log('  ' + red(`✗ 抓取失败：${r.error}`) + dim('（已跳过，不影响其它厂商）') + '\n')
      continue
    }
    console.log(dim(`  官方 ${r.official.length} 条 / 现有 ${r.existing.length} 条`))
    const { added, removed, renamed } = r.diff
    totalAdded += added.length
    totalRemoved += removed.length

    if (!added.length && !removed.length && !renamed.length) {
      console.log('  ' + green('✓ 与官方一致') + '\n')
      continue
    }
    if (added.length) {
      console.log('  ' + green(`＋ 官方新增 ${added.length}（现有缺失）`))
      for (const i of added) console.log('      ' + green(`${i.name}  ${i.val}`))
    }
    if (removed.length) {
      console.log('  ' + red(`－ 官方已无 ${removed.length}（现有仍保留，疑似下线/改名）`))
      for (const i of removed) console.log('      ' + red(`${i.name}  ${i.val}`))
    }
    if (renamed.length) {
      console.log('  ' + yellow(`～ 名称差异 ${renamed.length}（中文名以你手工为准，仅供参考）`))
      for (const i of renamed)
        console.log('      ' + yellow(`${i.val}：'${i.oldName}' → '${i.newName}'`))
    }
    console.log()
  }

  const summary = `汇总：官方新增 ${totalAdded} 条，官方已无 ${totalRemoved} 条`
  console.log(bold('────────────'))
  const failed = reports.filter((report) => report.error).length
  console.log(
    failed
      ? red(`${summary}；${failed} 家数据源失败，比较未完成`)
      : totalAdded || totalRemoved
        ? cyan(summary)
        : green(summary + '（无需处理）')
  )
  console.log(dim('提示：本工具只读；按需手动把新增项合并进 src/constant/index.ts。\n'))
}

async function main() {
  // 过滤掉 pnpm 透传时可能夹带的 '--'
  const args = process.argv.slice(2).filter((arg) => arg !== '--')
  if (
    args.length > 1 ||
    (args.length && !['--help', '-h', '--json', '--write'].includes(args[0]))
  ) {
    throw new Error(`不支持的参数：${args.join(' ')}`)
  }
  const [arg] = args
  if (arg === '--help' || arg === '-h') {
    console.log(
      [
        '用法：node scripts/sync-storage-regions.mjs [选项]',
        '  (无参数)  打印 diff 报告（只读）',
        '  --json    仅输出抓取到的官方完整清单(JSON)',
        '  --write   用官方数据整体覆盖 region（镜像数据源，含改名与下线）',
      ].join('\n')
    )
    return
  }

  const settled = await Promise.allSettled(PROVIDERS.map((p) => p.fetch()))
  const fetched = PROVIDERS.map((p, idx) => ({
    ...p,
    official: settled[idx].status === 'fulfilled' ? settled[idx].value : null,
    error:
      settled[idx].status === 'rejected'
        ? String(settled[idx].reason?.message || settled[idx].reason)
        : null,
  }))

  for (const result of fetched) {
    if (!result.error && !result.official?.length) {
      result.error = '解析到 0 条（官方页面结构可能已变更）'
    }
  }
  if (fetched.some((result) => result.error)) process.exitCode = 1

  if (arg === '--json') {
    const dump = {}
    for (const f of fetched) dump[f.key] = f.error ? { error: f.error } : f.official
    console.log(JSON.stringify(dump, null, 2))
    return
  }

  if (arg === '--write') {
    writeBack(fetched)
    return
  }

  const existing = parseExisting(fs.readFileSync(INDEX_TS, 'utf8'))
  const reports = fetched.map((f) => {
    const ex = existing[f.key] || []
    if (f.error || !f.official) return { label: f.label, error: f.error || '无数据' }
    if (f.official.length === 0)
      return { label: f.label, error: '解析到 0 条（官方页面结构可能已变更）' }
    return {
      label: f.label,
      existing: ex,
      official: f.official,
      diff: diffProvider(ex, f.official),
    }
  })
  printReport(reports)
}

main().catch((err) => {
  console.error(red(`执行失败：${err.message}`))
  process.exitCode = 1
})
