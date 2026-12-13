import type { PopPasswordResult } from '~/types/file-list'
import { minimatch } from 'minimatch'
import useRouterData from '~/composables/useRouterData'
import { concatPath, removeDuplicateSeparator } from '~/utils'
import MessageBox from '~/components/messageBox/messageBox'
import useStorageConfigStore from '~/stores/storage-config'

interface PasswordCacheMap {
  [storageKey: string]: Record<string, string>
}

type PasswordCacheScope = 'normal' | 'share'

interface PopPasswordOptions {
  showRemember?: boolean
  defaultRemember?: boolean
  defaultValue?: string
  title?: string
  message?: string
  inputPlaceholder?: string
  initialInputErrorMessage?: string
}

export interface GetPathPwdOptions {
  ignoreTempPassword?: boolean
}

export interface PwdCacheItem {
  scope: PasswordCacheScope
  storageKey: string
  pattern: string
  type: 'persistent' | 'temporary'
}

type PopPasswordConfirm = (_value: string, _checkbox: boolean) => void
type PopPasswordCancel = () => void

const { storageKey, currentPath } = useRouterData()

const zfilePasswordCache = useStorage<PasswordCacheMap>('zfile-pwd-cache', {})
const fullZFilePasswordCache = useStorage<PasswordCacheMap>(
  'zfile-pwd-full-cache',
  {},
  sessionStorage
)
const zfileSharePasswordCache = useStorage<PasswordCacheMap>('zfile-share-pwd-cache', {})
const fullZFileSharePasswordCache = useStorage<PasswordCacheMap>(
  'zfile-share-pwd-full-cache',
  {},
  sessionStorage
)

const storageConfigStore = useStorageConfigStore()
const getDefaultSavePwd = (): boolean | undefined => {
  return (storageConfigStore.globalConfig as { defaultSavePwd?: boolean })?.defaultSavePwd
}

const normalizePasswordPattern = (pattern: string): string => {
  let normalizedPattern = pattern.startsWith('/') ? pattern : `/${pattern}`

  if (normalizedPattern.endsWith('**') && !normalizedPattern.endsWith('/**')) {
    normalizedPattern = removeDuplicateSeparator(
      normalizedPattern.substring(0, normalizedPattern.length - 2) + '/**'
    )
    console.log('检测到密码文件夹通配符 ** 前未写 /，自动将其修正为：', normalizedPattern)
  }

  return normalizedPattern
}

const ensureCacheKey = (cache: PasswordCacheMap, cacheKey: string) => {
  if (!cache[cacheKey]) {
    cache[cacheKey] = {}
  }
}

const initSessionCacheFromPersistent = (
  persistentCache: Ref<PasswordCacheMap>,
  sessionCache: Ref<PasswordCacheMap>
) => {
  if (
    Object.keys(sessionCache.value).length === 0 &&
    Object.keys(persistentCache.value).length !== 0
  ) {
    sessionCache.value = JSON.parse(JSON.stringify(persistentCache.value)) as PasswordCacheMap
    console.log('检测到全量密码缓存为空，自动将其初始化为：', sessionCache.value)
  }
}

const getMatchedPassword = (
  cache: PasswordCacheMap,
  cacheKey: string,
  matchPath: string
): string => {
  const patternMap = cache[cacheKey] || {}
  for (const key of Object.keys(patternMap)) {
    const currentPathValue = key.endsWith('*') ? `${matchPath}*` : matchPath
    if (minimatch(currentPathValue, key)) {
      return patternMap[key]
    }
  }
  return ''
}

const putPasswordCache = (
  persistentCache: Ref<PasswordCacheMap>,
  sessionCache: Ref<PasswordCacheMap>,
  cacheKey: string,
  pattern: string,
  password: string,
  rememberPassword?: boolean
) => {
  if (!cacheKey || !pattern) {
    return
  }

  const normalizedPattern = normalizePasswordPattern(pattern)
  ensureCacheKey(persistentCache.value, cacheKey)
  ensureCacheKey(sessionCache.value, cacheKey)

  if (rememberPassword) {
    persistentCache.value[cacheKey][normalizedPattern] = password
  }
  sessionCache.value[cacheKey][normalizedPattern] = password
}

const removePasswordCacheItem = (
  persistentCache: Ref<PasswordCacheMap>,
  sessionCache: Ref<PasswordCacheMap>,
  cacheKey: string,
  pattern: string
) => {
  if (persistentCache.value[cacheKey]) {
    delete persistentCache.value[cacheKey][pattern]
    if (Object.keys(persistentCache.value[cacheKey]).length === 0) {
      delete persistentCache.value[cacheKey]
    }
  }
  if (sessionCache.value[cacheKey]) {
    delete sessionCache.value[cacheKey][pattern]
    if (Object.keys(sessionCache.value[cacheKey]).length === 0) {
      delete sessionCache.value[cacheKey]
    }
  }
}

const collectCacheList = (
  scope: PasswordCacheScope,
  persistentCache: PasswordCacheMap,
  sessionCache: PasswordCacheMap
): PwdCacheItem[] => {
  const list: PwdCacheItem[] = []
  const allStorageKeys = new Set([...Object.keys(persistentCache), ...Object.keys(sessionCache)])

  for (const storage of allStorageKeys) {
    const persistentPatterns = persistentCache[storage] || {}
    const sessionPatterns = sessionCache[storage] || {}

    const allPatterns = new Set([
      ...Object.keys(persistentPatterns),
      ...Object.keys(sessionPatterns),
    ])

    for (const pattern of allPatterns) {
      const isPersistent = pattern in persistentPatterns
      list.push({
        scope,
        storageKey: storage,
        pattern,
        type: isPersistent ? 'persistent' : 'temporary',
      })
    }
  }

  return list
}

export default function useFilePwd() {
  const toast = useToast()
  function popPassword(options?: PopPasswordOptions): Promise<PopPasswordResult>
  function popPassword(onConfirm?: PopPasswordConfirm, onCancel?: PopPasswordCancel): void
  function popPassword(
    arg1?: PopPasswordOptions | PopPasswordConfirm,
    arg2?: PopPasswordCancel
  ): Promise<PopPasswordResult> | void {
    const isCallbackStyle = typeof arg1 === 'function' || typeof arg2 === 'function'
    const onConfirm = (isCallbackStyle ? arg1 : null) as PopPasswordConfirm | null
    const onCancel = (isCallbackStyle ? arg2 : null) as PopPasswordCancel | null

    const opts = (isCallbackStyle ? {} : (arg1 as PopPasswordOptions)) || {}
    const {
      showRemember = true,
      defaultRemember = getDefaultSavePwd(),
      defaultValue = getPathPwd(null, { ignoreTempPassword: true }),
      title = '提示',
      message = '此文件夹已加密，请输入密码：',
      inputPlaceholder = '请输入',
      initialInputErrorMessage = '',
    } = opts

    const promise = MessageBox.prompt(message, title, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputType: 'password',
      inputPlaceholder,
      checkbox: Boolean(showRemember),
      defaultChecked: Boolean(defaultRemember),
      inputDefault: defaultValue || '',
      checkboxLabel: '记住密码',
      inputValidator(val: string) {
        return Boolean(val)
      },
      inputErrorMessage: '密码不能为空',
      initialInputErrorMessage,
    }).then(({ value, checkbox }): PopPasswordResult => ({ value, checkbox }))

    if (isCallbackStyle) {
      promise
        .then(({ value, checkbox }) => {
          onConfirm && onConfirm(value, checkbox)
        })
        .catch(() => {
          onCancel && onCancel()
        })
      return
    }

    return promise.then(({ value, checkbox }) => ({ value, checkbox }))
  }

  const putPathPwd = (pattern: string, password: string, rememberPassword?: boolean) => {
    const activeStorageKey = storageKey.value
    if (!activeStorageKey) {
      return
    }

    putPasswordCache(
      zfilePasswordCache,
      fullZFilePasswordCache,
      activeStorageKey,
      pattern,
      password,
      rememberPassword
    )
  }

  const putPathPwdByPath = (path: string, password: string, rememberPassword?: boolean) => {
    const rootPath = storageConfigStore.user.rootPath
    putPathPwd(concatPath('/', rootPath, path, '/'), password, rememberPassword)
  }

  const putSharePathPwd = (
    shareKey: string,
    pattern: string,
    password: string,
    rememberPassword?: boolean
  ) => {
    putPasswordCache(
      zfileSharePasswordCache,
      fullZFileSharePasswordCache,
      shareKey,
      pattern,
      password,
      rememberPassword
    )
  }

  const getPathPwd = (path?: string | null, options: GetPathPwdOptions = {}): string => {
    const activeStorageKey = storageKey.value
    if (!activeStorageKey) {
      return ''
    }

    let currentPathValue = path || currentPath.value
    const rootPath = storageConfigStore.user.rootPath
    currentPathValue = concatPath('/', rootPath, currentPathValue, '/')

    initSessionCacheFromPersistent(zfilePasswordCache, fullZFilePasswordCache)
    const cache = options.ignoreTempPassword
      ? zfilePasswordCache.value
      : fullZFilePasswordCache.value

    return getMatchedPassword(cache, activeStorageKey, currentPathValue)
  }

  const getSharePathPwd = (
    shareKey: string,
    path?: string | null,
    shareBasePath?: string,
    ignoreTempPassword?: boolean
  ): string => {
    if (!shareKey) {
      return ''
    }

    const currentPathValue = concatPath('/', shareBasePath || '/', path || '/', '/')
    initSessionCacheFromPersistent(zfileSharePasswordCache, fullZFileSharePasswordCache)
    const cache = ignoreTempPassword
      ? zfileSharePasswordCache.value
      : fullZFileSharePasswordCache.value

    return getMatchedPassword(cache, shareKey, currentPathValue)
  }

  const clearPwdCache = () => {
    zfilePasswordCache.value = {}
    fullZFilePasswordCache.value = {}
    zfileSharePasswordCache.value = {}
    fullZFileSharePasswordCache.value = {}
    toast.success('密码缓存已清空')
  }

  const getPwdCacheList = (): PwdCacheItem[] => {
    return [
      ...collectCacheList('normal', zfilePasswordCache.value, fullZFilePasswordCache.value),
      ...collectCacheList(
        'share',
        zfileSharePasswordCache.value,
        fullZFileSharePasswordCache.value
      ),
    ]
  }

  const removePwdCacheItem = (
    storage: string,
    pattern: string,
    scope: PasswordCacheScope = 'normal'
  ) => {
    if (scope === 'share') {
      removePasswordCacheItem(
        zfileSharePasswordCache,
        fullZFileSharePasswordCache,
        storage,
        pattern
      )
      return
    }

    removePasswordCacheItem(zfilePasswordCache, fullZFilePasswordCache, storage, pattern)
  }

  return {
    putPathPwd,
    putPathPwdByPath,
    putSharePathPwd,
    getPathPwd,
    getSharePathPwd,
    popPassword,
    clearPwdCache,
    getPwdCacheList,
    removePwdCacheItem,
  }
}
