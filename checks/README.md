# checks/ —— 可机械验证的检查脚本

> 用途：tasks.md 的 verify 步骤引用这里；Stop hook 完成契约调用这里。
> 命名：小写下划线（如 `lint_web.py`、`test_desktop.ps1`）；每脚本独立可执行、退出码 0/1/2（2=hook 模式 HARD_BLOCK 阻断，对齐官方 hook 语义）。
> 状态：**双引擎检查链已实装**（run_all.js 总入口）；lint/test 类入口由端级工程承载（web lint 已随 T11 落地 web/package.json、后端测试已随 T6 落地 OpenApiSpecTest——checks/ 侧不重复包装），CODEBUDDY §3 端级命令已随 T15 治理回填落位。

> **last_reviewed: 2026-12-26（T004 双轨化档）**（活文档集统一要求，C4 守护；改内容时同步更新——本次：色值执法双轨化[stylelint 轨+ESLint 轨+scan_hex 守卫三层]，scan_hex 段改写守卫角色；上一轮复审修复档[scan_hex 白名单 util.ts 改行级豁免→后随 PR #137 整文件白名单]）

## 总入口：run_all.js（ADR 001 增补七；002 T004 起三段链）

- 引擎 1（通用面）：@agentwares/agentsmd-lint（npx 零安装）——dead-path/跨文件矛盾/含糊措辞/陈旧标记/评分；--min-score 60 门槛（dev-env/test 豁免已随 T15 治理回填解除——CODEBUDDY §3 已有真实命令）。不可用时降级警告不失败。
- 引擎 2（项目文档面）：doc_consistency.js（C1-C13，零依赖 Node）。
- 引擎 3（设计事实面，002 T004/FR-023 验证层）：@google/design.md lint DESIGN.md——node 直调 `web/node_modules/@google/design.md/dist/index.js`（Windows 下 `design.md` bin 名与 .md 文件关联冲突，官方 README/PR #104 文档化的 dist 直调/designmd 别名同源通道）；**dist 缺失（CI checks job 不装 web 依赖/新克隆未 install）→ warn 降级不失败**（引擎 1 同款：工具缺失≠漂移）；exit 0=通过（3 条 contrast warn 为已知缺口：主按钮 #1677FF 4.10:1+两条语义色徽章，用户"先搭后调"拍板知情保留；errors>0 才 exit 1）。红绿两态实录：坏 token 引用（`{colors.surface}`→`{colors.nonexistent}`）→ broken-ref 3 errors → run_all exit 1 → 复原复绿（2026-12-22）。
- 调用：`node checks/run_all.js`（日常）/ `--gate`（PreToolUse commit_gate 调用，跳过引擎 1 与引擎 3——门禁语境只查文档漂移）；Stop hook 直调 `node checks/doc_consistency.js --hook`（不经 run_all——hook 模式免引擎 1 的 npx 延迟）。

## 禁改名注解扫描：prop_name_scan.js（C8 载体，双形态）

- 模块形态：doc_consistency.js require 本脚本挂 C8（单进程单退出码——ESLint 规则聚合同型）；CLI 形态独立可跑：`node checks/prop_name_scan.js`。
- 扫描自建代码中 @JsonProperty/@JSONField 改名注解与字段名不一致（plan C 坑 3：序列化名=字段名）；范围=T1 squash 锚点后新增 .java ∪ 工作区未跟踪 .java（vendored 红线不扫）。
- CLI 退出码：0=通过（含 git fail-open）；1=发现改名注解；2=空清单/读失败（fail-closed）。测试注入：`C8_FORCE_GIT_UNAVAILABLE=1` 走 fail-open 分支（验证用）。
- git 历史不可用（CI 浅克隆 fetch-depth:1）→ warn 跳过（fail-open，C4b 同先例）；本地全量生效。

## 色值扫描：scan_hex_colors.js（002 T005 / SC-001 机器化，已挂 run_all）

- **2026-12-26 T004 双轨化（当前形态）**：色值执法分三层——①**stylelint 轨**（`web/stylelint.config.js` 官方 `color-no-hex`，管 .vue style 块+.css/.scss，vendored 豁免 12 文件+`src/styles/**` 落 `web/.stylelintignore`）；②**ESLint 轨**（`web/eslint.config.mjs` 核心 `no-restricted-syntax` hex 选择器+官方 `vue/no-restricted-syntax`，管 .ts/.tsx/.vue script/template 表达式，vendored 豁免 13 文件）；③**本脚本=治理 job 零依赖守卫**（.ts/.tsx/.css 维持原扫描面，run_all 引擎 3b——checks job 不装 node_modules，两官方轨在 frontend job 跑，守卫保证治理 job 独立信号，纵深防御非重复建设）。豁免清单文件级枚举（拒绝目录前缀）三轨同哲学：枚举=我方代码/vendored 边界，新增业务文件自动受检；**豁免死键（上游删文件）属 advisory watch 例行核对项**（Polaris reportNeedlessDisables 哲学轻量等价）。
- `node checks/scan_hex_colors.js`：扫 `web/src/**/*.{ts,tsx,css}` 中硬编码 hex 色值字面量（**精确长度正则**——3/6/8 位定长，防注释片段误伤如 dept 页 "#8980"）；白名单=基座框架层文件+生成类型目录（PR #137 EP 占位重映射形态，T004 后转守卫角色维持不变）。**双轨已知检测面边界**（T004 校准实录，与下条 rgba() 边界同登记级）：①ESLint 轨 AST 整值匹配不覆盖组件 `color="#fff"` 静态属性与 UnoCSS `bg-[#fff]` 任意值类名（属性字符串非表达式容器——若纳入执法需 UnoCSS 规则或属性选择器扩展，非本任务范围）；②stylelint 轨 81 处红=AST 报告粒度（同行多 hex 聚合）；③SVG 资产（`src/assets/**/*.svg` 403/404/500 等含 `color="#hex"` 150+ 处）三轨均不覆盖——SVG 按图片资源等价物对待，属既定边界。
- CLI 退出码：0=通过；1=发现非白名单 hex（列 file:line:value）；2=读取失败（fail-closed）。零依赖纯 Node（CI 与本地同态可跑）。
- 红绿验证法：非白名单文件临时加一处 hex（如 `const c = '#a1b2c3'`）→ exit 1 → 删除复绿（T002 夹具同款纪律，实录见 specs/002-ui-design/tasks.md T005）。
- 已知检测面边界（PR 118 复审 P2-2 登记，2026-12-23）：rgba()/rgb() 函数式色值**不在检测面**（正则只匹配 #hex 字面量）——login 页 5 处 rgba(22,119,255,*) 属实态登记；调色决策（A1/A2/A3 定档）时须一并派生化改造，勿视为已由本脚本覆盖。

## 事实镜像生成：render_facts.js

- `node checks/render_facts.js --write`：再生成 README 状态段（GOV-FACTS）与注入说明 hook 表（HOOK-FACTS）标记块内容（四分支安全 upsert，无标记报错不追加，幂等）。
- 事实源：settings.json/rules frontmatter/checks 清单/HARD_BLOCK/memory 清单——结构化可读，非散文。
- C5 货币性检查：干跑比对现文件，事实变了忘更新即 error（被 commit 门禁拦）。
- 2026-12-18：GOV-FACTS"已实建/待定"行随 001 归档+顺序改写实调（001 补入已实建并标注归档；数据源闸门 specs/002→003 顺延——002 让位整体 UI 设计，用户拍板）。
- 2026-12-25：spec 相位扫描窗修复（Status 头扫描 slice(0,4)→slice(0,12)——_templates spec.md 结构中 Status 位于头部注释区之后，4 行窗漏扫致 003 显 unknown；003 spec Status 翻转 Approved 时激活发现，镜像已再生成核对）。

## 租户隔离验证：tenant_isolation.js（001 T12 / FR-007 / SC-002）

- **手动执行（需活后端，不接 run_all 链——run_all 零后端依赖的既有设计不破坏）**：`node checks/tenant_isolation.js`。前置：`docker compose up -d` 双容器 healthy + 后端启动（48080，健康检查见 CODEBUDDY §3 同口径）。
- 断言组①登录联通（无 tenant-id 头 400/错误密码非 0/正确登录 0/无 token 401）+ 断言组②隔离负向双路径（越权头 403 业务码拒绝 + 诚实头行级过滤 data:null 且 canary 无泄露）+ 正向控制（A 自读成功，防全拒绝假阴性）。测试租户自建路径（createTenant 自带管理员，种子租户 121/122 密码未知不可依赖）；幂等先删后建（2026-12-18 拍板，软删数据行级过滤不可见）。
- 退出码：0 断言全过；1 任一失败（跑完全量再报）。红绿验证法：临时改断言期望 → exit 1 → 复原复绿。
- 详见脚本头部注释（断言口径与 2026-12-18 调研参照来源）。

## API 后备推送：github_api_push.js（不是检查脚本，是 agent 工具）

- `node checks/github_api_push.js`（**无参数**，只操作当前分支）：`git push` 因 `github.com` 冷窗口失败（502/schannel/Empty reply）时用——走恒稳的 `api.github.com` 逐对象推送（blob → tree → commit → ref）。pull 不适用（等窗口或稍后重试）。详见 memory/pitfalls.md。
- 用法（coding-discipline 第 10 条）：先正常 `git push`，网络失败才转本脚本；不盲目重试。
- **SHA 一致性**：GitHub API 原样保留 author/committer 时区偏移与 message 字节（含尾换行）——脚本按本地 commit 精确字节重建，逐级比对 SHA，**远程 commit 与本地 SHA 完全一致，无需本地对齐**。任何不一致立即 fail-closed 中止（远端 ref 不动）。
- **防绕过"禁止 push main"三层**：脚本内 fail-closed 拒 main（ADR 003：main 只接受 PR squash）；commit_gate 显式识别本脚本调用（视同 push，main 上照走 push-main 规则）；规则层第 10 条。
- blob 上传走 `gh api --input` JSON body（`-f` 撞 Windows 命令行 32K 上限）；API 抖动自动重试 2 次；`force:false`（服务端拒非 ff，等价 git push 的 ff 检查）；新分支时校验首个 commit 的父在远程（stacked 分支须基分支先合并）。
- token 全程由 `gh` 从 keyring 注入，脚本不经手。
- 退出码：0 成功/无领先 commit；1 拒绝或失败（stderr 说明下一步）。

（2026-12-07 移除 `github_warmup.sh` 预热脚本——只能等窗口不能创造窗口，长冷窗口 20 分钟+ 失效；演进史见 pitfalls/CHANGELOG）
## 已实装：doc_consistency.js（治理层漂移守卫）

运行：`node checks/doc_consistency.js`（日常）/ `--hook`（Stop hook 模式，HARD_BLOCK 开关在脚本头）。

| 检查 | 内容 | 档位 |
|---|---|---|
| C1 死路径 | 8 个核心治理文档反引号路径引用逐一存在性验证 | error |
| C2 清单一致性 | memory/ 实际 .md 文件 ↔ README 清单双向差集 | error |
| C3 关键声明 | always 规则 frontmatter、hook 文件、settings.json 五事件、temp/.gitkeep 跟踪态、local 不跟踪、secrets/ 不存在、session-close skill 存在 | error |
| C4 新鲜度 | 活文档集（与 C6 共用 collectLiveDocs，动态计数不手写——2026-12-08 审计"25 个"漂移后去数字）缺 `last_reviewed` → error；日期 >90 天 → warn；宪法 LAST_AMENDED_DATE / CHANGELOG 最新条目 >90 天 → warn | error / warn |
| C4b 日期滞后启发式 | `last_reviewed` < 文件最后内容提交日（committer date，+08 墙钟 08:00 前合入算前一日）→ warn；`last_reviewed` > 今天 → warn。范围=活文档集 + specs/*/ 三件套。已知限制：①不剥离纯日期提交（Stop hook 10s 预算）——修日期须 bump 到**提交当日**（改到"昨天"会在提交瞬间又落后，自指噪声）；②跨日合入的 squash 会再触发（合入日不可预知，观察期接受）。测试注入：`DOC_CONSISTENCY_TODAY` 环境变量。2026-12-12 实装（pending-rules #8 ②，四批滞后实证收口）。**CI 行为差异**：checks job 浅克隆（fetch-depth:1）下 `git log` 仅见 HEAD，C4b 在 CI 为 fail-open（本地全量生效）；C7 不受影响（ls-files 基于 index） | warn（观察期，零误报后维持） |
| C5 事实镜像 | README GOV-FACTS / 注入说明 HOOK-FACTS 标记块与 render_facts 干跑一致（结构化事实变了忘更新即红） | error |
| C6 事实引用 | 活文档中 `[fact:id]` 标记 ↔ memory/open-facts.md 登记表：id 未登记 → error；登记表 `decided` 但标记行仍含"待"字 → error（决策落地时顺标记找出所有引用者） | error |
| C7 目录地图反向比对 | git ls-files 顶层实态（含已暂存）− README 规范结构树/CODEBUDDY §2 地图并集 − 豁免清单 → warn（实态有文档未列——第五轮审计反向盲区收口；正向死路径由 C1 反引号 token 覆盖）。2026-12-12 实装 | warn 观察期（零误报后升 error：函数内 warn→err 一行 + 登记） |
| C8 禁改名注解 | prop_name_scan.js 模块复用：自建代码（T1 squash 锚点 1ee71f6cc4 后新增 .java ∪ 工作区未跟踪）中 @JsonProperty/@JSONField 改名注解与字段名不一致 → error（plan C 坑 3，三端契约漂移源；T19 红绿实录已完成等价观察期，纯二元确定性）。git 历史不可用（CI 浅克隆）→ warn fail-open；空清单（锚点失效）→ error fail-closed。2026-12-14 入链（用户拍板：模块复用/error 档/CI fail-open） | error（git 不可用降 warn 跳过） |
| C9 EARS 句式 | specs/*/spec.md 功能需求节（_templates 豁免）：①含"系统应"的行必须匹配六句型定式（事件驱动/状态驱动/可选特性/异常/复合条件/无条件基线——EARS 官方五句型+组合，速查表 specs/_templates/spec.md）②一行一"系统应"③全 spec 句型多样性 ≥2 ④零 EARS 行=fail-closed 空转防护。校准对象 000 spec.md（Approved）。**范围决策（C9d）**：原待办"响应可测性锚点"经校准无法不误报机械化（合规行半数无机械锚定词）→ 归指令层（模板"可测性纪律"注释承载）。2026-12-15 实装（待办 #4 收口） | error |
| C10 doc-map 提醒 | 源码改动（git status 工作区+暂存，含未跟踪）触发关联治理文档检查：server/**→UPSTREAM.md / Controller+VO→openapi.json / web/package.json→CODEBUDDY / checks/*→checks/README / render_facts→README / hooks→context-injection——改码未触关联文档 → warn（提醒档非阻断：是否真需同步属判断层，机器只提醒"可能漏了"；commit 门禁 --gate 与 Stop hook 自动透传生效）。2026-12-15 实装（待办 #6 收口） | warn（提醒） |
| C11 计数双向比对 | ①ADR 清单：docs/decisions/README.md"现有"行 ↔ 目录实态（漏列/幽灵双向 error）②准则计数：CODEBUDDY §4.2"agent 工作流 N 条" ↔ coding-discipline §5 实数（漂移 error——12-08 审计 context-injection 漂移同型根治）。specs 相位结构化归 render_facts（GOV-FACTS"spec 相位"行，C5 守护）。2026-12-15 实装（待办 #15① 收口） | error |
| C12 C 系列表述单一事实源 | C1-Cx 范围表述 ↔ doc_consistency 源码 'C\d+' 字面量上限（**代码即事实源**）——8 活文档（CODEBUDDY×3/checks README/run_all×2/render_facts/README/ci.yml/context-injection/自身头注）双向比对：超前（承诺不存在的检查）/落后（新检查入链漏同步——PR #39/#57/#59 三次同型漂移形态）均 error；登记类文件（CHANGELOG append-only/specs 快照/memory 流水/docs/decisions ADR 时点叙事）豁免+历史叙事窄豁免（"事故形态/时点快照"精确词）。**已知限制**：只比对"C1-Cx"范围形态——逐项枚举（本表各行与正文"清单见"句）与部分范围（如"C8-C11 入链"）不在比对面，由 PR 模板自审条（2026-12-15 新增）+人工同步承载。2026-12-15 实装（漂移根因根治——首跑真漂移 12 处，含 context-injection:31 C1-C5 古董第四次漏网） | error |
| C13 暂存区活文档 bump | 暂存区有活文档内容改动但 `last_reviewed` 行与 HEAD 版相同 → error（不变量：内容变 ⇒ bump；覆盖 render_facts --write 再生 GOV-FACTS 后忘 bump 的事故形态——PR #63/#85/#102/#105 四次同型根治；C4b 只看已提交历史，提交前暂存区是盲区）。视角=仅暂存区（`git diff --cached`），部分提交天然不误挡；新文件不查（C4 覆盖）；git 不可用 → warn fail-open。已知代价：wip 存档点半成品文档需顺手 bump 一行。配套：render_facts --write 写入时输出提示行。2026-12-22 实装 | error（git 不可用降 warn 跳过） |

设计原则：宁可漏报不误报（二元确定性→error；启发式→warn）。升级路径已完成：观察期 exit 2（agent 自观察）零误报收束 → **2026-12-04 HARD_BLOCK=true 阻断档**——commit 门禁 deny JSON 阻断、Stop exit 2 强制处理；误报回退=开关改回 false + pitfalls 登记 + 告知用户。Stop hook 同档（单开关，doc_consistency.js 头部）。检查项来源与决策依据见 ADR 001 增补五/六。

<!-- 尚未建的脚本（端级测试入口，出现真实测试代码后按实态建，不预写幽灵命令）：
test_web     —— Web 端测试（T9/T11 后前端出现首个测试文件时定形态）
lint_desktop / test_desktop —— 桌面端（切片 3）
test_mobile  —— 移动端（切片 3）
（lint_web 已由 web/package.json `pnpm lint` 承载——T11 落地，checks/ 侧不重复包装；
  run_all 总入口已实装，见上方"总入口"节）
-->
