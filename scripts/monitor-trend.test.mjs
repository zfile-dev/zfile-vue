import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import ts from 'typescript'

const load = async (path, dependencies = {}) => {
  const source = await readFile(new URL(path, import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  vm.runInNewContext(outputText, { exports, require: (name) => dependencies[name] })
  return exports
}

const { buildMonitorTrendOption } = await load(
  '../src/composables/admin/dashboard/useDashboardMonitorTrend.ts',
  {
    '~/utils/monitor-charts': await load('../src/utils/monitor-charts.ts'),
    '~/utils/css-color': { readCssColorVar: (_, fallback) => fallback },
    '~/composables/admin/dashboard/useDashboardChartColors': { CHART_TOOLTIP_CSS: '' },
    '~/constant/chart-colors': { CHART_PALETTE: {} },
    '~/utils': { pad2: String },
  }
)

for (const ewma of [false, true]) {
  test(`趋势缺失时保留断点并区分提示中的零值，平滑=${ewma}`, () => {
    const points = [80, null, 0, 40].map((cpuUsage, time) => ({ cpuUsage, time, memoryUsage: 20 }))
    const chart = buildMonitorTrendOption({ metric: 'resource', range: 'recent', points, ewma })
    assert.deepEqual([...chart.series[0].data], [80, null, 0, ewma ? 12 : 40])
    const tooltip = (dataIndex) =>
      chart.tooltip.formatter([{ seriesIndex: 0, dataIndex, marker: '', seriesName: 'CPU' }])
    assert.match(tooltip(1), /<b>—<\/b>/)
    assert.match(tooltip(2), /<b>0%<\/b>/)
  })
}

test('只有一个实时采样点时绘制标记', () => {
  const point = { time: 0, cpuUsage: 32, memoryUsage: 60 }
  const build = (points) => buildMonitorTrendOption({ metric: 'resource', range: 'recent', points })
  assert.equal(build([point]).series[0].symbol, 'circle')
  assert.equal(build([point, { ...point, time: 5000 }]).series[0].symbol, 'none')
})
