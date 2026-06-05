# zed-san — Zed 扩展（San.js 语言支持）

为 [San.js](https://baidu.github.io/san/) 单文件组件（`.san`）提供 Zed 编辑器的语法高亮、注入、括号配对和注释切换。

仓库布局：
- 本仓库 [`zed-san`](https://github.com/Taragryen/zed-san) —— Zed 扩展配置 + 高亮 query
- 配套 grammar 仓库 [`tree-sitter-san`](https://github.com/Taragryen/tree-sitter-san) —— `.san` 文件的 tree-sitter grammar

## 当前能力

| 项 | 状态 |
|----|------|
| SFC 三段（template/script/style）切分 | ✅ |
| s-* 指令、`:bind`、`@on` 简写 | ✅ |
| `{{ }}` 与 `{= =}` 表达式（注入 JS） | ✅ |
| 自定义组件（kebab-case）颜色区分 | ✅ |
| 括号自动配对 / `<!-- -->` 注释切换 | ✅ |
| `<script lang="ts">` 注入 TypeScript | ✅ |
| `<style lang="less\|scss\|css">` 注入对应样式 grammar | ✅（lang 对应的 Zed 语言扩展需自行安装） |
| 类型提示 / 跳转 / 补全（LSP） | ❌ 暂未实现 |
| 代码大纲（outline.scm） | ❌ 待补 |

## 安装

> 这个扩展尚未发布到 Zed extension registry。当前以 dev extension 形式安装。

```fish
git clone https://github.com/Taragryen/zed-san.git
```

Zed → `cmd-shift-p` → `zed: install dev extension` → 选择本仓库根目录。

## 本地开发

如果你想改 grammar 本身，需要克隆 grammar 仓库并安装 tree-sitter CLI：

```fish
git clone https://github.com/Taragryen/tree-sitter-san.git
cd tree-sitter-san
pnpm install
pnpm exec tree-sitter generate   # 重新生成 src/parser.c
pnpm exec tree-sitter test       # 跑 test/corpus 测试
git commit -am "..."
git push
```

每次 grammar 仓库 push 新 commit，都要回到本仓库把 `extension.toml` 里 `[grammars.san].commit` 同步成新的 SHA，再重新 `zed: install dev extension`，否则 Zed 拉到的还是旧版。

只改 `languages/san/*.scm` 或 `extension.toml` 不动 grammar 时，重新 install 就够了。

## 鸣谢

`languages/san/injections.scm` 的 lang 切换 pattern 借鉴自 [zed-extensions/vue](https://github.com/zed-extensions/vue)。
