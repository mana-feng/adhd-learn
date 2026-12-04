# Markmap 工具

课程大纲已经迁到仓库根目录的 `课程大纲/`，写法和命令见那里的 README.md。

这个目录只放工具：
- `node_modules/`：markmap-cli（显示导图、热更新）和 remark（标准 Markdown 解析器）。
- `scripts/dump-tree.mjs`：用 remark 把 `课程大纲/` 解析成树，用来检查写法有没有被误读。

试点阶段（2026-11-21）的一个板块转换和逐节点校验，已经由 `scripts/outline/` 下的全量迁移和 `check_against_xmind.py` 取代。
