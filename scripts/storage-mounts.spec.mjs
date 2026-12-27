import { expect, it } from 'vitest'
import { createMountTree, mountDirectory, mountHref } from '~/utils/storage-mounts'

const movie = { key: 'movie', name: '电影盘', mountPath: '/影视/电影' }
const hd = { key: 'hd', name: '高清盘', mountPath: '/影视/电影/分类/高清' }
const tv = { key: 'tv', name: '剧集盘', mountPath: '/影视/剧集' }
const legacy = { key: 'old', name: '资料' }

it('保持旧入口和后台顺序，虚拟目录只生成一次，父挂载可以晚于子挂载出现', () => {
  const tree = createMountTree([hd, legacy, tv, movie])
  expect(tree.rows('/').map((r) => r.name)).toEqual(['影视', '资料'])
  expect(tree.rows('/影视').map((r) => r.path)).toEqual(['movie', 'tv'])
  expect(tree.trail(hd.mountPath).map(mountHref)).toEqual([
    '/?mount=' + encodeURIComponent('/影视'),
    '/movie',
    '/?mount=' + encodeURIComponent('/影视/电影/分类'),
    '/hd',
  ])
  expect(tree.back('/影视').mountHref).toBe('/')
  expect(tree.back(movie.mountPath).mountHref).toBe('/?mount=' + encodeURIComponent('/影视'))
  expect(createMountTree([legacy]).enabled).toBe(false)
})

it('显式挂载点使用专属图标，保留传统存储源和虚拟目录的图标', () => {
  const child = { name: '子盘', key: 'child', mountPath: '/我的/1' }
  const parent = { name: '父盘', key: 'parent', mountPath: '/我的' }
  const tree = createMountTree([child, parent, legacy, movie])
  expect(tree.rows('/')).toMatchObject([
    { name: '我的', icon: 'mount' },
    { name: '资料', icon: 'root' },
    { name: '影视', icon: 'folder' },
  ])
  expect(tree.rows('/我的', [{ name: '1', type: 'FOLDER' }])).toMatchObject([
    { name: '1', type: 'ROOT', icon: 'mount', path: 'child', virtual: false },
  ])
})

it('父盘移除或不可见时降为虚拟目录，最后一个子盘消失后不再生成', () => {
  const tree = createMountTree([hd])
  expect(tree.rows('/影视')[0]).toMatchObject({ name: '电影', virtual: true })
  expect(tree.rows('/影视/电影/分类')[0].path).toBe('hd')
  expect(tree.resolve('/影视/电影/文件')).toBeUndefined()
  expect(createMountTree([]).list('/')).toEqual([])
})

it('根挂载与最深子挂载按目录段匹配，保留剩余路径并编码特殊字符', () => {
  const tree = createMountTree([movie, hd, { ...legacy, mountPath: '/' }])
  expect(tree.resolve('/')).toBe('/old')
  expect(tree.resolve('/影视/电影节')).toBe(
    '/old/' + encodeURIComponent('影视') + '/' + encodeURIComponent('电影节')
  )
  expect(tree.resolve(hd.mountPath + '/a #?')).toBe('/hd/a%20%23%3F')
  expect(tree.resolve('/影视/电影/../资料')).toBeUndefined()
  expect(tree.resolve('/影视/电影//资料')).toBeUndefined()
})

it('保留真实中间目录，挂载点遮挡同名项，返回时回到原存储源内目录', () => {
  const tree = createMountTree([movie, hd])
  const folders = [{ name: '分类', type: 'FOLDER' }]
  tree.rememberFolders('movie', '/', folders)
  expect(tree.rows(movie.mountPath, folders)).toEqual(folders)
  expect(tree.back(hd.mountPath).mountHref).toBe('/movie/' + encodeURIComponent('分类'))
  const files = [
    { name: '高清', type: 'FOLDER' },
    { name: '普通', type: 'FILE' },
  ]
  expect(tree.rows(mountDirectory(movie.mountPath, '/分类/'), files)).toMatchObject([
    { name: '高清', type: 'ROOT', path: 'hd' },
    { name: '普通', type: 'FILE' },
  ])
  expect(files[0].type).toBe('FOLDER')
  tree.rememberFolders('movie', '/', [])
  expect(tree.rows(movie.mountPath)[0]).toMatchObject({ name: '分类', virtual: true })
})
