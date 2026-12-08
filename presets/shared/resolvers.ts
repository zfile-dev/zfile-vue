import { isPackageExists } from 'local-pkg'
import type { Resolver } from 'unplugin-auto-import/types'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import type {
  ComponentResolver,
  ComponentResolverObject,
  ComponentResolveResult,
} from 'unplugin-vue-components/types'
import { resolveElementPlusComponentModule } from './element-plus.ts'

type Arrayable<T> = T | Array<T>
type Resolvers = Arrayable<Arrayable<Resolver>>

const toElementPlusDirectImport = (
  result: Awaited<ComponentResolveResult>
): Awaited<ComponentResolveResult> => {
  if (!result || typeof result === 'string' || result.from !== 'element-plus/es' || !result.name) {
    return result
  }
  const from = resolveElementPlusComponentModule(result.name)
  return from ? { ...result, from } : result
}

export const ElementPlusDirectResolver = (): ComponentResolverObject[] =>
  (ElementPlusResolver({ importStyle: false }) as ComponentResolverObject[]).map((resolver) => ({
    ...resolver,
    resolve: async (name: string) => toElementPlusDirectImport(await resolver.resolve(name)),
  }))

export const AutoImportResolvers: Resolvers = [ElementPlusResolver({ importStyle: false })]

interface Options {
  onlyExist?: [Arrayable<ComponentResolver>, string][]
  include?: ComponentResolver[]
}
export const normalizeResolvers = (options: Options = {}) => {
  const { onlyExist = [], include = [] } = options

  const existedResolvers = []
  for (let i = 0; i < onlyExist.length; i++) {
    const [resolver, packageName] = onlyExist[i]
    if (isPackageExists(packageName)) {
      existedResolvers.push(resolver)
    }
  }

  existedResolvers.push(...include)

  return existedResolvers
}
