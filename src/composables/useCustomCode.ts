import { nextTick, onMounted, watch } from 'vue'

type CustomCodeScope = 'file' | 'login' | 'admin'
type CodeSource = () => string | null | undefined

const createScripts = (code: string): HTMLScriptElement[] => {
  if (!/<script[\s>]/i.test(code)) {
    const script = document.createElement('script')
    script.textContent = code
    return [script]
  }

  const template = document.createElement('template')
  template.innerHTML = code
  return Array.from(template.content.querySelectorAll('script'), (source) => {
    const script = document.createElement('script')
    for (const attribute of Array.from(source.attributes)) {
      script.setAttribute(attribute.name, attribute.value)
    }
    script.textContent = source.textContent
    return script
  })
}

const appendScript = (
  script: HTMLScriptElement,
  signal: AbortSignal,
  scope: CustomCodeScope,
  index: number
): Promise<void> => {
  const type = script.type.trim().toLowerCase()
  const executable =
    type === '' || type === 'module' || /^(text|application)\/(java|ecma)script$/.test(type)
  const waitsForLoad =
    executable && !script.noModule && (script.hasAttribute('src') || type === 'module')

  script.dataset.zfileCustomCode = scope

  if (!waitsForLoad || script.hasAttribute('async')) {
    script.addEventListener(
      'error',
      () => console.error(`[custom-code:${scope}] 第 ${index + 1} 个自定义脚本加载失败`),
      { once: true, signal }
    )
    document.head.appendChild(script)
    return Promise.resolve()
  }

  // 动态脚本默认异步；等待前一个脚本完成，保证外部依赖先于后续内联代码执行。
  script.async = false
  return new Promise((resolve, reject) => {
    const finish = () => {
      signal.removeEventListener('abort', finish)
      resolve()
    }
    script.addEventListener('load', finish, { once: true, signal })
    script.addEventListener(
      'error',
      () => {
        signal.removeEventListener('abort', finish)
        reject(new Error(`第 ${index + 1} 个自定义脚本加载失败，已停止加载后续脚本`))
      },
      { once: true, signal }
    )
    signal.addEventListener('abort', finish, { once: true })
    document.head.appendChild(script)
  })
}

export default function useCustomCode(scope: CustomCodeScope, css: CodeSource, js: CodeSource) {
  onMounted(() => {
    watch(
      css,
      (code, _previous, onCleanup) => {
        if (!code?.trim()) return
        const style = document.createElement('style')
        style.dataset.zfileCustomCode = scope
        style.textContent = code
        onCleanup(() => style.remove())
        document.head.appendChild(style)
      },
      { immediate: true, flush: 'post' }
    )

    watch(
      js,
      (code, _previous, onCleanup) => {
        if (!code?.trim()) return
        const controller = new AbortController()
        const scripts = createScripts(code)

        const load = async () => {
          await nextTick()
          for (const [index, script] of scripts.entries()) {
            if (controller.signal.aborted) return
            await appendScript(script, controller.signal, scope, index)
          }
        }
        const start = () => {
          void load().catch((error: unknown) => {
            console.error(`[custom-code:${scope}] 加载自定义 JS 失败`, error)
          })
        }

        onCleanup(() => {
          controller.abort()
          window.removeEventListener('load', start)
          scripts.forEach((script) => script.remove())
        })

        if (document.readyState === 'complete') start()
        else window.addEventListener('load', start, { once: true })
      },
      { immediate: true, flush: 'post' }
    )
  })
}
