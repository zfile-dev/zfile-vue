import { readFileSync } from 'node:fs'
import ts from 'typescript'
import * as vue from 'vue'

export function transpile(source, esm = false) {
  const { outputText, diagnostics = [] } = ts.transpileModule(source, {
    reportDiagnostics: true,
    compilerOptions: {
      module: esm ? ts.ModuleKind.ESNext : ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  })
  const error = diagnostics.find((item) => item.category === ts.DiagnosticCategory.Error)
  if (error) throw new SyntaxError(ts.flattenDiagnosticMessageText(error.messageText, '\n'))
  return outputText
}

export const loadModule = (path, dependencies = {}, globals = {}) => {
  const source = readFileSync(
    new URL(path.startsWith('../') ? path : '../src/' + path, import.meta.url),
    'utf8'
  )
  const exports = {}
  const require = (name) => {
    if (Object.hasOwn(dependencies, name)) return dependencies[name]
    if (name === 'vue') return vue
    throw new Error('未提供测试依赖：' + name)
  }
  new Function('require', 'exports', ...Object.keys(globals), transpile(source))(
    require,
    exports,
    ...Object.values(globals)
  )
  return exports
}
