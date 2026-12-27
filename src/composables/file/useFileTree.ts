import { loadFileListReq } from '~/api/home/home'
import useFileData from '~/composables/file/useFileData'
import { normalizeFilePath } from '~/composables/file/useFileLoading'
import useFilePwd from '~/composables/file/useFilePwd'
import useFileViewError from '~/composables/file/useFileViewError'
import useFileSearch from '~/composables/file/useFileSearch'
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import useRouterData from '~/composables/useRouterData'
import useStorageConfigStore from '~/stores/storage-config'
import { concatPath, concatPathAndEncodeAll } from '~/utils'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
import { mountDirectory, mountHref, type MountEntry } from '~/utils/storage-mounts'
import { shouldShowStorageRoot } from '~/utils/root-view'

interface Directory {
  source: string
  path: string
  name: string
}
type Branch =
  | { status: 'pending' }
  | { status: 'ready'; folders: Directory[] }
  | { status: 'error'; message: string; locked: boolean }
export interface TreeLine {
  id: string
  dir: Directory
  depth: number
  kind: 'site' | 'root' | 'mount' | 'folder' | 'notice' | 'error'
  current?: boolean
  expanded?: boolean
  pending?: boolean
  awaitingChildren?: boolean
  expandable?: boolean
  message?: string
  locked?: boolean
}
const key = (d: Pick<Directory, 'source' | 'path'>) =>
  !d.source && d.path !== '/'
    ? '?mount=' + d.path
    : concatPath('/', d.source, normalizeFilePath(d.path))
const site: Directory = { source: '', path: '/', name: '根目录' }
const mountedDir = (entry: MountEntry): Directory => ({
  name: entry.name,
  source: entry.folder?.source || entry.key || '',
  path: entry.folder?.path || (entry.key ? '/' : entry.path),
})
const foldersOf = (
  d: Directory,
  files: ReadonlyArray<{ name: string; displayName?: string; type: string }>
) =>
  files
    .filter((f) => f.type === 'FOLDER')
    .map((f) => ({
      source: d.source,
      path: concatPath(d.path, f.name),
      name: f.displayName || f.name,
    }))

export default function useFileTree(visible: Ref<boolean>, account: Ref<string | null>) {
  const { storageKey, fullpath, currentPath } = useRouterData()
  const router = useRouter()
  const { storageList, storageListLoaded, mountTree, virtualPath } = useHeaderStorageList()
  const { getPathPwd } = useFilePwd()
  const { onDirectoryListed, loadFile, loading } = useFileData()
  const { errorState } = useFileViewError()
  const search = useFileSearch()
  const config = useStorageConfigStore()
  const roots = computed(() => {
    const tree = mountTree.value
    const root = tree.nodes.get('/')
    return root ? [mountedDir(root)] : tree.list('/').map(mountedDir)
  })
  const chain = computed(() => {
    const tree = mountTree.value
    const path = [site]
    if (tree.home) path.push(roots.value[0])
    const mounted = storageKey.value ? tree.roots.get(storageKey.value) : virtualPath.value
    if (mounted) path.push(...tree.trail(mounted).map(mountedDir))
    else {
      const legacy = storageList.value.find((s) => s.key === storageKey.value)
      if (legacy) path.push({ name: legacy.name, source: legacy.key, path: '/' })
    }
    const source = path[path.length - 1]
    if (!source.source) return path
    for (const name of fullpath.value || []) {
      if (name)
        path.push({
          source: source.source,
          path: concatPath(path[path.length - 1].path, name),
          name,
        })
    }
    return path
  })
  const active = computed(() => key(chain.value[chain.value.length - 1]))
  const currentDirectoryListed = ref(false)
  const branches = shallowReactive(new Map<string, Branch>())
  const opened = reactive(new Set<string>(['/']))
  const showHome = computed(
    () =>
      mountTree.value.enabled ||
      shouldShowStorageRoot(config.globalConfig.rootViewMode, roots.value.length)
  )
  const removeBranch = (d: Directory) => {
    const id = key(d),
      prefix = id.endsWith('/') ? id : id + '/'
    for (const k of branches.keys()) if (k === id || k.startsWith(prefix)) branches.delete(k)
  }
  const load = async (d: Directory) => {
    const id = key(d)
    if (!d.source || id === active.value || branches.get(id)?.status === 'pending') return
    const pending: Branch = { status: 'pending' }
    branches.set(id, pending)
    try {
      const { data } = await loadFileListReq({
        storageKey: d.source,
        foldersOnly: true,
        path: d.path,
        password:
          d.source === storageKey.value && currentDirectoryListed.value ? getPathPwd(d.path) : '',
      })
      if (branches.get(id) === pending) {
        mountTree.value.rememberFolders(d.source, d.path, data.files)
        branches.set(id, { status: 'ready', folders: foldersOf(d, data.files) })
      }
    } catch (e) {
      if (branches.get(id) !== pending) return
      const code = getErrorCode(e)
      branches.set(id, {
        status: 'error',
        message: getErrorMessage(e, '目录加载失败'),
        locked: [
          constant.responseCode.REQUIRED_PASSWORD,
          constant.responseCode.INVALID_PASSWORD,
        ].includes(code),
      })
    }
  }
  onDirectoryListed(({ source, path, files }) => {
    currentDirectoryListed.value = true
    const d = { source, path, name: '' }
    branches.set(key(d), { status: 'ready', folders: foldersOf(d, files) })
  })
  watch(
    [storageKey, currentPath],
    ([source, path]) => {
      currentDirectoryListed.value = false
      if (!source) return
      const id = key({ source, path })
      if (branches.get(id)?.status !== 'ready') branches.delete(id)
    },
    { flush: 'sync' }
  )
  watch(account, (_, old) => {
    if (old) {
      currentDirectoryListed.value = false
      branches.clear()
      opened.clear()
      opened.add('/')
    }
  })
  watch(errorState, (e) => {
    if (e && storageKey.value) {
      currentDirectoryListed.value = false
      removeBranch(chain.value[chain.value.length - 1])
    }
  })
  watch(
    [chain, visible, account],
    ([path, shown]) => {
      if (shown) for (const d of path) opened.add(key(d))
    },
    { immediate: true }
  )
  const rows = computed(() => {
    const trail = chain.value,
      next = new Map(trail.slice(1).map((d, i) => [key(trail[i]), d]))
    const lines: TreeLine[] = []
    function visit(dir: Directory, depth: number) {
      const id = key(dir),
        current = id === active.value && (dir !== site || !storageKey.value),
        isSite = dir === site,
        branch = branches.get(id),
        known = next.get(id)
      const tree = mountTree.value
      const base = tree.roots.get(dir.source)
      const location = !dir.source ? dir.path : base && mountDirectory(base, dir.path)
      const folders = branch?.status === 'ready' ? branch.folders : known ? [known] : []
      const entries = location ? tree.list(location) : []
      const mounts = entries.filter(
        (entry) => entry.key || !folders.some((f) => f.name === entry.name)
      )
      const covered = new Set(mounts.map((entry) => entry.name))
      const children = isSite
        ? roots.value
        : [...mounts.map(mountedDir), ...folders.filter((f) => !covered.has(f.name))]
      const expandable = !isSite || children.length > 0
      const expanded = opened.has(id) && expandable
      lines.push({
        id,
        dir,
        depth,
        current,
        expanded,
        awaitingChildren:
          expanded && !!dir.source && !current && !branch && currentDirectoryListed.value,
        expandable,
        kind: isSite ? 'site' : dir.path !== '/' ? 'folder' : base ? 'mount' : 'root',
      })
      if (!expanded) return
      children.forEach((child) => visit(child, depth + 1))
      if (!dir.source) return
      if (current && errorState.value) {
        lines.push({
          id: id + '#status',
          dir,
          depth: depth + 1,
          kind: 'error',
          message: errorState.value.detail || errorState.value.title,
        })
      } else if (branch?.status === 'error') {
        lines.push({
          id: id + '#status',
          dir,
          depth: depth + 1,
          kind: 'error',
          message: branch.message,
          locked: branch.locked,
        })
      } else if (branch?.status === 'pending' || (current && !branch && loading.value)) {
        lines.push({
          id: id + '#status',
          dir,
          depth: depth + 1,
          kind: 'notice',
          pending: true,
          message: '正在加载子目录…',
        })
      } else if (branch?.status === 'ready' && !children.length) {
        lines.push({
          id: id + '#status',
          dir,
          depth: depth + 1,
          kind: 'notice',
          message: '无子目录',
        })
      }
    }
    visit(site, 0)
    return lines
  })
  function toggle(d: Directory) {
    const id = key(d)
    if (opened.delete(id)) {
      if (id !== active.value && branches.get(id)?.status === 'pending') branches.delete(id)
      return
    }
    opened.add(id)
    if (d !== site && id !== active.value && branches.get(id)?.status !== 'ready') void load(d)
  }
  async function navigate(d: Directory) {
    if (d === site && !showHome.value) {
      toggle(d)
      return false
    }
    if (search.showSearchResult.value) search.resetSearch()
    const dest = !d.source
      ? mountHref(d)
      : concatPathAndEncodeAll('/', d.source, d.path === '/' ? '' : d.path)
    if (router.currentRoute.value.fullPath === dest) {
      if (d !== site) loadFile()
      return true
    }
    return !(await router.push(dest))
  }
  function retry(d: Directory) {
    if (key(d) === active.value) loadFile()
    else void load(d)
  }
  return { rows, active, load, toggle, navigate, retry, storageListLoaded }
}
