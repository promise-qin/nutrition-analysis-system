# 踩坑记录（pitfalls.md）

> 知识级完整踩坑记录：日期 + 现象 + 根因 + 规避法。
> **与三条 always 规则内"已知陷阱"节的分工**：规则内陷阱 = 行为级高频提醒（agent 每对话可见，保持精简）；本文件 = 完整知识档案（低频查档、不限长度）。
> **迁移规则**：某规则内陷阱累积到 ≥5 条时，将其迁移至本文件归档，规则内只留最高频的 1-2 条。

<!-- 格式：
## YYYY-MM-DD 标题
- 现象：
- 根因：
- 规避法：
-->

## 2026-12-03 治理文档同步失效（注入说明文档陈旧 5 轮）

- 现象：`docs/context-injection.md`（项目结构与上下文注入说明）落后实态 5 轮演进（双 hook/permissions/memory 层/宪法版本头/渐进规范均未同步），而 §4.5"及时更新"要求早已存在——靠用户追问才暴露。
- 根因：①"结构性变化时同步哪些文件"从未枚举，靠记忆执行必有遗漏（主因）②§4.5 纯软约束，无机制提示本轮改动是否触发同步义务——命中"克制型规则纯文本合规率衰减"失效模式 ③文档无新鲜度标记，陈旧不可见 ④"结构性变化"判定模糊。
- 规避法：同步对象枚举化（§4.5 列四项：README/CODEBUDDY 目录地图/注入说明文档/memory/README，不靠记忆）；文档头 last_reviewed 自标（陈旧可见）；Stop hook 加轻提示（D1 待实装）；凡"必须当次做"的义务要么枚举对象要么进硬层，不写在规则里了事。（决策与堵漏全文见 ADR 001 增补四；本条为坑档案位。）
- **连带教训（同日）**：踩坑本身的记录义务也可能被遗漏——本次失效审计后忘了写本文件，用户指出才补。同类教训：**记录义务与同步义务一样需要"落点明确"**，事后复盘类工作的收尾清单应包含"该进 pitfalls 的进 pitfalls、该进 ADR 的进 ADR"。

## 2026-12-03 枚举同步对象仍漏内容级同步（漂移第 3 次）

- 现象：`memory/README.md` 文件清单缺 `pending-rules.md`——该 README 恰是 §4.5 枚举的四个同步对象之一（第④项），对象在清单内仍漏。三天内同步失效三连发（注入说明陈旧 5 轮 → pitfalls 忘记补记 → 本条）。
- 根因：**枚举只解决"哪个文件要改"，不解决"内容改成什么样才算对"**——清单内容仍靠记忆维护，手工快照必然过时（违背 SSOT）；且所有同步义务均为义务性文本，无一条机械可判定。
- 规避法：清单类内容由机械校验守护——`checks/doc_consistency.js` C2（memory 目录双向差集）已让此类漂移"机器可发现"；Stop hook 挂钩后"发现即收尾阻断"（观察期 warn-only，HARD_BLOCK 升级路径见 ADR 001 增补五）。原则：**凡"必须当次做"的义务，要么枚举对象，要么进硬层——枚举了对象仍要给内容上守卫**。

## 2026-12-03 中文文件名的跨平台坑（结构评审补记）

- 现象：`git status` 输出中文路径为八进制转义（quotepath 乱码，如 `docs/\351\241\246...`）；另 macOS NFD vs Linux/Windows NFC 可致幽灵重命名。
- 根因：Git 默认 `core.quotepath=true` 转义非 ASCII 路径；agent glob/patch 跨平台容器对非 ASCII 路径兼容性参差。
- 规避法：**中文进内容不进路径**——文件名一律 ASCII kebab-case（本次两个文档已重命名：context-injection.md / vibecoding-research.md）；命名规范已成文 CODEBUDDY.md §5。

## 2026-12-03 hook 事件生效差异（会话中途注册）

- 现象：会话中途注册的 hook，PostToolUse（SYNC-DUTY）即时生效（本会话触发 10+ 次），但 PreToolUse（commit 门禁）与 Stop（收尾契约）未触发（两次 commit 无门禁 stderr、三次收尾无检查输出）。
- 根因：待查（官方 FAQ 只说"需新会话"，未区分事件类型；疑似不同事件的配置加载时机不同）。
- 规避法：**新 hook 上线后必须在新会话逐项验证触发**，验证结论回填注入说明 §八.1；本会话内不声称门禁"已生效"（只说"已注册"）。
- **实证补记（2026-12-04 门禁红测+matcher 排查+磁盘探针终判）**：脚本层全绿——模拟 PreToolUse 事件直驱 commit_gate.js（漂移在场）→ 观察期警告+exit 1 正确；但 agent Bash 真实 `git commit`（漂移在场）成功且零 `[commit_gate]` 输出，matcher "Bash"→"*" 切换同样零输出（需注意会话中改 matcher 可能因配置快照而不生效）。**终判（磁盘探针法）**：临时探针块记录到 PreToolUse 事件每次 Bash 调用真实送达（matcher-hit 4 行，含 `git commit --dry-run` 的 commit 检测路径命中）——**事件已接线，之前的"未触发"结论推翻**；真正的根因是 **hook stderr 对 agent 不可见属官方退出码语义设计**（官方文档附录 D：exit 1 的 stdout 被忽略、stderr 仅"作为警告显示"不传给模型；exit 2 才把 stderr 传递给 Agent）。观察期 exit 1 警告实际上一直在工作，只是 agent 看不到——HARD_BLOCK=true 后走 stdout JSON deny，对模型可见，门禁完整闭环。另实证 `Edit(.codebuddy/**)` deny 规则未拦截 Edit 工具修改 settings.json/safety.md（两次独立实测，权限硬层对 Edit 未生效；2026-12-07 核实官方文档：IDE 5.0 权限走安全中心，hooks 支持 PreToolUse Write|Edit deny——自保护改走 hook 路径，见 pending-rules 2026-12-07 行）。

## 2026-12-03 状态描述型文本的四次过时（结构根因）

- 现象：README"当前状态"两次落后实态、testing.md"技术栈定后实装"（Stop 已实装）、checks/README"退出码 0/1"（实际 0/1/2）——C1/C3/C4 全绿灯下发生（C4 只看日期不看内容、C1/C3 不查散文与事实的偏离）。
- 根因：**事实镜像写成了人工散文**——状态/清单/能力描述没有任何事实锚点，"记得回来改"是纯概率行为。
- 规避法：治理文档段落写入前按四分法分类（注入说明 §一）；事实镜像类走标记块生成（render_facts.js）+ C5 货币性检查（忘更新即红即被 commit 门禁拦）——结构性堵死，不靠记性。

## 2026-12-03 悬空待办：讨论中的待办未进登记处（结构根因）

- 现象：规范类待办（doc-map/agentsmd/AI 标注）全部登记成功；行动类待办（新会话验证/HARD_BLOCK 翻转/npx 验证/里程碑）全部悬空——选择性失败沿分类边界分布。此前的收尾清单教训（'该进 pitfalls 的进 pitfalls、该进 ADR 的进 ADR'）同样漏了'该进待办的进待办'。
- 根因：①登记处职能缺口——pending-rules 分类学只认领规范类待办，行动类无归属地；②信号层漏落点——SYNC-DUTY 枚举的记录落点不含待办登记；③对话传达错觉——待办写在对话回复'你需要做的'一节=会话内 todo 变体（对话是瞬时层，仓库才是持久层）。
- 规避法：pending-rules 双区化（任务待办区为行动类归属地）；SYNC-DUTY/治理待办行已补待办落点与计数；coding-discipline 第 9 条收尾两清单（对话内承诺必须落文件）；session-close skill 承担交接+悬空核对。原则：**说在对话里≠记在仓库里——承诺必须落盘才算登记**。

## 2026-12-04 单一事实源在"改挂检查入口"时被断（commit_gate 读错开关文件）

- 现象：翻转 HARD_BLOCK 前核查发现，`commit_gate.js` 的 readHardBlock() 从 `run_all.js` 头部读开关，但常量在 `doc_consistency.js`——正则不匹配 → 静默 fallback false → **deny JSON 阻断分支从未可达（死代码）**。若不核查直接翻转，commit 门禁会永远留在观察期而无人察觉。
- 根因：增补七把 CHECK_SCRIPT 从 doc_consistency 改挂 run_all 时，读取开关的代码用了同一变量——**开关读取路径与检查执行入口耦合在同一常量上**，改入口连带改了读取源；静默 fallback（读不到按 false 处理，本为防误拦）掩盖了断链。
- 规避法：开关读取路径（SWITCH_FILE）与检查执行入口（CHECK_SCRIPT）分离为两个常量；**翻转类/开关类变更必须红绿验证目标分支可达**（模拟 commit 事件直驱 hook，确认 deny JSON 真实输出），不能只验证"绿档放行"。

## 2026-12-07 拆分提交时的两次数据险情（stash 空目录 / checkout 未全量备份）

- 现象：①`git stash push -u` 清空工作区时把 **git 不跟踪的空目录** `docs/archive/specs/` 一并删掉，恢复后 C1 报死路径——暴露预存缺口：fresh clone 必然 C1 红（README/CODEBUDDY/specs/README 均引用该目录）。②为构造中间态执行 `git checkout HEAD -- <18 文件>`，但事前只备份了其中 7 个——其余 11 个文件的未提交改动被破坏性还原，靠本会话 Edit 记录逐个重放才恢复。
- 根因：①C1 依赖一个 git 不跟踪的空目录存在，与 `temp/.gitkeep` 同类问题但当时只处理了 temp/；②**破坏性 git 操作前没有"全量备份→校验备份完整→再操作"的三步纪律**，备份是按"我以为哪些文件混合了"做的，不是按 `git status` 全集做的。
- 规避法：①被 C1 引用的目录一律放 `.gitkeep`（docs/archive/specs/ 已补）；②**任何 `git checkout -- <path>` / `stash` / `reset` 前：`git status --short` 列全集 → 全部复制到 temp/ → `cmp` 逐文件校验 → 再操作**；③拆分提交优先用"从 HEAD 构造中间态 + 备份最终版"而非 stash（stash 对未跟踪文件/空目录有副作用）；④IDE `~/.codebuddy/file-history/<session>/` 保存了每次 Edit 前的快照（`<hash>@vN`），是误操作的最后一道恢复线——但快照是**改前版本**，恢复最终态仍需重放最后一次 Edit。

## 2026-12-07 探针用例镜像了实现者想象，漏掉真实用法（C6 首版悬空词盲区）

- 现象：C6 首版悬空词正则 `/待拍板|待定|待决|未决|未定|…/`，探针 9 例全过；但实战模拟（把 `scaffolding-000` 改 decided）时 16 处标记行 **0 处红**——真实文本写的是"待 000-scaffolding 实建""待 填""待启动"，"待"后面跟的是事件名，正则里没有。
- 根因：**探针数据来自我对"悬空词"的想象（"待拍板"），不是来自仓库里真实存在的文本**。testing.md 警告的"确认实现式弱测试"——测试恰好命中实现者脑中的形态，掩盖盲区。探针全绿给了虚假信心。
- 规避法：**悬空词/模式类检查的探针，用例必须从仓库 `grep` 真实样本抽取，不能手写想象样本**；修正后规则为"标记行含'待'字"（宽匹配，decided 事实的合规引用"见 ADR-002 [fact:x]"不含"待"，不误报）。另：模拟"决策落地"的端到端验证（登记表 open→decided 看引用者是否变红）比单元探针更接近真实，两者都要跑。

## 2026-12-07 沙箱代理对 GitHub 的 git 传输不稳定，gh api 稳定

- 现象：PR #1 合并后本地 `git pull --ff-only` 连续失败——`CONNECT tunnel failed, response 502` 与 `schannel: server closed abruptly (missing close_notify)` 交替出现，第三次重试才成功；同一时段 `gh api` 调用（PR 创建/view/查设置）连续成功零失败。本会话更早的 `git fetch` 也遇到过同样的 schannel 错误。
- 根因：沙箱出网走环境变量代理 `HTTPS_PROXY=http://127.0.0.1:57570`（直连 GitHub 不通）；git 传输端点（github.com 的 git 收发路径）经该代理转发时上游不稳定，而 `api.github.com` 路径稳定。本机网络环境事实，非配置错误。
- 规避法：①git 网络命令（fetch/pull/push）遇到 502/schannel 错误**直接重试 2-3 次，间隔 5-8 秒**，不要去改代理配置或凭据；②需要确认远程状态时优先用 `gh api` / `gh pr view`（稳定通道），不要依赖 `git ls-remote`；③`gh` 装在 `C:////Program Files\GitHub CLI\gh.exe`，沙箱 PATH 不刷新——用全路径调用。
