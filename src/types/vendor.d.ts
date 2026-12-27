interface ViewTransition {
  ready: Promise<void>
  finished: Promise<void>
  updateCallbackDone: Promise<void>
  skipTransition(): void
}

interface Document {
  startViewTransition(updateCallback: () => Promise<void> | void): ViewTransition
}

declare module 'beautify-qrcode' {
  export function encodeData(options: object): object
  export function rendererRect(qrcode: object): string
  export function rendererRound(qrcode: object): string
  export function rendererDSJ(qrcode: object): string
  export function rendererLine(qrcode: object): string
  export function rendererFuncB(qrcode: object): string
}

declare module 'hls.js/light' {
  const HlsLight: unknown
  export default HlsLight
}

declare module 'sortablejs' {
  interface SortableEvent {
    oldIndex?: number
    newIndex?: number
  }

  interface SortableOptions {
    draggable?: string
    filter?: string
    delay?: number
    onEnd?: (_event: SortableEvent) => void
    [key: string]: unknown
  }

  interface SortableInstance {
    el: HTMLElement
    destroy(): void
    option(name: 'disabled', value: boolean): void
  }

  interface SortableStatic {
    create: (_el: Element, _options?: SortableOptions) => SortableInstance
  }

  const Sortable: SortableStatic
  export default Sortable
}

declare module 'path-browserify' {
  interface PathBrowserify {
    basename: (_path: string, _ext?: string) => string
    dirname: (_path: string) => string
    resolve: (..._paths: string[]) => string
  }

  const pathBrowserify: PathBrowserify
  export default pathBrowserify
}

declare module 'ua-browser' {
  interface UABrowserResult {
    browser?: string
    version?: string
    [key: string]: unknown
  }

  const uaBrowser: () => UABrowserResult
  export default uaBrowser
}

declare module 'md5' {
  const md5: (message: string) => string
  export default md5
}

declare const DocsAPI: {
  DocEditor: new (
    elementId: string,
    config: Record<string, unknown>
  ) => {
    refreshHistory: (data: unknown) => void
    setHistoryData: (data: unknown) => void
    destroyEditor?: () => void
  }
}
