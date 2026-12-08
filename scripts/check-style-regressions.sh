#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

has_error=0
admin_page_dirs=(src/pages/admin)
admin_component_dirs=(src/components/admin)
business_dirs=(src/pages src/components)
frontend_dirs=(src/pages src/components src/layouts)
for dir in src/pro/pages src/pro/components src/pro/layouts; do
  if [[ -d "$dir" ]]; then
    frontend_dirs+=("$dir")
  fi
done
for dir in src/pro/pages src/pro/components; do
  if [[ -d "$dir" ]]; then
    business_dirs+=("$dir")
  fi
done
[[ ! -d src/pro/pages/admin ]] || admin_page_dirs+=(src/pro/pages/admin)
[[ ! -d src/pro/components/admin ]] || admin_component_dirs+=(src/pro/components/admin)

echo "[style-guard] 开始检查样式回归..."

empty_style_blocks="$(rg -nU '<style[^>]*>\s*</style>' src --glob '*.vue' || true)"
if [[ -n "$empty_style_blocks" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现空 <style> 块（请删除）："
  echo "$empty_style_blocks"
fi

deprecated_scrollbar_thin="$(rg -n 'zf-scrollbar-thin' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)"
if [[ -n "$deprecated_scrollbar_thin" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现已废弃类 zf-scrollbar-thin（请统一使用 zf-scrollbar）："
  echo "$deprecated_scrollbar_thin"
fi

overlay_dialog_deep="$(rg -n '(:deep|::deep|::v-deep)\(\.el-overlay-dialog\)' src --glob '*.vue' || true)"
if [[ -n "$overlay_dialog_deep" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现局部 :deep(.el-overlay-dialog) 覆盖（请移除，复用全局规则）："
  echo "$overlay_dialog_deep"
fi

deprecated_el_dialog_prefix="$(rg -n 'zf-el-dialog-' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)"
if [[ -n "$deprecated_el_dialog_prefix" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现已废弃前缀 zf-el-dialog-*（请统一使用 zf-dialog-*）："
  echo "$deprecated_el_dialog_prefix"
fi

deprecated_dialog_body_classes="$(rg -n 'zf-dialog-body-(pt-10|py-0|p0|py-5)' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)"
if [[ -n "$deprecated_dialog_body_classes" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现已移除的 dialog body 类（请改为局部样式或容器内处理）："
  echo "$deprecated_dialog_body_classes"
fi

deprecated_dialog_props="$(rg -nU '<ZDialog\b(?:[^>"'"'"']|"[^"]*"|'"'"'[^'"'"']*'"'"')*\s(v-bind)?:?(variant|large-radius|largeRadius|header-padding-x|headerPaddingX|content-padding-x|contentPaddingX|content-padding-top|contentPaddingTop)[\s=/>]' src --glob '*.vue' || true)"
deprecated_dialog_classes="$(rg -n 'zf-dialog-(p0|header-p2|content-pb0|rounded-xl|no-header-line)([^\w-]|$)|zf-dialog--(modern|large-radius)([^\w-]|$)|--z-dialog-' src --glob '*.vue' --glob '*.ts' --glob '*.scss' --glob '*.css' || true)"
dialog_shell_padding="$(rg -nU '(el-dialog__(header|footer)|zf-dialog__content)\)?\s*(,[^{]*)?\{(([^{}]*[\s;])?padding|[^{}]*@apply[^;]*\bp[xytrblse]?-)' src --glob '*.vue' --glob '*.scss' --glob '*.css' | grep -v '^src/components/common/dialog/ZDialog\.vue:' || true)"
if [[ -n "$deprecated_dialog_props$deprecated_dialog_classes$dialog_shell_padding" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现已移除的弹窗外壳写法（请改用 ZDialog 的 layout=\"default|flush|canvas\"）："
  if [[ -n "$deprecated_dialog_props" ]]; then
    echo "$deprecated_dialog_props"
  fi
  if [[ -n "$deprecated_dialog_classes" ]]; then
    echo "$deprecated_dialog_classes"
  fi
  if [[ -n "$dialog_shell_padding" ]]; then
    echo "业务代码不得覆盖弹窗 header / footer / content 的内边距："
    echo "$dialog_shell_padding"
  fi
fi

# Tailwind 任意值用下划线表示 calc 加减运算符两侧的空格。
bad_calc_spacing="$(rg -n '\[[^]]*calc\([^]]*([0-9a-z%)]\+|\)-[0-9]|(vh|vw|vmin|vmax|px|rem|em|pt|ch|fr|%)-[0-9])' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)"
if [[ -n "$bad_calc_spacing" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现 arbitrary calc() 运算符缺少空格（请用 _+_ / _-_ 包裹运算符）："
  echo "$bad_calc_spacing"
fi

legacy_semantic_alpha="$(rg -n '\b(bg-(page|surface)|border-border)-[0-9]+\b' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)"
if [[ -n "$legacy_semantic_alpha" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现旧的语义颜色数字色阶（请改用 bg-page/50、bg-surface/85、border-border/60 等 slash 写法）："
  echo "$legacy_semantic_alpha"
fi

legacy_admin_page_headers="$(rg -n 'admin-form-header|AdminFormHeader' src --glob '*.vue' --glob '*.ts' || true)"
if [[ -n "$legacy_admin_page_headers" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现已移除的后台旧页头（请使用 AdminPageHeader）："
  echo "$legacy_admin_page_headers"
fi

manual_admin_h1="$(rg -n '<h1([[:space:]>])' "${admin_page_dirs[@]}" --glob '*.vue' || true)"
if [[ -n "$manual_admin_h1" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现后台路由页手写 h1（请使用 AdminPageHeader）："
  echo "$manual_admin_h1"
fi

direct_elmessage="$(rg -n '\bElMessage\b' src \
  --glob '*.vue' --glob '*.ts' \
  | grep -v '^src/http/index\.ts:' \
  | grep -v '^src/composables/useToast\.ts:' || true)"
if [[ -n "$direct_elmessage" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现业务代码直调 ElMessage（请使用 useToast）："
  echo "$direct_elmessage"
fi

native_business_dialogs="$(rg -n '<el-dialog([[:space:]>]|$)' "${business_dirs[@]}" --glob '*.vue' \
  | grep -v '^src/components/common/dialog/ZDialog\.vue:' || true)"
if [[ -n "$native_business_dialogs" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现业务代码原生 el-dialog（请使用 ZDialog）："
  echo "$native_business_dialogs"
fi

focus_ring="$(rg -n '\b(peer-|group-)?focus(-visible|-within)?:ring-' src --glob '*.vue' --glob '*.scss' --glob '*.css' --glob '*.ts' || true)"
focus_ring_apply="$(rg -nU 'focus(-visible|-within)?\b[^{};]*\{[^{}]*@apply[^;{}]*\bring-' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)"
focus_ring="$(printf '%s\n%s' "$focus_ring" "$focus_ring_apply" | sed '/^$/d')"
if [[ -n "$focus_ring" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现用 ring 表示焦点（请使用 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp，被容器裁切时加 focus-visible:-outline-offset-2）："
  echo "$focus_ring"
fi

# Tailwind v3 的 outline-2 只设置宽度，还需要 outline 设置线型。
missing_focus_outline_style="$(rg -n '\bfocus(-visible|-within)?:outline-[0-9]\b' src --glob '*.vue' --glob '*.scss' --glob '*.css' --glob '*.ts' \
  | rg -v '\bfocus(-visible|-within)?:outline(-(dashed|dotted|double))?([[:space:]"'"'"';]|$)' || true)"
if [[ -n "$missing_focus_outline_style" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现焦点轮廓缺少 outline-style（请配套 focus-visible:outline，例如 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp）："
  echo "$missing_focus_outline_style"
fi

raw_page_color="$(rg -n 'var\(--el-bg-color-page\)|--zf-page-rgb' src --glob '*.vue' --glob '*.scss' --glob '*.css' --glob '*.ts' \
  | grep -v '^src/styles/design-system/variables\.scss:' \
  | grep -v '^src/components/md-preview/MarkdownContentPreview\.vue:' \
  | grep -v '^src/components/file/readme/DialogReadme\.vue:' \
  | grep -v '^src/components/file/preview/PdfViewer\.vue:' \
  | grep -v '^src/components/common/dialog/ManualCopyDialog\.vue:' || true)"
if [[ -n "$raw_page_color" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现直接使用页面背景色变量（请用 bg-page / bg-zf-tile；卡片、表头、chip 等弱底用 bg-zf-tile 或 var(--zf-tile-bg)）："
  echo "$raw_page_color"
fi

white_on_primary="$(rg -n '\bbg-zp(-dark)?\b[^"'"'"';]*\btext-white\b|\btext-white\b[^"'"'"';]*\bbg-zp(-dark)?\b|selection:text-white\b' src --glob '*.vue' --glob '*.scss' --glob '*.css' --glob '*.ts' || true)"
if [[ -n "$white_on_primary" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现主色实底上使用 text-white（请改用 text-on-zp）："
  echo "$white_on_primary"
fi

dashboard_shadow_override="$(rg -nU '<AdminDashboardSection\b[^>]*\bshadow-sm\b' "${admin_page_dirs[@]}" "${admin_component_dirs[@]}" --glob '*.vue' || true)"
if [[ -n "$dashboard_shadow_override" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现对 AdminDashboardSection 手写 shadow-sm（请移除，复用组件统一阴影）："
  echo "$dashboard_shadow_override"
fi

admin_color_baseline="scripts/admin-style-debt-baseline.tsv"
admin_physical_color_pattern='\b(bg|text|border|ring|from|via|to|placeholder)-(blue|indigo|purple|violet|sky|cyan|teal|orange|amber|yellow|green|emerald|rose|red|gray|slate|zinc|neutral)-[0-9]+(/[0-9]+)?'
admin_physical_color_issues=()

while IFS= read -r file; do
  [[ -z "$file" ]] && continue
  current_count="$( (rg -o "$admin_physical_color_pattern" "$file" 2>/dev/null || true) | wc -l | tr -d ' ')"
  allowed_count="$(awk -F '\t' -v file="$file" '$2 == file { print $1; exit }' "$admin_color_baseline")"
  [[ -z "$allowed_count" ]] && allowed_count=0
  if (( current_count > allowed_count )); then
    admin_physical_color_issues+=("${file}: 当前 ${current_count}，基线 ${allowed_count}")
  elif (( current_count < allowed_count )); then
    admin_physical_color_issues+=("${file}: 当前 ${current_count}，基线 ${allowed_count}，请同步下调基线")
  fi
done < <(find "${admin_page_dirs[@]}" "${admin_component_dirs[@]}" -type f \( -name '*.vue' -o -name '*.ts' -o -name '*.scss' -o -name '*.css' \) | sort)

while IFS=$'\t' read -r _count file; do
  if [[ -n "$file" && ! -f "$file" ]]; then
    admin_physical_color_issues+=("${file}: 文件已删除，请移除失效基线")
  fi
done < "$admin_color_baseline"

if (( ${#admin_physical_color_issues[@]} > 0 )); then
  has_error=1
  echo
  echo "[style-guard] 后台新增了物理颜色（请使用语义 token；存量债务只能减少）："
  printf '%s\n' "${admin_physical_color_issues[@]}"
fi

frontend_color_baseline="scripts/frontend-style-debt-baseline.tsv"
frontend_physical_color_pattern="$admin_physical_color_pattern"
frontend_physical_color_issues=()

while IFS= read -r file; do
  [[ -z "$file" ]] && continue
  current_count="$( (rg -o "$frontend_physical_color_pattern" "$file" 2>/dev/null || true) | wc -l | tr -d ' ')"
  allowed_count="$(awk -F '\t' -v file="$file" '$2 == file { print $1; exit }' "$frontend_color_baseline")"
  [[ -z "$allowed_count" ]] && allowed_count=0
  if (( current_count > allowed_count )); then
    frontend_physical_color_issues+=("${file}: 当前 ${current_count}，基线 ${allowed_count}")
  elif (( current_count < allowed_count )); then
    frontend_physical_color_issues+=("${file}: 当前 ${current_count}，基线 ${allowed_count}，请同步下调基线")
  fi
done < <(
  find "${frontend_dirs[@]}" -type f \
    \( -name '*.vue' -o -name '*.ts' -o -name '*.scss' -o -name '*.css' \) \
    ! -path '*/pages/admin/*' \
    ! -path '*/components/admin/*' ! -name 'admin.vue' | sort -u
)

while IFS=$'\t' read -r _count file; do
  if [[ -n "$file" && ! -f "$file" ]]; then
    frontend_physical_color_issues+=("${file}: 文件已删除，请移除失效基线")
  fi
done < "$frontend_color_baseline"

if (( ${#frontend_physical_color_issues[@]} > 0 )); then
  has_error=1
  echo
  echo "[style-guard] 前台新增了物理颜色（请使用语义 token；存量债务只能减少）："
  printf '%s\n' "${frontend_physical_color_issues[@]}"
fi

admin_root_components="$(find "${admin_component_dirs[@]}" -maxdepth 1 -type f -name '*.vue' | sort)"
if [[ -n "$admin_root_components" ]]; then
  has_error=1
  echo
  echo "[style-guard] 后台根级组件请移入 shared、业务域或页面 components 目录："
  printf '%s\n' "$admin_root_components"
fi

scss_blocks=()
while IFS= read -r block; do
  scss_blocks+=("$block")
done < <(rg -n '<style[^>]*lang="scss"[^>]*>' src --glob '*.vue' || true)
plain_scss_blocks=()

for block in ${scss_blocks[@]+"${scss_blocks[@]}"}; do
  file="${block%%:*}"
  rest="${block#*:}"
  start="${rest%%:*}"

  end="$(awk -v s="$start" 'NR>=s && /<\/style>/{print NR; exit}' "$file")"
  [[ -z "$end" ]] && end="$start"

  if (( end <= start )); then
    plain_scss_blocks+=("${file}:${start}")
    continue
  fi

  content="$(sed -n "$((start + 1)),$((end - 1))p" "$file")"

  if printf '%s\n' "$content" \
    | rg -q '\$[a-zA-Z_-]|@(mixin|include|use|forward|function|if|for|each|while)|#\{|&'; then
    continue
  fi

  if printf '%s\n' "$content" | rg -q '^[[:space:]]+([.#\[:]|[a-zA-Z]).*\{'; then
    continue
  fi

  plain_scss_blocks+=("${file}:${start}")
done

if (( ${#plain_scss_blocks[@]} > 0 )); then
  has_error=1
  echo
  echo "[style-guard] 发现 lang=\"scss\" 但未使用 SCSS 特性的样式块（建议改为普通 <style>）："
  printf '%s\n' "${plain_scss_blocks[@]}"
fi

ds_class_pattern='^[[:space:]]*\.(zf-icon-tile|zf-dashed-frame|zf-btn-mini|zf-kv-row)(--[a-zA-Z0-9_-]+|__[a-zA-Z0-9_-]+)?([[:space:].:,{]|$)'
ds_class_bare_def="$(rg -n "$ds_class_pattern" src --glob '*.vue' --glob '*.scss' --glob '*.css' \
  | grep -v '^src/styles/tailwind/components\.scss:' || true)"
if [[ -n "$ds_class_bare_def" ]]; then
  has_error=1
  echo
  echo "[style-guard] 发现 DS class 裸定义在 components.scss 之外（请迁入 src/styles/tailwind/components.scss 的 @layer components）："
  echo "$ds_class_bare_def"
fi

ds_registry_file="src/styles/tailwind/components.scss"
if [[ -f "$ds_registry_file" ]]; then
  ds_registered_list="$(rg -o '\.(zf-[a-z][a-z0-9_-]*|z-[a-z][a-z0-9_-]*)' "$ds_registry_file" \
    | sed 's/^\.//' | sort -u || true)"

  apply_lines=()
  while IFS= read -r line; do
    apply_lines+=("$line")
  done < <(rg -n '@apply[[:space:]]+[^;]+;' src --glob '*.vue' --glob '*.scss' --glob '*.css' || true)

  unregistered_apply_uses=()
  for line in ${apply_lines[@]+"${apply_lines[@]}"}; do
    [[ -z "$line" ]] && continue
    location="${line%%:*}"
    rest_after_file="${line#*:}"
    lineno="${rest_after_file%%:*}"
    content="${rest_after_file#*:}"

    apply_body="${content#*@apply}"
    apply_body="${apply_body%%;*}"

    for token in $apply_body; do
      clean="${token#!}"
      while [[ "$clean" == *:* ]]; do
        clean="${clean#*:}"
      done
      clean="${clean%%/*}"
      if [[ "$clean" == zf-* ]]; then
        if ! echo "$ds_registered_list" | grep -qFx "$clean"; then
          unregistered_apply_uses+=("${location}:${lineno}: 未注册 DS class: $clean")
        fi
      fi
    done
  done

  if (( ${#unregistered_apply_uses[@]} > 0 )); then
    has_error=1
    echo
    echo "[style-guard] 发现 @apply 引用未注册的 DS class（请先在 src/styles/tailwind/components.scss 添加定义）："
    printf '%s\n' "${unregistered_apply_uses[@]}"
  fi
fi

if (( has_error != 0 )); then
  echo
  echo "[style-guard] 检查失败。"
  exit 1
fi

echo "[style-guard] 检查通过。"
