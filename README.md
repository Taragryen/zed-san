# zed-san — Zed 扩展（San.js 语言支持）

仓库布局：
- 本仓库 `zed-san/` —— Zed 扩展配置 + 高亮 query
- 配套 grammar 仓库 `tree-sitter-san/`（本地同级目录 `/Users/xshizhao/projects/tree-sitter-san`）—— `.san` 文件的 tree-sitter grammar

## 本地开发

### 1. 在 grammar 仓库里生成 parser

```fish
cd /Users/xshizhao/projects/tree-sitter-san
pnpm install                   # 装 tree-sitter-cli 到本目录 node_modules
pnpm exec tree-sitter generate # 产出 src/parser.c 和 src/grammar.json
pnpm exec tree-sitter test     # 跑 test/corpus 下的样例
```

每次改完 `grammar.js` 都要重新 `commit`，并把这边 `extension.toml` 里 `[grammars.san].commit` 同步成新的 commit SHA。否则 Zed 拉的是旧版本。

### 2. 在 Zed 里加载

Zed → `cmd-shift-p` → `zed: install dev extension` → 选择本仓库根 `zed-san/`。
打开 `/Users/xshizhao/projects/tree-sitter-san/examples/hello.san`，应该能看到：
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

发布前把 `extension.toml` 里：

```toml
[grammars.san]
repository = "file:///Users/xshizhao/projects/tree-sitter-san"
commit = "<本地 commit-sha>"
```

改为：

```toml
[grammars.san]
repository = "https://github.com/<你>/tree-sitter-san"
commit = "<commit-sha>"
```

并把 `tree-sitter-san` 仓库 push 到 GitHub（Zed registry 要求 grammar 可以从公开 git URL 拉取）。
