import DocumentTextIcon from '~icons/heroicons/document-text'
import KeyIcon from '~icons/heroicons/key'
import FolderIcon from '~icons/heroicons/folder'
import CogIcon from '~icons/heroicons/cog-6-tooth'
import type { StorageEditStepConfig } from '../types'

export const CONNECTION_BASIC_SUB_GROUP = 'connectionBasic'

export const STEPS: StorageEditStepConfig[] = [
  {
    key: 'basic',
    title: '基础信息',
    icon: DocumentTextIcon,
    groupKeys: [],
    systemFields: [
      'name',
      'key',
      'mountPath',
      'remark',
      'type',
      'enable',
      'galleryMode',
      'galleryAutoRatio',
      'galleryAutoMinImageCount',
      'searchEnable',
      'searchMode',
    ],
  },
  {
    key: 'connection',
    title: '连接信息',
    icon: KeyIcon,
    groupKeys: ['connection'],
    systemFields: [],
    hideWhenEmpty: true,
    defaultSubGroup: CONNECTION_BASIC_SUB_GROUP,
    defaultSubGroupName: '连接凭据',
  },
  {
    key: 'path',
    title: '选择路径',
    icon: FolderIcon,
    groupKeys: ['path'],
    systemFields: [],
  },
  {
    key: 'advanced',
    title: '增强配置',
    icon: CogIcon,
    groupKeys: ['proxy', 'advanced', 'network'],
    systemFields: [],
    hideWhenEmpty: true,
  },
]
