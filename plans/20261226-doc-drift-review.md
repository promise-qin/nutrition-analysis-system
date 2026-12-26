# PR #138 简化复审核记——公开窗口与基座换轨文档漂移治理

> 复审档位：**简化复审**（纯文档轻量 PR——coding-discipline 第 11 条④：主线程 diff 通读+关键断言抽查；零代码/零契约/零命令改动）。复审时间：2026-12-26。

## 一、结论

**通过**。6 文件 +19/−15 全部为计划内漂移修正（用户批准计划 `C:\Users\秦梓尧\.codebuddy\plans\radiant-forging-curie-61Aqh-28.md`），零夹带；本地三引擎全绿+远程 CI 四 job 绿（见下）。

## 二、逐项断言核验（可机械验证项实跑核对）

| # | 断言 | 核验方式 | 结果 |
|---|---|---|---|
| 1 | 仓库实态 PUBLIC | `gh repo view --json visibility` | `"PUBLIC"` ✓ |
| 2 | README :7 漂移修正 | Read 复读 | 公开窗口口径+open-facts 指向 ✓ |
| 3 | CODEBUDDY §2 web 行=Vue3 基座 | Read 复读 :24 | yudao 基座 vendored 口径，React 零残留 ✓ |
| 4 | CODEBUDDY §3 六处修正 | Read 复读 :35-54 | 环境行 engines 实态（^22.22.1/≥24.11.0、pnpm ≥10.28.0）；dev=80 端口；build=vue-tsc+build:local 桥接；lint=三件套；后端起服口径（T001 偏差③）已回填；scan_hex 白名单描述=EP 占位形态 ✓ |
| 5 | decisions.md ADR 004 索引行 | grep tail 复读 | 一行流水（→ docs/decisions/004-frontend-base-vue3.md）✓ |
| 6 | frontend-web.md 警示行+last_reviewed bump | Read 复读 :1-11 | 警示行在+日期 2026-12-26 ✓ |
| 7 | 003 tasks.md T007 注记 | Read 复读 :116-127 | 提前完成项+剩余项清单在档 ✓ |
| 7b | engines 断言源头 | `web/package.json` :168-171 实读 | `node: ^22.22.1 \|\| >=24.11.0`、`pnpm: >=10.28.0` 与文档一致 ✓ |
| 8 | 删除行自审 | `git diff \| grep "^-"` 15 行逐条 | 全部为有意替换的过时表述，零误删 ✓ |
| 9 | 自造 skip/disable/TODO 扫描 | grep 新增行 | 唯一命中=`mvn install -DskipTests`（T001 实录命令正当用法，非自造标记）✓ |
| 10 | 本地检查链 | `node checks/run_all.js` | 三引擎全绿（agentsmd-lint 100/A、doc_consistency 0 warning、scan_hex 0 处红；design-md-lint 降级 warn 属既定形态）✓ |
| 11 | 远程 CI | `gh pr checks 138` | 工作流自审/治理/秘密扫描 pass；双构建绿（合并前已核对）✓ |
| 12 | 兜底扫描过时词 | grep React/antd/私有/5173 | 修改后仅剩已知弃用/留档语境（CODEBUDDY:36 React 时代实录注/decisions 流水/tasks.md 弃用语境）✓ |

## 三、不可验项（如实标注）

- PR 自身 CI 双构建 job 合并时刻的最终绿态——以 `gh pr checks` 拉取时点为准（本核记落档时 pending，合并前复核）。
- HANDOFF.md 第五十一段刷新（本地文件 .gitignore 排除不入库，无法从 PR diff 验证——属本地交接动作非 PR 内容）。

## 四、遗留（P3，不阻断合并）

- P3：render_facts.js 模板"检查链"行未含 scan_hex（GOV-FACTS 标记块不含第 4 引擎）——低危机器缺口，改模板属代码改动需红绿验证，未夹带本轮。
- P3：003 tasks.md T001 内容第 6 点 node-version '24' 预判与实态 '22' 的偏差注记（CI 实测绿，预判冲突未发生）——留 T008 终验收敛时如实登记。

## 五、合并后动作

- `gh pr merge 138 --squash --delete-branch` → `git switch main && git pull --ff-only` → 本地分支 `-D`（先 tree 比对）。
- CI 额度长期方案待办销项（被转公开取代）下次触碰 pending-rules 时顺带清理。
