<template>
  <component :is="iconComponent" v-if="iconComponent" v-bind="$attrs" />
</template>

<script setup lang="ts">
/** 由 scripts/generate-file-type-icon.js 自动生成。 */
import { computed, type Component } from 'vue'

import FileTypeApk from '~icons/custom/file-type-apk'
import FileTypeArchive from '~icons/custom/file-type-archive'
import FileTypeAudio from '~icons/custom/file-type-audio'
import FileTypeBack from '~icons/custom/file-type-back'
import FileTypeBat from '~icons/custom/file-type-bat'
import FileTypeCss from '~icons/custom/file-type-css'
import FileTypeCsv from '~icons/custom/file-type-csv'
import FileTypeDeb from '~icons/custom/file-type-deb'
import FileTypeDll from '~icons/custom/file-type-dll'
import FileTypeDoc from '~icons/custom/file-type-doc'
import FileTypeExe from '~icons/custom/file-type-exe'
import FileTypeFile from '~icons/custom/file-type-file'
import FileTypeFolder from '~icons/custom/file-type-folder'
import FileTypeGo from '~icons/custom/file-type-go'
import FileTypeHtml from '~icons/custom/file-type-html'
import FileTypeImage from '~icons/custom/file-type-image'
import FileTypeJava from '~icons/custom/file-type-java'
import FileTypeJs from '~icons/custom/file-type-js'
import FileTypeJson from '~icons/custom/file-type-json'
import FileTypeLess from '~icons/custom/file-type-less'
import FileTypeMd from '~icons/custom/file-type-md'
import FileTypeOffice from '~icons/custom/file-type-office'
import FileTypePdf from '~icons/custom/file-type-pdf'
import FileTypePhp from '~icons/custom/file-type-php'
import FileTypePpt from '~icons/custom/file-type-ppt'
import FileTypePy from '~icons/custom/file-type-py'
import FileTypeRb from '~icons/custom/file-type-rb'
import FileTypeRoot from '~icons/custom/file-type-root'
import FileTypeRpm from '~icons/custom/file-type-rpm'
import FileTypeRust from '~icons/custom/file-type-rust'
import FileTypeScript from '~icons/custom/file-type-script'
import FileTypeSh from '~icons/custom/file-type-sh'
import FileTypeSql from '~icons/custom/file-type-sql'
import FileTypeSvg from '~icons/custom/file-type-svg'
import FileTypeThree3d from '~icons/custom/file-type-three3d'
import FileTypeTs from '~icons/custom/file-type-ts'
import FileTypeTsx from '~icons/custom/file-type-tsx'
import FileTypeVbs from '~icons/custom/file-type-vbs'
import FileTypeVideo from '~icons/custom/file-type-video'
import FileTypeVue from '~icons/custom/file-type-vue'
import FileTypeXls from '~icons/custom/file-type-xls'
import FileTypeXml from '~icons/custom/file-type-xml'
import FileTypeYaml from '~icons/custom/file-type-yaml'
import MountedFolderIcon from '~/components/file/view/MountedFolderIcon.vue'

const props = defineProps<{
  name: string
}>()

const iconMap: Record<string, Component> = {
  'file-type-apk': FileTypeApk,
  'file-type-archive': FileTypeArchive,
  'file-type-audio': FileTypeAudio,
  'file-type-back': FileTypeBack,
  'file-type-bat': FileTypeBat,
  'file-type-css': FileTypeCss,
  'file-type-csv': FileTypeCsv,
  'file-type-deb': FileTypeDeb,
  'file-type-dll': FileTypeDll,
  'file-type-doc': FileTypeDoc,
  'file-type-exe': FileTypeExe,
  'file-type-file': FileTypeFile,
  'file-type-folder': FileTypeFolder,
  'file-type-go': FileTypeGo,
  'file-type-html': FileTypeHtml,
  'file-type-image': FileTypeImage,
  'file-type-java': FileTypeJava,
  'file-type-js': FileTypeJs,
  'file-type-json': FileTypeJson,
  'file-type-less': FileTypeLess,
  'file-type-md': FileTypeMd,
  'file-type-office': FileTypeOffice,
  'file-type-pdf': FileTypePdf,
  'file-type-php': FileTypePhp,
  'file-type-ppt': FileTypePpt,
  'file-type-py': FileTypePy,
  'file-type-rb': FileTypeRb,
  'file-type-root': FileTypeRoot,
  'file-type-rpm': FileTypeRpm,
  'file-type-rust': FileTypeRust,
  'file-type-script': FileTypeScript,
  'file-type-sh': FileTypeSh,
  'file-type-sql': FileTypeSql,
  'file-type-svg': FileTypeSvg,
  'file-type-three3d': FileTypeThree3d,
  'file-type-ts': FileTypeTs,
  'file-type-tsx': FileTypeTsx,
  'file-type-vbs': FileTypeVbs,
  'file-type-video': FileTypeVideo,
  'file-type-vue': FileTypeVue,
  'file-type-xls': FileTypeXls,
  'file-type-xml': FileTypeXml,
  'file-type-yaml': FileTypeYaml,
  'file-type-mount': MountedFolderIcon,
}

const iconComponent = computed(() => {
  let component = iconMap[props.name]
  if (!component) {
    if (import.meta.env.DEV && props.name && !props.name.endsWith('undefined')) {
      console.warn(`[FileTypeIcon] Icon not found: ${props.name}, using fallback`)
    }
    component = iconMap['file-type-file']
  }
  return component || null
})
</script>
