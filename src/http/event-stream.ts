import { AxiosError, AxiosHeaders } from 'axios'
import instance from '~/http'
import { constant } from '~/constant'

export class EventStreamProtocolError extends Error {}

export const readEventStream = async (
  url: string,
  params: Record<string, number | boolean>,
  signal: AbortSignal,
  onEvent: (_event: string, _data: string) => void
) => {
  const response = await instance.get<Response>(url, {
    params,
    signal,
    headers: { Accept: 'text/event-stream, application/json' },
    showDefaultMsg: false,
    adapter: async (config) => {
      const incoming = await fetch(instance.getUri(config), {
        headers: config.headers.toJSON() as Record<string, string>,
        signal,
        cache: 'no-store',
        credentials: 'omit',
      })
      const streaming = incoming.headers.get('content-type')?.includes('text/event-stream')
      let body: unknown = incoming
      if (!streaming) {
        const text = await incoming.text()
        try {
          body = JSON.parse(text)
        } catch {
          body = {
            code:
              incoming.status === 401
                ? constant.responseCode.UNAUTHORIZED
                : incoming.status === 403
                  ? constant.responseCode.FORBIDDEN
                  : '',
            msg: text || `监控连接返回 HTTP ${incoming.status}`,
          }
        }
      }
      const headers = new AxiosHeaders()
      incoming.headers.forEach((value, key) => headers.set(key, value))
      const result = {
        data: body,
        status: incoming.status,
        statusText: incoming.statusText,
        headers,
        config,
      }
      const businessFailure =
        !streaming &&
        incoming.headers.get('content-type')?.includes('application/json') &&
        (body as { code?: string } | null)?.code !== constant.responseCode.SUCCESS
      if (!incoming.ok || businessFailure) {
        throw new AxiosError(
          (body as { msg?: string } | null)?.msg || `监控连接返回 HTTP ${incoming.status}`,
          AxiosError.ERR_BAD_RESPONSE,
          config,
          undefined,
          result
        )
      }
      if (streaming) config.responseIntercept = false
      return result
    },
  })
  if (!(response.data instanceof Response) || !response.data.body) {
    throw new Error('服务端未返回 SSE 数据流')
  }

  const reader = response.data.body.getReader()
  const decoder = new TextDecoder()
  let pending = ''
  let event = 'message'
  let data: string[] = []
  let eventSize = 0

  const consumeLine = (line: string) => {
    if (line === '') {
      if (data.length) onEvent(event, data.join('\n'))
      event = 'message'
      data = []
      eventSize = 0
      return
    }
    if (line.startsWith(':')) return
    const separator = line.indexOf(':')
    const field = separator < 0 ? line : line.slice(0, separator)
    let value = separator < 0 ? '' : line.slice(separator + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'event') event = value
    if (field === 'data') {
      eventSize += value.length
      if (eventSize > 1_000_000) throw new EventStreamProtocolError('监控事件超过大小限制')
      data.push(value)
    }
  }

  try {
    while (!signal.aborted) {
      const chunk = await reader.read()
      if (chunk.done) throw new Error('监控数据流已断开')
      pending += decoder.decode(chunk.value, { stream: true })
      if (pending.length > 1_000_000) {
        throw new EventStreamProtocolError('监控事件超过大小限制')
      }
      let separator = pending.search(/[\r\n]/)
      while (separator >= 0) {
        if (pending[separator] === '\r' && separator === pending.length - 1) break
        const line = pending.slice(0, separator)
        const length = pending.startsWith('\r\n', separator) ? 2 : 1
        pending = pending.slice(separator + length)
        consumeLine(line)
        separator = pending.search(/[\r\n]/)
      }
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
