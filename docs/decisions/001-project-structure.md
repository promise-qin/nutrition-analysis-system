# ADR 001：项目规范结构选型

日期：2026-12-02
状态：已接受

## 背景

为 VibeCoding 软件项目（三端互通：Web / Windows 桌面联网+离线 / 移动端）建立规范结构。主力工具为 CodeBuddy（唯一）。基于三轮调研（VibeCoding 生态、andrej-karpathy-skills、CodeBuddy 官方文档五页直读）。

## 决策

1. **主事实源用 `CODEBUDDY.md` 而非 AGENTS.md**：CodeBuddy 官方推荐新项目统一用 CODEBUDDY.md，且存在 CODEBUDDY.md 时 AGENTS.md 不被读取。单工具现状下 AGENTS.md 为死重；将来跨工具时建薄 AGENTS.md 指针切换，成本≈1 文件。
2. **`specs/` 留仓库根，不并入 docs/**：Spec Kit `find_project_root` 靠根目录 `.specify/` 定位、OpenSpec 的 specs/+changes/ 亦在根——挪入 docs/ 断送 CLI 兼容；docs/=稳态知识，specs/=活工件（agent 相位读写、tasks 有勾选态），语义分界即导航；加载机制两者无差异（都不自动注入），统一管理无加载收益。已完成功能归档至 `docs/archive/specs/` 实现"统一管理"。
3. **四层模型**：L0 主事实源（CODEBUDDY.md+rules always）/ L1 宪法（constitution.md，相位时读不自动注入，避免与 always 规则双重维护）/ L2 过程工件（specs/+plans/ 双轨）/ L3 硬约束（checks/+hooks）。
4. **always 规则配额 3 条**（coding-discipline/testing/safety）：官方建议 3-5 条；端级与流程规范全部走 agent-requested（仅元数据注入，正文按需读）。
5. **记忆/规则/ADR 三分工**：官方事实——项目记忆存本机 `~/.codebuddy/projects/<projectId>/memory/` 不随仓库共享。故团队共享决策→ADR，个人偏好→记忆，团队约定→rules+CODEBUDDY.md。
6. **hooks 落位 `.codebuddy/settings.json`**（占位待技术栈）：PreToolUse 拦危险操作（退出码 2 物理阻断）；Stop 完成契约（lint+test 全绿才放行，官方"退出码 2 强制继续"是实现位）。

## 后果

- 正面：上下文预算受控（自动注入仅 CODEBUDDY.md+3 条 always+元数据）；SDD 工件与硬约束挂钩（tasks verify→checks→Stop hook）；跨工具迁移成本低。
- 负面/权衡：CODEBUDDY.md 锁定 CodeBuddy 方言（可接受，单工具现状）；hooks 实装延后到技术栈拍板；端级规则正文为空占位待填。
- 待办（2026-12-03 更新；**注记 2026-12-12**：hooks 与 checks 脚本已实装完毕——见增补三/五/六/九；**注记 2026-12-14**：frontend-web 正文已随 T15 治理回填落地（真实命令锚），desktop/mobile 挂切片 3——原待办仅余切片 3 项）：技术栈拍板后填 frontend-web/desktop/mobile 正文与 checks 脚本、实装两个 hook；specs 编号已定 000 留脚手架。

## 增补（2026-12-03）

- **memory/ 目录**：新增仓库级知识流水（decisions.md 轻量流水 / pitfalls.md 踩坑档案 / glossary.md 术语表）。与 ADR 分工：ADR=正式架构决策（编号+对比+结论），memory/decisions=一句话流水；与规则内"已知陷阱"节分工：规则内=行为级高频提醒（≥5 条时迁移至 pitfalls.md 归档）。
- **文档新鲜度待办（技术栈/CI 定后评估，现明确不做防遗忘）**：checks/ 加 doc-drift 检查（死路径/幽灵命令/矛盾文件，参考 agents-doctor 规则子集）；frontmatter last_reviewed 日期+阈值；SessionStart 注入新鲜度提醒。当前阶段以触发式维护替代（CODEBUDDY.md §4.5 四触发 + 宪法"文档即活工件"节：版本头/季度审查/关联文件同步检查）。

## 增补二（2026-12-03）：双注入 hook 引入

- **决策**：注册 SessionStart（inject_context.js）与 UserPromptSubmit（remind_core.js）两个注入类 hook（`.codebuddy/settings.json`）——**软送达**（程序保证文本必达上下文，内容仍靠模型遵循），解决长对话上下文膨胀导致的规则稀释遗忘（用户实测痛点：不开新对话时早期注入的规则全文被稀释）。
- **内容规范**：摘录式——SessionStart 动态读 constitution §Must Never（读失败兜底硬编码）；每轮提醒硬编码四原则+红线一行版（<300 字符）；边界标签 `[SESSION-CONTEXT]`/`[CORE-REMINDER]`（防误当用户指令+调试可辨）；防漂移义务入 CODEBUDDY.md §4.5（改规则/宪法→当次核对 hook 摘录）。
- **不做**：PreCompact 注入（观察双 hook 效果后再议，见待办）；PreToolUse/Stop 硬生效类仍待技术栈（D1）。

## 增补三（2026-12-03）：permissions 硬化（配置级，先于技术栈落地）

- **决策**：`settings.json` 增加 `permissions` 段（官方 Claude Code 式语法，语法来源=CodeBuddy CLI 权限规则文档）——**deny 档 7 条**：`.env`/`.env.local`/`secrets/**` 读取（宪法 Must Never #1）、`git push --force`/`rm -rf`（#2 可判定子集）、`Edit(.git/**)`、**`Edit(.codebuddy/**)` agent 自保护**（执行底必须是 agent 改不到的地方——防自改规则/配置绕过约束）；**ask 档 3 条**：npm/pnpm/pip install（新依赖人审的 ask 化）。
- **判定框架**（依据专项检索）：四条件全满足才硬化（不可协商/二元可判/工具边界表达/训练先验冲突）；"enforce the floor, instruct the ceiling"——四原则/SDD 流程/防注入判断型全部留指令层；误报实证（70-88%/密钥读取拦截 0 真泄露）指导检出点选择（密钥→CI 层非读取层）。
- **刻意不做**：curl|bash 模式拦截（IDE 沙箱+网络规则已覆盖）；克制型规则外置（先观察 CORE-REMINDER 软送达效果，不够再升级 ask——"同一错误第二次"原则）。
- **待实测**（新对话）：读 .env 应被拒、install 应触发询问卡片。Stop 完成契约+CI gitleaks 仍待技术栈（实施标准：位置匹配不整串 grep/onFailure block/拒绝消息给替代动作/启用前重放会话历史校准）。
- **现状（2026-12-07）**：`Edit(.codebuddy/**)` deny 两次独立实测（2026-12-04）未拦截 Edit 工具。官方文档核实：IDE 5.0 权限控制在"安全中心"（按路径对 read/modify/delete 设 Allow/Ask/Deny，下一轮 AI 回合生效），`settings.json` permissions 为 CLI 式 `Tool(pattern)` 语法——"配置放错执行层"为待验证根因假设（非实证）。hooks 明确支持 PreToolUse `matcher: "Write|Edit"` + `tool_input.file_path` + `permissionDecision: "deny"`。自保护改走 PreToolUse hook 路径，红绿验证后回填本节（见 pending-rules 2026-12-07 行）。
- **实装回填（2026-12-07 同日，PR #7）**：self_guard.js 落地（PreToolUse matcher Write|Edit）——保护集收窄为 `.codebuddy/hooks/`、`.codebuddy/settings.json`、`.git/`（执行底：门禁本体/注册表/分支读取源）；`rules/`、`skills/` 刻意放行（治理演进高频路径，已有 SYNC-DUTY+commit 门禁链守护，全目录 deny 卡死治理演进——范围决策见 decisions 流水）。红绿 22/22：保护集 10 形态 deny（含绝对/反斜杠/大小写变体）、例外与业务放行、边界输入放行、崩溃注入可观测。**防线实弹验证**：settings.json 的 `_comment` 更新被 self_guard 真实拦截（注册后当会话立即生效，超官方 FAQ"需新会话"口径——与 PostToolUse 即时生效实证同型）。`settings.json` 中 permissions 的 `Edit(.codebuddy/**)` deny 行暂保留（IDE 层若未来支持则双保险），文字性 `_comment` 更新因被拦截改走补丁流程由用户确认。

## 增补四（2026-12-03）：文档同步失效审计与堵漏

- **失效事实**：注入说明文档陈旧 5 轮（双 hook/permissions/memory 层/宪法版本头/渐进规范均未同步），而 §4.5 更新要求早已存在。
- **根因（四层）**：①同步对象清单未枚举（靠记忆执行必有遗漏，主因）②§4.5 纯软约束无机制提示（命中我们自己讨论过的"克制型规则纯文本合规率衰减"失效模式）③文档无新鲜度标记（陈旧不可见，用户追问才暴露）④"结构性变化"判定模糊。
- **堵漏**：①§4.5 枚举同步对象四项（README/CODEBUDDY 目录地图/注入说明文档/memory/README）②注入文档头部加 last_reviewed 自标（宪法已有 VERSION 头）③Stop hook 完成契约（D1）加轻提示"本轮改动 .codebuddy/、settings.json、memory/ →核对同步清单" ④本轮补齐欠账（注入文档大修至实态）。
- **教训入法**：软约束必衰减的又一实证——凡"必须当次做"的义务，要么枚举对象（降记忆负担），要么进硬层（Stop 提示），两者都比"写在规则里提醒"可靠。

## 增补五（2026-12-03）：漂移根治——机械检查 + Stop hook 提前实装

- **触发**：同步失效三连发（①注入说明陈旧 5 轮=增补四；②pitfalls 忘记补记；③memory/README 漏列 pending-rules.md——**该文件在 §4.5 枚举同步对象第④项内仍漏**）。枚举只解决"哪个文件要改"，不解决"内容改得对不对"——系统性失效，非个案。
- **决策**：实装 `checks/doc_consistency.js`（纯 Node 标准库零依赖，与 hooks 同构）+ Stop hook 挂载。C1 死路径（8 个核心治理文档反引号路径存在性）/ C2 memory 目录清单双向差集 / C3 关键声明断言（always 规则 frontmatter、双 hook 文件、settings 三事件、temp/.gitkeep 跟踪态、CODEBUDDY.local.md 不跟踪、secrets/ 不存在）/ C4 新鲜度（>90 天 warn）。把"同步义务"从义务性文本升级为机器可发现断言——**任何绝不允许漂移的内容，从文字提升为守卫**。
- **分类纠正**：增补四曾把 doc-drift 检查挂"技术栈/CI 定后评估"——错误分类。死路径/清单一致性/新鲜度是纯文件系统检查，零依赖（治理层已有 Node 运行时），当即实装。
- **不引入外部工具**（agentslint/ctxtruth/docrot 等）：safety 红线新依赖人审 + 本仓库无 package.json（命令/脚本类检查项不适用）+ 零依赖与 hooks 同构。外部工具检查项清单作为设计输入（即增补四既定"参考 agents-doctor 规则子集"）。
- **清单校验优先于清单生成**：否决 BEGIN/END 标记自动生成 memory/README 清单——README 保持人写职责描述，C2 校验已让漂移可发现，避免半机械产物的生成器维护成本。
- **升级路径**：Stop hook 初版 warn-only（HARD_BLOCK=false，脚本头开关）→ 验证一个会话零误报（重点：中文路径解析）→ 置 true 阻断（error → exit 2，漂移未处理不许收工）。顺序遵循"先 warn 建基线再升 required，反了会门禁形同虚设"的业界共识。无远端不做 CI；有远端后同一脚本直接复用为 CI 步骤。
## 增补六（2026-12-03）：义务三级落位法——信号层补齐（为什么规范定了却没执行）

- **触发（用户诊断）**：'行为机制没有自动处理规范要求，需要给出具体指令才会发现。'四层根因：①生效时间差（hook 变更需新会话加载，Stop 契约注册于本会话中途、三次收尾未跑）；②'当次做'义务在触发瞬间无信号，纯靠模型记得（实证：进计划枚举的同步全做了，未枚举的 memory/README 内容漏）；③条件触发型义务（改治理文件→核对同步）无机械对应物；④人侧节奏（批量定稿/开关升级）无触发器。
- **决策（义务三级落位法，缺一视为未规范化）**：凡'当次做'义务——①**当次计划枚举具体落点**（解决改哪个文件）；②**挂事件信号**（解决记得要做：PostToolUse 治理文件命中注入 SYNC-DUTY；SessionStart 注入治理待办行）；③**门禁**（解决必须做完：PreToolUse commit 门禁 + Stop 收尾契约）。信号已装、门禁观察期。
- **新增件**：post_tool_duty.js（PostToolUse+matcher Write|Edit，治理文件集命中注入 <200 字符提醒，未命中静默）；commit_gate.js（PreToolUse+matcher Bash，词法剥引号防 -m 消息误杀；HARD_BLOCK 从 doc_consistency.js 头部读取——单一事实源，Stop 与门禁单开关同步升级）；inject_context.js 尾部治理待办行（pending-rules 暂存计数+HARD_BLOCK 状态）。
- **设计依据（外部检索）**：exit 1 是非阻塞警告、仅 exit 2/permissionDecision:'deny' 真拦截（exit 1 静默失效是社区最常见坑）；deny 消息必须写下一步动作（agent 会照做，社区实测）；agent-gates 升级判据——同一天同一纪律被踩四次才 deny；环境缺失降级放行不误拦；用 Node 而非 jq（Windows Git Bash 无 jq，与既有 hooks 同构）。
- **修正（2026-12-04，终判后）：观察期 exit 1 → exit 2**——实证发现 exit 1 的 stderr 不传给模型（仅 IDE 警示），观察期沦为"无人观察"；exit 2 使 stderr 直达 agent（agent 自观察：见漂移详情修复后重试，误报即观察信号）。官方语义下 exit 2 在 PreToolUse 同时阻止工具执行——观察期即"带反馈的拦截"，agent 修复全绿后放行。**终判报告：PreToolUse 已接线（磁盘探针 4 行实证），此前"未触发"结论系 stderr 不可见误判。**
- **修正（2026-12-04，翻转时）：readHardBlock 读取源回归修复**——增补七把 CHECK_SCRIPT 改挂 run_all 时，readHardBlock 的读取对象被连带改为 run_all.js 头部，而 HARD_BLOCK 常量仍在 doc_consistency.js——正则不匹配 → 静默 fallback false → deny JSON 分支不可达（死代码）。修复：开关直读 doc_consistency.js（SWITCH_FILE 与 CHECK_SCRIPT 分离）。教训：**开关读取路径与检查执行入口必须分离，翻转类变更须红绿验证目标分支可达**。同日观察期零误报收束，HARD_BLOCK 置 true（含 render_facts 模板"观察期"硬编码字样修复）。
- **已知局限**：指令遵循仍是概率性——信号层提高命中率非 100%，HARD_BLOCK 翻转后门禁层才确定；本会话实证 PostToolUse 对 Edit 动态生效（优于官方 FAQ 口径的'需新会话'），但 Stop/PreToolUse 真实触发仍需新会话验证；子 agent 逃逸路径存在（社区实证）；hook 自身可被改——settings.json 虽有 Edit(.codebuddy/**) deny 规则，但实测未拦截（见增补三"现状"行），checks/ 暂无（观察）。
- **验证记录**：post_tool_duty 四场景（根级/子目录/业务/同名 README）全 PASS；commit_gate 三档（全绿放行/观察期 exit 1 警告/HARD_BLOCK 下 deny JSON）红绿复现；C3 扩展五事件四 hook 断言全绿；inject_context 治理待办行注入成功（总长 367 < 1500）。
## 增补七（2026-12-03）：双引擎检查链 + 事实镜像生成化——过时文本的结构性根治

- **触发（用户严肃指正）**：'如果我不询问你，又会产生过时性文本'——四次过时（README 状态段×2/testing 待实装/退出码文档）在 C1-C4 全绿灯下发生，结构性根因=事实镜像（状态/清单/能力描述）写成了人工散文，无任何事实锚点。
- **决策一（用户拍板）：完整引入成熟工具，在成熟工具上自研完善**——通用引擎+定制层架构。基座选型 @agentwares/agentsmd-lint（npm）：依赖审查（safety 红线）——registry 存在✓/发布者 @agentwares/维护者 umerbukhari✓/v0.1.2（2026-10-07 更新，年轻包如实标注）/仓库链接 github.com/agentwares/agentsmd-lint✓/MIT✓/507KB 零运行时依赖。调用方式 npx -y（不落 package.json，无锁定风险）；检查面：dead-path/跨文件矛盾/含糊措辞/陈旧标记/评分。已知豁免（技术栈未拍板的预期空位，不计失败）：missing-dev-env-instructions/missing-test-instructions。降级策略：工具不可用（网络/平台）→警告不失败（工具缺失≠漂移），不静默缺漏。
- **决策二：run_all.js 双引擎链**——①成熟引擎（agentsmd-lint，--file CODEBUDDY.md 入列，--min-score 60）②自研 doc_consistency（C1-C5 项目特有事实）。Stop hook 与 commit_gate 检查调用改挂 run_all（--hook 模式下跑自研层保持收尾轻量，HARD_BLOCK 联动语义透传）。checks/README 预留的总入口就此落地。
- **决策三：事实镜像生成化（render_facts.js + C5 货币性检查）**——两个高频过时点标记块化：README 当前状态段（GOV-FACTS：资产计数/能力实态）与注入说明 hook 事件表（HOOK-FACTS：从 settings.json 渲染）。四分支安全 upsert（spec-kit 同款，但**无标记报错不追加**——与 spec-kit 默认相反，追加是危险失败模式）；幂等（--write 连跑两次零 diff）；C5=干跑比对现文件，不一致即 error——**忘更新事实镜像=红=被 commit 门禁拦**（llms.txt 落后 311 commit 的直接对策：生成必须配货币性检查）。
- **决策四：四分法分类判据成文**（注入说明 §一）——治理文档段落写入前先分类：事实镜像（→标记块+C5）/时点快照（→CHANGELOG 免校验）/语义叙事（→人写+SYNC-DUTY）/外部引用（→C1）。对应 Q00/ouroboros 四分法：verify=C1/C3+成熟引擎；generate=render_facts+C5；trigger=SYNC-DUTY（文件级）+doc-map（代码级，待技术栈）；quarantine=specs 归档。
- **与增补五'否决清单生成'的边界澄清**：当时针对 memory/README 职责描述（语义叙事，人写收益高）；本次针对状态/计数/事件表（事实镜像，生成收益高）——判据即四分法，两决策不冲突。
- **验证记录**：C5 红绿（改 settings 事实不更新镜像→两处红→还原绿）；幂等（二次 --write 零变更）；双引擎链 exit 0（评分 B75>60，豁免项如实展示）；commit_gate 改挂 run_all 冒烟放行；agentsmd-lint 检出 CODEBUDDY §3 缺 install/test 命令=真实已知空位（技术栈拍板后补齐）。
- **待办**：pending-rules 暂存——doc-map 代码级触发映射（触发：ADR 002 manifest 落地）；agentsmd/ctxtruth 深度引入重评估（触发：package.json/pyproject 落地，走依赖人审，届时 npx 升级为锁定 devDependency）。
- **已知局限**：npx 首次拉包需网络（沙箱实测可用，2026-12-04 复跑确认：agentsmd-lint v0.1.2 正常输出，评分 75/B，无降级警告）；"本会话 hook 变更不生效"一说已修正（2026-12-04 磁盘探针终判：PreToolUse 事件实际已接线且每次 Bash 送达，此前"未触发"是误判——根因是 exit 1 的 stderr 按官方退出码语义不传给模型，观察期警告仅 IDE 侧可见，门禁检查链真实在跑；pitfalls 已记实证）。
## 增补八（2026-12-03）：悬空待办根治——'将来做'义务第④级落位与 session-close 引入

- **触发（用户发现）**：讨论中的待办未进待办记录。实证规律：规范类待办全部登记成功、行动类待办全部悬空——选择性失败沿登记处分类边界分布。
- **根因三层**：①登记处职能缺口（pending-rules 分类学只认领规范类，行动类无归属地）；②信号层漏落点（SYNC-DUTY 枚举的记录落点不含待办）；③对话传达错觉（对话回复'你需要做的'一节=会话内 todo 变体）。
- **决策一（用户拍板）：以引入成熟方案为主，同时本地化完善**——引入 pfangueiro/claude-code-agents 的 handoff skill（五节格式 canonical：Goal/Current Progress/What Worked/What Didn't Work/Next Steps，<100 行，已有则更新不覆盖）为 .codebuddy/skills/session-close/。本地化点：Next Steps 条目须同步登记 pending-rules 任务待办区；HANDOFF.md 入 gitignore（个人交接不入库）。
- **决策二：'将来做'义务第④级落位**——增补六三级落位法（枚举/信号/门禁）针对'当次做'；本增补补第④级：**将来做（等新会话/等用户操作/等触发条件）→ 登记处（pending-rules 任务待办区，带责任方+触发条件+完成标准）**。四级合计：枚举解决'改哪个'，信号解决'记得做'，门禁解决'必须做完'，登记处解决'将来别忘了'。
- **决策三：三处信号补齐**——SYNC-DUTY 落点清单加'该进待办的进待办'；SessionStart 治理待办行统计任务待办数（收尾/开工先看）；coding-discipline 补充准则第 9 条（收尾两清单：Left undone/Decisions for you——对话内承诺必须落文件）。
- **决策四：Stop 收尾自检**——doc_consistency --hook 模式输出收尾自检提示（悬空待办登记核对+两清单核对，软送达）；C3 加 session-close SKILL.md 存在断言。
- **生态依据**：Oxagen 收尾两清单；Cole Medin 两文件法（任务层）；lean-and-mean /endsession（会话边界绑定）；laurigates Stop hook（悬空待办检查，其 transcript 路线在 CodeBuddy 不可用故改为收尾自报+文件核对）；MSR 2026 requirement debt 占 agent 走捷径注释 27%。
- **已知局限**：两清单靠模型遵循（概率性）；Stop 门禁观察期且需新会话生效；HANDOFF.md 为个人文件不入库，团队协作时需另定交接物归属。
- **修正（2026-12-07 复核）**："Stop 门禁观察期"已过时——HARD_BLOCK 自 2026-12-04 起为阻断档（Stop exit 2 / commit deny JSON，见增补六修正）；"需新会话生效"与 HANDOFF 不入库两条仍适用。
## 增补九（2026-12-07）：挂起态承诺根治——待定事实登记表 + C6 事实引用检查

- **触发（用户追问）**：增补七（四分法+事实镜像+C5）已做过一次"过时文本结构性根治"，但 ADR 002 定案后仍有 15 处"待技术栈拍板"漏网，直到用户发现时 C1-C5 全绿。
- **根因**：漏网 15 处全部是同一类——"待 X 后做 Y"的**挂起态承诺**。四分法（事实镜像/时点快照/语义叙事/外部引用）没有这一类：它的性质是"X 发生那一刻，所有写了这句话的文件同时过时"，是**事件→批量失效**模型，与"按段落性质分类"正交，所以天然覆盖不到。三层防线逐一失效：①C1-C5 没有任何检查知道"技术栈"是一个待定事实；②SYNC-DUTY 文案是固定枚举四项（README/目录地图/注入说明/memory README），漏网 15 文件零个在四项里——枚举清单本身就是散文事实镜像，增补七批评过的模式；③ADR 002 落盘时改了 constitution/CODEBUDDY/README，但"技术栈已定"没有反向传播到引用者——**没有任何地方记录"哪些文件引用了这个事实"**。
- **决策一：登记表 + 标记 + C6**——`memory/open-facts.md`（id/事实/状态 open|decided/决策落点/日期）；文档引用待定事实一律写行内 `[fact:id]`，禁写"待 X 后 Y"散文；`doc_consistency.js` C6：id 未登记 → error；登记表 `decided` 但标记行仍含"待"字 → error。决策落地标准动作：登记表改 decided → 跑检查 → C6 红出所有引用者逐个修。**"待定事实"与"引用者"之间从此有可追溯链接**。
- **决策二：C4 覆盖面扩展到全部活文档 + 缺失即 error**——此前 C4 手写 5 个文件逐检（同款枚举模式），22 个活文档里 19 个无 `last_reviewed`。改为统一活文档集（与 C6 共用 `collectLiveDocs`，25 个）+ 缺 `last_reviewed` → error；>90 天 → warn。日期锚兼容 Markdown 引用行 / YAML frontmatter / `#` 注释。
- **决策三：SYNC-DUTY 与 §4.5 去枚举化**——提醒文案改为指向 `node checks/doc_consistency.js` 按红项修，不再手写同步对象清单；CODEBUDDY §4.5 同款枚举四项一并改为指向检查。
- **决策四：一句话护栏**——CODEBUDDY §4.7：文档与代码/ADR/登记表冲突时以后者为准，回复中列出不一致，不改代码迁就文档（arXiv 2610.30571：40 项目实证 agent 约 90% 盲从过时指令，比例为特定实验作机制参考）。
- **验证**：C6 探针 9 例（含登记表 open→decided 落地模拟：同一行自动由绿转红）；C4 探针 5 例（缺失 error / >90 天 warn / 门禁 deny）；门禁联动直驱（C6 红在场 → deny JSON 含 fact id）。实战模拟：000-scaffolding 建成时，16 处 `[fact:scaffolding-000]` 一次性红出精确到行。
- **已知局限**：①C6 只认标记，agent 新写"待 X 后 Y"散文而不打标记时抓不到——§4.8 写入纪律 + SYNC-DUTY 提醒是兜底非替代；②悬空词匹配为"待"字（首版只匹配"待定/待拍板"漏掉"待 000-scaffolding 实建"真实用法，探针用"待拍板"恰好命中而掩盖——pitfalls 已记）；③活文档集是代码枚举（`collectLiveDocs`），新增目录需同步——比手写清单好（单点定义），但仍是一处枚举。
