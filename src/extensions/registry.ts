import type { Component } from 'vue'
import type {
  ExtensionContributions,
  ExtensionProviders,
  ExtensionSlotName,
} from '~/types/extension'

const providers: Partial<ExtensionProviders> = {}
const contributions: { [K in keyof ExtensionContributions]?: ExtensionContributions[K][] } = {}
const slotComponents = new Map<ExtensionSlotName, Component[]>()

export const provideExtension = <K extends keyof ExtensionProviders>(
  key: K,
  provider: ExtensionProviders[K]
) => {
  if (providers[key]) {
    throw new Error(`[extension] ${key} 已由其他模块提供`)
  }
  providers[key] = provider
}

export const getExtension = <K extends keyof ExtensionProviders>(
  key: K
): ExtensionProviders[K] | undefined => providers[key]

export const contributeExtension = <K extends keyof ExtensionContributions>(
  key: K,
  ...items: ExtensionContributions[K][]
) => {
  const list = (contributions[key] ??= []) as ExtensionContributions[K][]
  list.push(...items)
}

export const getExtensionContributions = <K extends keyof ExtensionContributions>(
  key: K
): readonly ExtensionContributions[K][] => contributions[key] ?? []

export const registerSlotComponent = (name: ExtensionSlotName, component: Component) => {
  const list = slotComponents.get(name) ?? []
  list.push(component)
  slotComponents.set(name, list)
}

export const getSlotComponents = (name: ExtensionSlotName): readonly Component[] =>
  slotComponents.get(name) ?? []
