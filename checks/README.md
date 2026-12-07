# checks/ —— 可机械验证的检查脚本

> 用途：tasks.md 的 verify 步骤引用这里；Stop hook 完成契约调用这里。
> 命名：小写下划线（如 `lint_web.py`、`test_desktop.ps1`）；每脚本独立可执行、退出码 0/1/2（2=hook 模式 HARD_BLOCK 阻断，对齐官方 hook 语义）。
> 状态：**双引擎检查链已实装**（run_all.js 总入口）；lint/test 类入口待 000-scaffolding 实建（技术栈已定 ADR 002） [fact:scaffolding-000]。

> **last_reviewed: 2026-12-07**（活文档集统一要求，C4 守护；改内容时同步更新）

## 总入口：run_all.js（ADR 001 增补七，双引擎）

- 引擎 1（通用面）：@agentwares/agentsmd-lint（npx 零安装）——dead-path/跨文件矛盾/含糊措辞/陈旧标记/评分；--min-score 60 门槛；豁免项（000-scaffolding 实建前的预期空位）：dev-env/test 指令。不可用时降级警告不失败。
- 引擎 2（项目事实面）：doc_consistency.js（C1-C6，零依赖 Node）。
- 调用：`node checks/run_all.js`（日常）/ Stop hook 与 PreToolUse commit_gate 已改挂此入口（--hook 模式跑自研层）。

## 事实镜像生成：render_facts.js

- `node checks/render_facts.js --write`：再生成 README 状态段（GOV-FACTS）与注入说明 hook 表（HOOK-FACTS）标记块内容（四分支安全 upsert，无标记报错不追加，幂等）。
- 事实源：settings.json/rules frontmatter/checks 清单/HARD_BLOCK/memory 清单——结构化可读，非散文。
- C5 货币性检查：干跑比对现文件，事实变了忘更新即 error（被 commit 门禁拦）。

## 网络预热：github_warmup.sh（不是检查脚本，是 agent 工具）

- `bash checks/github_warmup.sh`：等待 `github.com` 的 git 传输链路进入稳定窗口再退出 0——沙箱出网经 LiteSandbox 代理 → 系统代理 → GitHub，`github.com` **阵发不可用**（可用性窗口阵发出现，冷窗口可持续 3 分钟以上），`api.github.com` 无此问题。详见 memory/pitfalls.md。
- 信号：对 `info/refs?service=git-upload-pack` 发无凭据请求，**返回 401 = 该次请求通**（不是错误）；**连续 2 次 401** 才算热（实测单次 401 后下一请求约半数失败，连续 2 次后 14/14 成功）。上限 24 次、间隔 4 秒（≈5 分钟）；超时 exit 1 并给出下一步。
- **只预热，不执行任何 git 网络操作**：commit_gate 只看外层命令文本，脚本内调 git 等于绕过"禁止 push main"门禁。用法固定为 `bash checks/github_warmup.sh && git push`（coding-discipline 第 10 条）。
- 零依赖：`bash` / `curl` / `git remote get-url`（仅取 URL）。不改代理配置、不碰凭据、不写死端口。
- 退出码：0 = 链路已热；1 = 超时未热 / 非 git 仓库 / 无 origin（2 保留给 hook 阻断，本脚本不用）。

## 已实装：doc_consistency.js（治理层漂移守卫）

运行：`node checks/doc_consistency.js`（日常）/ `--hook`（Stop hook 模式，HARD_BLOCK 开关在脚本头）。

| 检查 | 内容 | 档位 |
|---|---|---|
| C1 死路径 | 8 个核心治理文档反引号路径引用逐一存在性验证 | error |
| C2 清单一致性 | memory/ 实际 .md 文件 ↔ README 清单双向差集 | error |
| C3 关键声明 | always 规则 frontmatter、hook 文件、settings.json 五事件、temp/.gitkeep 跟踪态、local 不跟踪、secrets/ 不存在、session-close skill 存在 | error |
| C4 新鲜度 | 活文档集（25 个，与 C6 共用 collectLiveDocs）缺 `last_reviewed` → error；日期 >90 天 → warn；宪法 LAST_AMENDED_DATE / CHANGELOG 最新条目 >90 天 → warn | error / warn |
| C5 事实镜像 | README GOV-FACTS / 注入说明 HOOK-FACTS 标记块与 render_facts 干跑一致（结构化事实变了忘更新即红） | error |
| C6 事实引用 | 活文档中 `[fact:id]` 标记 ↔ memory/open-facts.md 登记表：id 未登记 → error；登记表 `decided` 但标记行仍含"待"字 → error（决策落地时顺标记找出所有引用者） | error |

设计原则：宁可漏报不误报（二元确定性→error；启发式→warn）。升级路径已完成：观察期 exit 2（agent 自观察）零误报收束 → **2026-12-04 HARD_BLOCK=true 阻断档**——commit 门禁 deny JSON 阻断、Stop exit 2 强制处理；误报回退=开关改回 false + pitfalls 登记 + 告知用户。Stop hook 同档（单开关，doc_consistency.js 头部）。检查项来源与决策依据见 ADR 001 增补五/六。

<!-- 规划中的脚本（000-scaffolding 实建后按真实工程建，不预写幽灵命令）：
lint_web     —— Web 端 lint
test_web     —— Web 端测试
lint_desktop / test_desktop —— 桌面端
test_mobile  —— 移动端
run_all      —— 总入口（Stop hook 完成契约用，纳入 doc_consistency）
-->
