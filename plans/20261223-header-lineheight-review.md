# PR #124 复审核记——顶栏品牌名溢出根治

**复审模式**：简化复审（小修复——4 文件 41 行，纯样式值+文档，coding-discipline 第 11 条④豁免边界：无契约/命令改动；但含代码故红绿实录替代独立代理全流程的部分价值）。

**复审人**：主线程（diff 通读+净增行逐条核对+红绿实录在案）。

**日期**：2026-12-23。

## 复审方法与关键断言核验

- `git diff main...HEAD --stat`：4 文件 41 增 4 删——与 PR 描述"小修复"量级一致 ✓
- main.tsx 净增行逐条核对：6 个 `lineHeight` 显式声明（品牌名主行 20px/副行 14px/身份卡昵称 20px/角色副行 17px/pill 昵称 18px/Down 图标 14px）+注释全部指向根因与纪律——零无关改动（手术式修改验收）✓
- DESIGN.md：Do's 事故纪律 1 行+自检清单 2 行——三处纪律落位与 PR 描述一致 ✓
- CHANGELOG/pitfalls.md：事故档案完整（现象/根因/规避法三段式）✓

## 红绿实录（简化复审的核心替代证据）

- 几何审计脚本（mock 登录+全 header 文本节点 `getBoundingClientRect` 边界断言）：
  - **红态**（`git stash` 撤修复）：FAIL exit 1——offenders 2 项（品牌名主行 h=56/top=-28、副行 h=56），**精确复现用户报告的溢出形态** ✓
  - **绿态**（恢复）：PASS exit 0（offenders 零）✓
- 修复后几何实测：品牌名行 20px（top=11 居中）、副行 14px（top=31）、pill 36px（top 10~46 全在界内）——边界溢出节点数 0

## 验证命令与结果

- 四命令全绿：typecheck 0 错 / lint 0 error+25 存量 warn / build 1.87s / run_all exit 0（DESIGN.md lint 过、doc_consistency 0 warning）

## 不可验项清单

- 用户肉眼发现的事故原始截图（用户侧观察，无存档）——以红态复现的 offenders 数据为替代证据

## 结论

红绿两态精确闭环（复现=修复镜像）；diff 手术式可全追溯。**可以合并。**
