<template>
  <ZDialog
    v-model="visible"
    size="md"
    title="图标包格式"
    append-to-body
    dialog-class="zf-dialog-max-h-90 zf-dialog-body-scroll"
  >
    <div class="space-y-4 text-sm leading-6 text-regular">
      <p>把以下说明复制给 AI，再补充配色、风格和要替换的类型。只需提供想修改的图标。</p>
      <pre
        class="max-h-[50vh] overflow-auto whitespace-pre-wrap break-words rounded-zf-md bg-zf-tile p-4 text-xs leading-5"
        tabindex="0"
        >{{ guide }}</pre
      >
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
      <el-button type="primary" @click="copyToClipboard(guide, '已复制图标包生成说明')"
        >复制给 AI</el-button
      >
    </template>
  </ZDialog>
</template>
<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import { copyToClipboard } from '~/utils/models/util'
import { iconFamilies, iconParent } from '~/utils/file-icons'
import { choices } from '../file-icon-catalog'
import { attributes, darkAttributes, tags } from '../file-icon-assets'
const visible = defineModel<boolean>({ required: true })
const guide = [
  '请为 ZFile 生成可直接导入的 ZIP 图标包，包含以下要求涉及的所有文件，并检查每个引用。请按我指定的风格和文件类型生成。如果不能交付 ZIP，请逐一给出相对路径和完整文件内容。',
  '',
  '在 ZIP 根目录存放 UTF-8 的 manifest.json，图片放在 icons/ 等子目录。不要包外层文件夹，不要放入隐藏文件或其他格式。路径使用 / 分隔，每段只用英文字母、数字、下划线和短横线，文件名还可使用点。',
  '',
  '示例 manifest.json',
  JSON.stringify(
    {
      version: 1,
      icons: {
        folder: { light: 'icons/folder.svg' },
        archive: { builtin: 'file' },
        office: { builtin: 'office' },
        doc: { inherit: true },
      },
      extensions: {
        psd: { parent: 'image', light: 'icons/design.svg', dark: 'icons/design-dark.svg' },
        psb: { parent: 'image', inherit: true },
      },
    },
    null,
    2
  ),
  '',
  'version 固定为 1。icons 和 extensions 都必须是对象，允许为空。后缀规则优先于类型规则。extensions 的键只填小写后缀，不加点，匹配最后一个点后的内容。最长 32 位，首位为英文字母或数字，其余还可用 + - _，最多 256 个。',
  '独立图标规则必须在 light（通用 SVG 路径）和 builtin（内置图标键）中二选一。优先用同一个 SVG 内的夜间属性适配两种模式。夜间默认跟随通用图标，如需独立夜间图标，另写 dark（独立 SVG 路径）。',
  '',
  '可用的一级分类 ' +
    Object.entries(iconFamilies)
      .map(([key, title]) => key + '（' + title + '）')
      .join('、'),
  '子项跟随上级时，icons 的子项只写 {"inherit":true}。extensions 需要明确指定分类，如 {"parent":"image","inherit":true}。继承规则不能包含独立图片或夜间设置。独立后缀规则也可用 parent 指定分类。未配置的内置子项保留专属图标。',
  '子项与所属分类 ' +
    choices
      .filter((c) => iconParent(c.key))
      .map((c) => c.key + ' → ' + iconParent(c.key))
      .join('、'),
  '可用的内置图标键（icons 还支持 text，默认复用普通文件图标）',
  choices.map((c) => c.key + '（' + c.title + '）').join('、'),
  '',
  '单个 SVG 示例',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">\n  <path fill="#2563eb" data-dark-fill="#93c5fd" d="M2 5h8l2 2h10v13H2Z"/>\n</svg>',
  '请使用透明方形画布、统一留白和清晰轮廓，保证 20px 时可辨认。根节点必须指定上面的 xmlns 和有效的 viewBox。仅使用静态图形，不使用嵌套 svg、脚本、CSS、动画、外部资源、use、image、事件或 DOCTYPE。颜色用十六进制，可用 url(#id) 引用本文件渐变。夜间属性覆盖对应的白天属性，未指定时保持原值。',
  '可用标签 ' + tags,
  '可用属性 ' + attributes + ' ' + darkAttributes.join(' '),
  '可用夜间属性 ' + darkAttributes.map((k) => 'data-dark-' + k).join(' '),
  '单个 SVG 最大 256 KiB，嵌套不超过 32 层、最多 2048 个元素。图片合计不超过 10 MiB，ZIP 最多 650 项。manifest.json 最大 256 KiB。相同图标尽量引用同一文件。',
].join('\n')
</script>
