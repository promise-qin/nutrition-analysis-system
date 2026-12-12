# ADR 003：提交纪律与 PR 工作流

日期：2026-12-07
状态：已接受

## 背景

ADR 002 定案后 12-04 至 12-07 间，26 个文件在工作区裸奔 3 天无人提交；拆分提交时发生两次数据险情（`git stash -u` 删掉 git 不跟踪的空目录；`git checkout HEAD -- <18 文件>` 前只备份了 7 个，11 个文件未提交改动被破坏性还原，靠 Edit 记录逐个重放才恢复）。根因不是"忘了 commit"，是**没有提交纪律**——CODEBUDDY §5 只定了 commit message 格式，"提交什么、何时提交、走什么分支、何时推送"全部空白。

用户要求充分搜索成熟规范后讨论定稿。三轮深度检索（提交内容 / 分支合并 / 提交推送节奏），来源分级：【官方】GitHub Docs、git-scm、Anthropic、Google eng-practices、npm/pnpm、腾讯 CodeBuddy；【惯例】多来源一致无官方裁决；【实践】个人/团队博客，方向参考。

**关键约束（核实）**：GitHub Free 个人私有仓库——PR 创建/合并/squash 完全可用（"Anyone with read access can create a pull request"）；**分支保护、required reviewers、code owners 是 Pro 功能**。"必须走 PR"无法在平台层强制。

## 决策

### 1. 提交什么、不提交什么

**判据**：Git 放"重建项目所需、且不能被重建的东西"。校验："fresh clone + README + lockfile 能否重建完全一样的环境？"【官方：微软 Azure DevOps / 12-factor】

| 应提交 | 绝不提交 |
|---|---|
| 源码、测试、文档、CHANGELOG、ADR | 密钥：`.env` `*.pem` `*.key` token |
| 配置模板 `.env.example`（只有变量名） | 构建产物：`dist/` `build/` `target/` |
| 依赖声明 + **锁文件**（`pnpm-lock.yaml`）【官方：npm/pnpm/Yann/actions-setup-node 口径一致】 | 依赖目录：`node_modules/` |
| 迁移脚本、Dockerfile、IaC | 编译二进制：`*.class` `*.jar` `*.exe` |
| `.gitignore` `.editorconfig` lint 配置 | 日志/缓存：`*.log` `.vite/` `coverage/` |
| **AI 指令文件**：`.codebuddy/` `CODEBUDDY.md`【官方：CodeBuddy 文档逐文件裁决】 | **`*.local.*`**：`CODEBUDDY.local.md` `settings.local.json` |
| | OS/IDE 本地状态：`.idea/` `.vscode/*`（反向排除 4 个共享文件）【惯例：github/gitignore 模板】 |

大文件【官方 GitHub】：>50 MiB 警告，>100 MiB 硬拒。安装包 → Releases；设计稿 → LFS；图标 → 直接进。**Git 不是备份工具。**

### 2. 提交时机（触发清单）

**commit 触发**（任一命中）：一个逻辑变更完成且检查链绿 / 改了 **3+ 文件** / **危险操作前**（`git checkout/stash/reset`、批量脚本、依赖升级）/ **会话收尾前** / 用户要求。经验法则：回退未提交改动会丢失 >50 行有意义工作 = 早该 commit。

**push 触发**：commit 后立即 push 当前分支；**切换上下文前**（任务/分支/机器/会话结束）必须 push。commit 是本地的，push 才是异地备份。`github.com` git 传输阵发不可用（见 pitfalls）：push 失败（502/schannel/Empty reply）不盲目重试，转 `node checks/github_api_push.js`（走恒稳的 `api.github.com`，逐对象 SHA 校验，2026-12-07 实装并 E2E 双验）；pull 失败等窗口或稍后重试——coding-discipline 第 10 条。

**WIP**：长任务用 `wip(scope): ...` 存档点，只在特性分支，合并前整理；`wip:` 永不进 main。

依据【官方：Anthropic《Effective harnesses for long-running agents》2025-11】：长跑 agent 的失败模式是"一次做太多 + 留下脏环境"，解法是每完成一个特性就 commit，让模型能用 git 恢复工作状态。Claude Code 文档明确 checkpoint 不捕获 Bash 命令，"与 git 配合而非替代"。本项目的两次数据险情正是此模式的实例。

### 3. 分支与 PR：全部走 PR

```
main（只接受 PR squash 合入）
  └─ agent/<slug>  特性分支，短命（≤1 会话），可多个 commit（含 wip:）
        → push 分支 → 自审 → gh pr create → 网页看一眼 → squash merge → 删分支
```

- **分支命名**：`agent/<slug>`（本项目单人 + agent，默认所有特性分支用 `agent/` 前缀——让 reviewer 打开前就知道是机器产出，可 `git branch --list 'agent/*'` 过滤）
- **main 规则**：禁止直接 push（门禁拦）；禁止 `push --force`（门禁拦）；只接受 PR squash 合入 → main 线性，一个 PR = 一个规范 commit。squash 后特性分支与 main 的 commit 祖先关系断开——本地删分支须 `git branch -D`（删前比对 `<branch>^{tree}` 与 `main^{tree}` 哈希一致确认内容已合入）
- **PR 标题 = Conventional Commits 格式**（squash 后直接成为 main 上的 commit subject）
- **PR 正文 = 信任摘要**【实践：Anthropic Claude Code 团队 / Mason AI Lab 模式】：改了什么/为什么/验证命令与结果/已知风险/刻意未做/回滚方式。模板 `.github/PULL_REQUEST_TEMPLATE.md`
- **仓库设置 Squash only**【官方 GitHub Docs：squash 适用"一个 PR = 一个逻辑变更"】：关掉 merge commit 与 rebase 按钮，避免选择疲劳
- **自审清单**（合并前 agent 执行并贴进 PR）：①`git diff --stat origin/main...HEAD` ②**先读删除行**（被删的错误处理是静默行为变更）③新增行 grep 自造规则 `skip|disable|block|TODO` ④单看规则/配置文件改动 ⑤重跑 `node checks/run_all.js` ⑥**合并前事实性复审**（独立证伪+主线程亲验，核记落 `specs/<NNN>/review-records/PR-<N>.md`——coding-discipline 第 11 条，2026-12-12 立规；轻量 PR 可简化复审但核记仍必须落）

> **增补二（2026-12-12）：合并前事实性复审纳入 PR 流程**。起因=T6 键序排序 P1 级机制归因失实经"自审+CI 绿"误当完整审视合入 main（PR #41→#43 补救）。新流程位插在"网页看一眼"与"squash merge"之间：`gh pr merge` 前完成独立证伪复审并落核记文件，P1 级发现修复闭环后才可合并。载体三层：coding-discipline 第 11 条（语义）+ PR 模板 checklist（模板）+ sdd-workflow §4（流程引用）。用户拍板软层承载（未实装 hook 拦截——机械门禁方案已预研，边界滥用时升级）。

### 4. 门禁扩展（`commit_gate.js` → git 操作门禁）

| 命令 | 规则 | 档位 |
|---|---|---|
| `git commit` | 消息格式（`MSG_ENFORCE=true`，deny）+ doc_consistency（已有） | — |
| `git commit` | subject `wip:` 且当前分支 main | deny |
| `git commit` | 任何 commit 且当前分支 main（第四规则） | deny："main 只接受 PR" |
| `git push` | 目标 main（非 `--delete`） | deny："main 只接受 PR 合入" |
| `git push` | 含 `--force`/`-f` 且目标 main | deny（独立规则） |
| `git push` | 目标特性分支 | 跑 doc_consistency，红则 deny |
| `git merge` | 在 main 上非 ff merge | deny："用 PR squash" |

push/merge/wip 新规则于 2026-12-07 翻 deny（`GIT_ENFORCE=true`：观察期自 `22e037d` 起 PR #1-#5 五周期零误报；同批 `COMMIT_RE` 补 `wip`——此前规范允许、门禁禁止的死条文，且"main 上 wip"规则被消息门禁前置拦截不可达）。误报回退=开关改回 false + pitfalls 登记 + 告知用户。第四规则"main 上任何 commit → deny"由用户拍板于 2026-12-07 加固（PR #7）——补齐"本地攒 commit 再绕路"盲区（pitfalls"分支盲区"条），main 从此只在 PR 合并时前进。

### 5. 粒度参考（不设硬门禁）

【官方：Google Small CLs】"100 行通常合理，1000 行通常过大"；文件数也算；Google 中位数 24 行、90% 变更 <10 文件。【惯例】PR ≤400 行 / ≤10 文件。**不要过度切分**：30×20 行让 reviewer 上下文切换成本爆炸——一个需求 3-7 个 commit。单人 + squash 时小 commit 的价值是**可回退、可 bisect**，不是可审。

## 后果

- **正面**：agent 每次 run 有独立分支，坏 run 可整段丢弃；main 历史线性且每个 commit 对应一个 PR，`git log --oneline` 即变更清单；commit 时机有触发清单，不再靠记性；push 有门禁。
- **①PR 在单人是自审仪式，不是协作**——搜索结论直言"单人无 reviewer，PR 的审是空的"。本方案用"自审清单 + PR 模板"把仪式变成检查点；若实战发现纯摩擦，退路是风险分级（低风险直推、agent 任务级 run 走分支）——这是被否方案 B。
- **②无平台强制**：Free 私有仓无分支保护，agent 可绕过门禁（`git push origin HEAD:main` 变体、改 hooks 路径）。门禁是"提高命中率"不是"不可能"。GitHub Pro（$4/月）可加真分支保护——~~等有第二人协作或需 CI 强制时再升~~（用户 2026-12-08 拍板**永久免费档**，见增补一：远程侧定位红绿可见，不靠升档买强制）。**包装绕过的现状（2026-12-07 修补后）**：链式（`&&` / `||` / `|`）与 `sh -c` 包装已堵（commit_gate 按引号感知分片检测，解析同用片段）；**任意 `.sh` 文件包装无法静态看穿**——如实记为已知局限，靠 coding-discipline 第 10 条规则层禁止，不假装堵住。**API 推送路径的防绕过**（`checks/github_api_push.js`，2026-12-07 实装）：脚本不经 git 传输，门禁看不见其内部——三层防线：脚本内 fail-closed 拒 main + commit_gate 显式识别脚本调用（视同 push，红绿 6 形态；**2026-12-08 识别收窄**：锚定 `node` 直调段首，文件名宽匹配误杀只读提及 `head`/`grep`/`cat`——只读放行、直调/链式/`-c` 展开仍视同 push，识别探针 11 例 + 全量回归 17 例零退化）+ 规则层；E2E 双验（新分支 4 commit、已有分支 1 commit，SHA 全一致）。
- **③每条 PR 多 2-3 步**（开分支 / 建 PR / 合并）——装 `gh` 后 agent 全程自动，人只需网页看一眼。
- **④ `.gitignore` 只补与工程栈无关的通用项**（`*.log` `.idea/` `.vscode/*` 反向排除）；`target/` `node_modules/` `dist/` 等防幽灵规则不预写。**落地注记（2026-12-12 T3/T8 实建核实）**：工程产物实际由 vendored `server/.gitignore` 与 `web/.gitignore` 各自承载，根目录零重复规则——义务履行路径优于本条预期（单工程目录自承载），根目录仅保留通用项与实建核实结论注释。

## 被否方案

- **A 维持直推 main**：最简单，但 agent 大 run 无隔离，坏 run 污染 main 后只能 revert；与 Anthropic / GitHub Copilot agent 官方行为（branch-per-task + Draft PR）相悖。
- **B 风险分级**（低风险直推，agent 任务级 run 走分支）：agent 的建议方案。用户选了更严格的全部 PR——理由是规则越简单越不容易被"这算低风险吗"的判断稀释。保留为退路。
- **C 预填链接代替 gh**：GitHub 官方支持 `compare/main...<branch>?quick_pull=1`，零新依赖，但每条 PR 人要点两次。用户选装 `gh` 换取 agent 全程自动。

## 验证

- `commit_gate` 新规则红绿：push 到 main → warn/deny；push 特性分支 + 文档绿 → 放行；push 特性分支 + 文档红 → deny；`push --force` main → deny；main 上 `wip:` commit → deny；main 上非 ff merge → deny
- 首个 PR（本 ADR 所在）走通全流程：标题规范格式、Squash 后 main 一个 commit、远程分支自动删除
- `.gitignore` 新规则 `git check-ignore -v` 命中，`.vscode/settings.json` 不命中
- 2026-12-07 翻 deny 红绿（PR #6，49/49 全绿、RED 档 17 例 flip 用例先行记录）：三条 deny 分支可达（push main 11 形态 / main merge 2 / main wip 2）；链式/`-c`/`+refspec`/heredoc/API 脚本/混合 force 全穿透；合规 push 放行；恒 deny 与消息门禁回归零退化；真实主题 13/13；崩溃注入例（catch exit 0 放行 + stderr 诊断含堆栈）与漂移注入例（deny→复原放行）；逐例断言 stderr 无 `[commit_gate] ERROR`

## 增补一：远程 CI 层（永久免费档，2026-12-08）

**背景**：PR 模板要求"run_all 全绿"此前是 agent 自证勾选（自己报告跑了）；GitHub Actions 让它变成远程机器判据。调研（2026-12-08，官方文档 + 实测口径）确认免费档私有仓能力边界：无分支保护/rulesets（API 实证 403）、无 secret scanning/push protection（Pro 个人仓亦无，需组织版 GHAS）、auto-merge 静默不生效。

**决策**（用户拍板：永久免费档 + 全面 CI 骨架）：
1. **CI 定位 = 红绿可见，不是远程强制**。合并阻断强制仍由本地三层防线承担（commit_gate PreToolUse / PR 纪律 / squash 流程）——三层防线架构自洽，CI 是第四层"远程镜像"，防止 PR 自证漂移。
2. **全面骨架 = 四类机器检查**（成熟项目的四支柱一次立起，构建面挂 000-scaffolding）：治理检查（run_all 双引擎）+ 工作流自审（actionlint 语法/语义 + zizmor 安全审计——"CI 审 CI"）+ 秘密扫描（gitleaks 官方 action，PR 增量 + 每周一全历史 schedule）+ 依赖治理（Dependabot 仅 github-actions 生态——只声明真实存在的生态，npm/maven 挂 000）。
3. **供应链加固三支柱**全应用：`permissions: contents: read` 顶层显式声明（默认只读）+ 第三方 action 钉完整 commit SHA + 版本注释（`gh api` 现取，禁抄旧值）+ 不可信输入不进 `run:` 脚本。
4. **`checks/run_all.js` 引擎 1 钉版本**：`@agentwares/agentsmd-lint@0.1.2`——本地与 CI 同版本可复现（与 `--min-score 60` 基线口径一致）。
5. **社区文件按成熟规范完整引入**：SECURITY.md（GitHub 安全政策标准结构；报告渠道 = 私有安全公告，处置流程"先轮转后清理"与 safety 红线一致）+ CODEOWNERS（官方语法；免费档不能强制 code owner review 但 PR 触碰敏感路径时自动请求 review——可用层）。CONTRIBUTING.md / CODE_OF_CONDUCT.md 暂缓：服务对象为外部贡献者，等价内容已由 CODEBUDDY/README/sdd-workflow 承载，重复引入违反单一事实源。

**验证**：PR `gh pr checks` 三 job 全绿（checks/audit/gitleaks）——audit job 全绿 = workflow 通过它自己引入的成熟标准（自审闭环）；合并后 main push 触发同一 workflow；下周一 schedule 首跑全历史扫描；gitleaks-action"个人仓免费"由首跑实证。
