import type { InjectionKey } from 'vue'

export interface SettingRowState {
  modified: boolean
  onRevert: () => void
}

export interface SettingRowBinding extends SettingRowState {
  error?: string
}

export interface SettingFieldContext<R extends string, E extends string = R> {
  rowBinding: (name: R) => SettingRowBinding
  sectionChanged: (sectionId: string) => number
  errorOf: (name: E) => string
}

interface SettingFieldContextOptions<R extends string, E extends string> {
  rowState: (name: R) => SettingRowState
  sections: Record<string, readonly R[]>
  rowError?: (name: R) => string
  errorOf?: (name: E) => string
  rowVisible?: (name: R) => boolean
}

export const defineSettingFieldContext = <R extends string, E extends string = R>(
  description: string
) => {
  const key: InjectionKey<SettingFieldContext<R, E>> = Symbol(description)

  const provideContext = (options: SettingFieldContextOptions<R, E>) => {
    const rowBinding = (name: R): SettingRowBinding => ({
      ...options.rowState(name),
      error: options.rowError?.(name) ?? '',
    })
    const sectionChanged = (sectionId: string) =>
      (options.sections[sectionId] ?? []).filter(
        (name) => (options.rowVisible?.(name) ?? true) && options.rowState(name).modified
      ).length
    const context: SettingFieldContext<R, E> = {
      rowBinding,
      sectionChanged,
      errorOf: options.errorOf ?? (() => ''),
    }
    provide(key, context)
    return context
  }

  const useContext = () =>
    inject<SettingFieldContext<R, E>>(key, {
      rowBinding: () => ({ modified: false, onRevert: () => {} }),
      sectionChanged: () => 0,
      errorOf: () => '',
    })

  return { provide: provideContext, use: useContext }
}
