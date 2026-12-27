import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const iconsDir = path.resolve(__dirname, '../src/assets/icons')
const outputFile = path.resolve(__dirname, '../src/components/FileTypeIcon.vue')

const args = process.argv.slice(2)
const includeAll = args.includes('--all')

function toPascalCase(str) {
  return str
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

function toValidVarName(name) {
  const pascalName = toPascalCase(name)
  if (/^\d/.test(pascalName)) {
    return 'Icon' + pascalName
  }
  return pascalName
}

const svgFiles = fs
  .readdirSync(iconsDir)
  .filter((file) => {
    if (!file.endsWith('.svg')) return false
    if (!includeAll) {
      return file.startsWith('file-type-')
    }
    return true
  })
  .map((file) => file.replace('.svg', ''))
  .sort()

const imports = svgFiles
  .map((name) => {
    const varName = toValidVarName(name)
    return `import ${varName} from '~icons/custom/${name}'`
  })
  .join('\n')

const mapEntries = svgFiles
  .map((name) => {
    const varName = toValidVarName(name)
    return `  '${name}': ${varName},`
  })
  .join('\n')

const componentContent = `<template>
  <component :is="iconComponent" v-if="iconComponent" v-bind="$attrs" />
</template>

<script setup lang="ts">
/** 由 scripts/generate-file-type-icon.js 自动生成。 */
import { computed, type Component } from 'vue'

${imports}
import MountedFolderIcon from '~/components/file/view/MountedFolderIcon.vue'

const props = defineProps<{
  name: string
}>()

const iconMap: Record<string, Component> = {
${mapEntries}
  'file-type-mount': MountedFolderIcon,
}

const iconComponent = computed(() => {
  let component = iconMap[props.name]
  if (!component) {
    if (import.meta.env.DEV && props.name && !props.name.endsWith('undefined')) {
      console.warn(\`[FileTypeIcon] Icon not found: \${props.name}, using fallback\`)
    }
    component = iconMap['file-type-file']
  }
  return component || null
})
</script>
`

fs.writeFileSync(outputFile, componentContent, 'utf-8')

const mode = includeAll ? '全部图标' : 'file-type-* 图标'
console.log(`✅ FileTypeIcon.vue 已生成，包含 ${svgFiles.length} 个${mode}`)
console.log(`   输出路径: ${outputFile}`)
