# tree-sitter-san & zed-san — Zed 扩展 + tree-sitter 语法

monorepo：
- `grammars/tree-sitter-san/` — `.san` 文件的 tree-sitter grammar（含 external scanner）
- `languages/san/` + `extension.toml` — Zed 扩展配置、高亮 query、注入规则

## 本地开发

### 1. 生成 parser

```fish
cd grammars/tree-sitter-san
pnpm install                  # 装 tree-sitter-cli 到本目录 node_modules
pnpm exec tree-sitter generate # 产出 src/parser.c 和 src/grammar.json
pnpm exec tree-sitter test     # 跑 test/corpus 下的样例
```

`tree-sitter generate` 报错 = grammar.js 写错了（左递归、token 规则冲突等），这是最常见的失败点。

### 2. 在 Zed 里加载

Zed → `cmd-shift-p` → `zed: install dev extension` → 选择仓库根目录 `zed-san/`。
打开 `grammars/tree-sitter-san/examples/hello.san`，应该能看到：
- `<template>` / `<script>` / `<style>` 标签名加粗（keyword 配色）
- `s-if` / `s-for` / `s-on:keyup` 等指令以 builtin 函数色显示
- `:disabled` / `@click` 中的 `:` `@` 单独着色
- `{{ title }}` 内表达式按 JS 语法高亮（注入生效）
- `<script>` 块按 JS 高亮，`<style>` 块按 CSS 高亮

## 当前能力

| 项 | 状态 |
|----|------|
| SFC 三段（template/script/style）切分 | ✅ |
| s-* 指令、`:bind`、`@on` 简写 | ✅ 高亮 |
| `{{ }}` 与 `{= =}` 表达式（带 JS 注入） | ✅ |
| 自定义组件 (kebab-case) 颜色区分 | ✅ |
| 括号自动配对 / `<!-- -->` 注释切换 | ✅ |
| `<script lang="ts">` | ❌ 后续 |
| Language Server (Volar 类) | ❌ 后续 |

## 发布到 Zed extension registry

发布前把 `extension.toml` 里的：

```toml
[grammars.san]
path = "grammars/tree-sitter-san"
```

改为：

```toml
[grammars.san]
git = "https://github.com/<you>/tree-sitter-san"
rev = "<commit-sha>"
```

并将 grammar 推送到独立的 GitHub repo（Zed registry 要求 grammar 必须能从 git 拉取）。
