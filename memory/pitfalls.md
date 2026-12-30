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

## 2026-12-30 SQL 文件经 docker 管道执行中文双重编码（Git Bash→docker exec -i 通道）

- 现象：`web/sql/nutrition-menu.sql`（UTF-8，含中文菜单名）经 `docker exec -i <mysql> mysql < file` 执行后，`system_menu.name` 存成乱码（浏览器/JSON 中显示 `è¥å...»...` 形态）；HEX 实证 `C3A8 C290 C2A5…`——UTF-8 字节又被 utf8 编码了一次（双重编码）。同库同表既有中文（系统管理/基础设施）正常——差异在插入通道（历史行经官方客户端导入）。
- 根因：Git Bash 管道 `docker exec -i` 不带 TTY 时 mysql 客户端连接字符集默认非 utf8mb4（latin1）——SQL 文件里的 UTF-8 字节被服务端按"客户端发来 latin1"再转 utf8mb4 存储一次，编码翻倍；SELECT 时按原路径返回，肉眼看不出错，但 JSON API 输出/前端对比字面量时全乱。
- 规避法：①**中文 SQL 一律显式 `--default-character-set=utf8mb4`**（本次修复即用该通道 `UPDATE` 重写九行）；②插入含中文的行后**必须 HEX 抽查复核**（`SELECT id, HEX(name)`——ASCII 表名正常应无 C3/C2 前缀对）；③走查脚本对含中文断言失败且 console 零错时，优先怀疑存储编码而非页面渲染（本次 API JSON 落盘+node 解析三步定位）。

## 2026-12-29 删除源文件后 target 陈旧字节码致测试启动红（增量编译不清理孤儿 .class）

- 现象：004 T3 git rm demo 后端 53 文件后 `mvn compile` 绿，但 OpenApiSpecTest 上下文加载红：`NoClassDefFoundError: Demo03StudentErpPageReqVO`——MyBatis ClassPathMapperScanner 扫描 Mapper 注册表时踩到已删类的陈旧 .class。
- 根因：Maven 增量编译只按源文件增删 .class，**不清理"源已删而 target 里还有"的孤儿字节码**；`yudao-module-infra/target/classes` 残留 6 个 demo 类文件，运行期类路径扫描（MyBatis mapper 扫描/组件扫描）将其加载即炸。
- 规避法：①批量删除 Java 类的批次，契约/上下文测试前先清孤儿字节码：`find <module>/target/classes -path "*<deleted-pkg>*" -delete` 或干脆 `mvn clean`（代价 1 分钟，稳妥）；②此坑与 12-29"删 yaml 键运行红"同族——**编译绿≠测试绿≠运行绿**，防线都是 OpenApiSpecTest 的完整上下文启动（本例再次实证其价值：首跑红即拦截，未流入后续环节）。

## 2026-12-29 区段式脚本删除吞掉种子文件收尾语句（SQL 结构完整性）

- 现象：004 T2 种子 SQL 改写用"遇 `-- Table structure for` 边界收集区段"的脚本删除五张 yudao_demo 表区段——demo 表区段恰在文件末尾，循环无后续边界行触发，区段后的收尾 `SET FOREIGN_KEY_CHECKS = 1;` 被一并吞掉，且残留孤儿分隔注释行；行数统计与 id 计数全对，掩盖了结构破坏。
- 根因：按"下一张表注释"判边界的区段收集器对**文件末尾区段**无终止条件；同时验证只查了删除对象三零（grep demo 关键词），未查文件整体结构（BEGIN/COMMIT 配对、首尾语句成对）。
- 规避法：①区段式删除脚本必须处理 EOF 终止分支（buffer 兜底 flush 时校验区段后是否有非区段内容）；②SQL 大文件编辑后验证加**结构断言**：`BEGIN;`/`COMMIT;` 计数配对、文件首 `SET FOREIGN_KEY_CHECKS = 0;` 与尾 `= 1;` 成对、末行非注释残片；③终极验证用独立库全量导入（本次 t2_seed_verify 七项断言一次抓全 demo 零残留+导入零错误，代价 5 秒，远廉价于事后追查）。

## 2026-12-29 API push 中文路径 quotepath 转义致 trees API 422

- 现象：004 T1 删除 21 个中文名《芋道入门》md 后 `github_api_push.js` 连续 422 GitRPC::BadObjectState（tree 构建失败）；git push 同窗口网络不可用，两通道全断。
- 根因：`git diff-tree` 默认 `core.quotepath` 对非 ASCII 路径输出引号+八进制转义（`"server/...\343\200\212..."`），带引号的转义 path 送 GitHub trees API 无法与远程树匹配。历史 push 零踩雷是因命名规范"路径一律 ASCII"从未被打破——本批上游 vendored 教程 md 恰是中文名。
- 规避法：脚本内 `git diff-tree` 已修为 `-c core.quotepath=false`（commit 412e048）；通用教训：**删除/操作 vendored 上游的中文路径文件时，任何"解析 git 输出再送 API"的脚本都要显式关 quotepath**；本地 tree 的 SHA 校验链（fail-closed）保证了这类失配只报错不写坏远程。

## 2026-12-29 删 yaml 配置键触发 @Validated 嵌套字段校验红（编译绿≠运行绿）

- 现象：004 T1 删除 `application.yaml` 的 `yudao.web.admin-ui.url` 键（Java grep 零消费者），`mvn compile` 绿但 OpenApiSpecTest 上下文加载红：`WebProperties` 绑定校验失败 "Admin UI 不能为空"。
- 根因：①"零消费者"判定只 grep 了 Java 代码，漏了 yaml 内部 `${yudao.web.admin-ui.url}` 占位符引用（springdoc.swagger.url）——引用面是两层；②`@ConfigurationProperties @Validated` 嵌套字段 `adminUi` 有 `@NotNull`，无字段初始化器且 yaml 无键→绑定后 null→校验红。
- 规避法：①删配置键前 grep 范围必须含**同文件占位符**（`${key}` 形态）与其它 profile yaml；②`@Validated` properties 类的嵌套字段删除键时，检查字段是否有初始化器——上游模式是字段默认 `new Xxx()`（同文件 appApi/adminApi 先例），照抄即最小修复；③此案例即 OpenApiSpecTest 存在价值的实证：上下文启动断言抓编译期不可见的问题（本次会话计划风险节预判的"imports 残留盲区"验证机制顺带覆盖了此类）。

## 2026-12-23 antd Header line-height 继承致顶栏品牌名溢出
- 现象：顶栏品牌名双行文本垂直溢出 56px 头高（行盒 top=-28 实测）；用户肉眼发现，走查九组断言全过未抓到（内容断言 textContent 在场≠排版对）。
- 根因：antd `Layout.Header` 样式 `lineHeight: unit(headerHeight)`（56px）——为"单行标题直接撑满居中"的历史设计；CSS line-height 按计算值被子元素继承，未显式设行高的自绘文本 div 行盒恒 56px：单行侥幸居中（假安全），双行 112px 即溢出。同类结构在登录页卡片流内不炸——继承环境差异是隐蔽源。
- 规避法：①Header/Sider 等布局容器子树内自绘文本节点一律显设 lineHeight（DESIGN.md Do's 事故纪律+自检清单）②走查断言含几何验证（行盒边界 getBoundingClientRect vs 容器边界——审计脚本模板已沉淀 temp 一次性形态，纪律入 DESIGN.md）③Typography.Text 等组件文本也查——antd 组件默认行高在继承环境下同样被覆盖。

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

## 2026-12-07 github.com git 传输链路阵发不可用（gh api 稳定）

- 现象：PR #1 / PR #2 收尾时 `git pull` / `git push` 间歇失败——`CONNECT tunnel failed, response 502` / `schannel: server closed abruptly` / `Empty reply from server` 交替；本会话 push 连续 6 次、pull 连续 3 次（含一次 300 秒超时）失败后才通。同一时段 `gh api`（走 `api.github.com`）近乎零失败（20 次观测仅 1 次）。用户本机 PowerShell 手动 push 也经常失败（设备码登录两次超时第三次通）。
- 根因（VPN 关闭后对照实测，非推断）：沙箱出网经 CodeBuddy LiteSandbox 本地代理（`HTTPS_PROXY=http://127.0.0.1:<端口>`，**端口每会话不同**——57570 / 65299）→ 用户系统代理 → GitHub。`api.github.com` / `codeload.github.com` 经此链路稳定；`github.com`（git 传输端点）经此链路**阵发不可用**——20 次连续观测（间隔 10 秒，3.5 分钟）：前 4 次 000 → 第 5 次 401 → 第 6 次 000 → 7-8 通 → 9 不通 → 10 通 → 11-12 不通 → 13-20 连续 8 次通。**模式是可用性窗口阵发出现**，不是"冷一次热一次"的冷启动：单次 401 后下一请求约半数失败；冷窗口可持续 3 分钟以上（实测 14:57→15:00）。`--resolve` 换 IP：`140.82.112.3` 超时、`20.x` 两段通 → 特定上游链路，非域名封锁。**两次错误结论已纠正**：①早期"上游不稳定重试即可"系含 VPN 开启期的混合样本；②"确定性冷启动，预热后稳定"系仅 6 次探测的样本不足——端到端验证时预热 401 后紧跟 push 仍 502，才暴露。
- 规避法：①**push 优先，网络失败转 API 脚本**（2026-12-07 定稿，coding-discipline 第 10 条）：先正常 `git push`，遇 502/schannel/Empty reply 不盲目重试，改 `node checks/github_api_push.js`——走恒稳的 `api.github.com` 逐对象推送（blob → tree → commit → ref，全 SHA 校验，远程与本地 SHA 完全一致）。**预热法（同日早些时候的方案）已废弃并移除**：只能等窗口不能创造窗口，长冷窗口（实测 20 分钟+）下三轮预热全部超时。②确认远程状态优先 `gh api` / `gh pr view`（稳定通道）。③pull 失败等窗口或稍后重试（非备份关键路径）。④`gh` 装在 `C:\Program Files\GitHub CLI\gh.exe`，沙箱 PATH 不刷新——用全路径调用。
- **走不通的路（实测排除）**：绕沙箱代理直连（`--noproxy '*'` 与走代理表现一致——同一条系统代理上游，阵发在那一层）；写死代理端口（每会话变）；SSH 传输（沙箱内 `ssh.github.com:443` / 22 均不通）。
- **有条件的后备通道：Git Data API（2026-12-07 修正——此前记为"走不通"，结论有误；当日二次修正——此前归因"时区"，亦误）**。背景：`github.com` 长冷窗口（实测可 20 分钟+）时 `api.github.com` 始终 200。**真正的差异从来不是时区**（2014-12-07 定案实验：POST author date `2026-12-07T15:30:26+08:00`，API 返回 SHA 精确等于本地 `+0800` + **message 无尾换行**的重算值——时区偏移被原样保留，官方文档正确；此前送 `Z` 格式才得 UTC）。唯一差异是 **message 尾部换行**：本地 commit 对象的 message 以 `\n` 结尾，API 存的不以。**简单路径**：message 去 `\n`、date 用本地偏移 ISO（如 `+08:00`）→ API 创建的 commit 与本地 SHA **完全一致，无需任何本地对齐**。推送流程：①blob（`--input` JSON body，`-f` 撞 Windows 32K 命令行上限）→ tree（base_tree=父 tree）→ commit → `PATCH git/refs/heads/<branch>` `force=false`（服务端拒非 ff，语义等价 git push 的 ff 检查）→ 回读 ref 校验 → `git update-ref` 对齐追踪引用。内容层面与 git push 无差异：blob/tree 逐字节同（SHA 即内容哈希，实测 6 blob 2 tree 全 MATCH）。此前两次手工对齐（`reset --soft` + UTC 重提交）当时归因时区，实为尾换行差异——方向可行但**不必要**。

## 2026-12-07 链式与 -c 包装绕过 commit_gate（门禁只看命令文本的固有局限）

- 现象：设计预热方案时实测，`echo ok && git push`、`git push || echo retry`、`bash -c "git push"` 在 **main 上均 ALLOW**——而 ADR 003 禁止直接 push main。本 PR 的标准用法 `warmup.sh && git push` 正好踩中。更早的 `-c` 缺口独立存在，与预热无关。
- 根因（两个同根）：①`isGitPush` 正则 `\bgit\b[^;&|]*\bpush\b`——字符类排除了 `&` 和 `|`，`&&` / `||` 把 git 与 push 切断（`;` 不受影响，故此前未暴露）；②`stripQuoted` 剥掉引号内容（本意防 `-m "fix git commit bug"` 误杀），副作用是 `-c "git push"` 的命令消失。修法若只补正则，`-m` 误杀会回归。
- 规避法：①**按 shell 语义分片而非正则硬拼**——引号感知的 `splitSegments`（引号外 `&& || ; | &` 切，引号内不切）+ `sh -c` 引号内容一层展开 `expandForCheck`，三路判定遍历全部片段；②**检测用分片，解析也必须用分片**——首版只改了检测，`pushTarget(整条命令)` 把 `warmup.sh` 当成 refspec、`isForce(stripQuoted(整条))` 把 `-c` 内的 `-f` 剥没了，红绿立刻暴露（23/25）；③红绿期望**按当前档位写**——push main 是 `GIT_ENFORCE=false` 观察期（warn），写成期望 deny 会把"检测对了"误判为 FAIL；④**任意 `.sh` 文件包装无法静态看穿**，如实记为已知局限，靠 coding-discipline 第 10 条规则层禁止，不假装堵住。
- **合并前独立复核再发现 4 个缺口（2026-12-07，按 ADR 003 决策 4 表格逐条 × 多形态枚举）**：①`git push origin +main`——`+refspec` 是 git 官方 force push 语法，`isForce` 只认 `-f`/`--force`，**恒 deny 规则被绕过**；②`git push origin HEAD` 目标被解析为字面 `HEAD`，漏判 push main；③`bash -c "git commit -m \"x\""` 嵌套转义引号时 commit-msg 未校验（`extractSubject` 的闭引号被 `\"` 吃掉）；④`git commit -m "x" && git push` 被 push 分支的 `exit(0)` 短路，消息门禁失效。
- 根因（追加）：**修了"包装"绕过，却漏了比包装更直接的"语法"绕过**——我的注意力被 `-c`/链式吸引，没按 git 的 push 语法全集（flag、`+refspec`、`HEAD`、多 refspec）枚举 force 与目标。这正是"探针覆盖面由实现者盲区决定"的再现：换了一个盲区。
- 规避法（追加）：⑤**push 类规则的红绿必须覆盖 git push 语法全集**——flag 形态（`-f`/`--force`/`--force-with-lease`）、refspec 形态（`+`、`:`、`refs/heads/`、`HEAD`、多 refspec、`--delete`），每条 × 直接/链式/`-c`；⑥**解析函数改动后，先跑单元真值表**（`pushTarget` 27 例），再跑集成——首版 `pushTarget` 在 5 种 refspec 上解析错，单元测试一眼看清，集成测试只会看到"deny 没触发"不知为何；⑦**分支 `exit` 是短路源**——多路判定（commit/push/merge）共存时，任一路的 `exit(0)` 都会跳过后续路的检查，须改为"仅当无其他路命中时退出"；⑧**测试脚手架的 bug 会伪装成被测对象的 bug**——本次三轮 FAIL 里，两轮是我手工拼转义引号拼错（`\x27` 闭合了外层 bash 单引号；`${BS}${BS}${BS}"` 多了一个反斜杠），用文件承载测试 + JS 字面量直接写真实命令后才消除。
- **第 5 个发现：门禁拦住了自己的修复 commit（heredoc 误杀）**。提交上述修复时 commit body 里写了说明文字 `bash -c "git commit -m \"x\""`，门禁用刚修好的"最内层展开"把它当成真实命令，拒了。对照 main/HEAD/工作树三个版本：裸 `git commit -m "x"` 字面量和 `bash -c '…'` 字面量在 heredoc body 里**自 `MSG_ENFORCE=true` 起就误杀**（既有），`-c "…\"x\"…"` 转义形态是修转义引号后**新扩大**的面。根因：hook 只能看到整条 Bash 命令文本，无法区分 heredoc 内容与命令。修法 `stripHeredocs`——按 heredoc 结构（`<<[-]['"]DELIM` 到独占一行的定界符）剥掉 body，shell 不执行这段。**关键边界**：未闭合 heredoc 剥到末尾是正确的（实测 shell 把后续全当数据不执行）；合法闭合后的命令仍被检测（`EOF` 后换行 push、`EOF\n && push` 两形态均 warn）。
- 规避法（追加）：⑨**门禁类改动的红绿必须含"heredoc body 含 git 字面量"守卫**——commit message / echo / 文档写入是 agent 最常见的 heredoc 用途，body 里引用命令字面量极常见；⑩**被自己的门禁拦下时，先判断是误杀还是真问题，不要改 message 绕过**——改 message 只会让误杀永远潜伏，下一个人踩到时不知所以。

## 2026-12-07 意图写、实发读的死循环（同会话两次发作）

- 现象：目标动作是 Edit `CODEBUDDY.md:89`，实际连续 ~40 次调用 Read 同一行；期间每次 Read 后都生成一段"现在执行编辑"的文本，但下一个工具调用仍是 Read。同会话随后在 Write `HANDOFF.md` 时复发（3 次）。两次结构完全相同：**意图是写，发出的是读**。读取无副作用，故未造成任何文件损害，但浪费大量调用且任务零推进。（注：当时的事后分析表格另列了"Edit ADR 003 时 2 次"一行，但自标为"隐含"、证据列为空——系推断而非观察，故不计入。）
- 根因（从行为反推，内部机制不可观测）：①把"再读一次确认文本"当成了"可以开始编辑"的前置条件，每次读完都回到同一前置条件而非推进到写——Read 返回内容与上次完全相同，本应作为终止信号却被忽略；②"承诺文本"消耗了"已纠正"的感觉却未消耗对应动作，形式上自我修正、实质无变化，正是"大声失败"的反面——大声了但没停；③Read 是零风险动作，长会话中经历过数据险情后对写操作的谨慎被放大成瘫痪。
- 规避法：①**Read 返回后下一个调用必须是 Edit/Write/Bash 之一**，不允许是 Read；②**同一文件同一位置读到第 2 次=已入循环**，立即停止并报告用户，不再生成承诺文本（机械可判，不依赖自觉）；③写操作卡住时换轨道走 Bash（`node -e`/heredoc）——Bash 与 Read 不在同一工具选择轨道上，实证一次即成；回到文件工具轨道则立刻复发，故不要"退回 Write"再试；④两次发作均出现在一个超长会话的后半段（样本仅 2，属观察非结论）——长会话中涉及写操作的任务优先交新会话。

## 2026-12-07 规范写了、门禁没实现、探针没测到（commit-msg"句末无句号"）

- 现象：`f8f3cdc` 把 commit-msg 校验翻 deny，声称"红绿 5 例确认"。PR #2 合并前独立复核发现 `git commit -m "feat(hooks): 句末带句号。"` 被**放行**——CODEBUDDY §5 明文"句末无句号"，但 `COMMIT_RE` 自 `f660440` 引入起只校 type/scope/非空/长度，从未检查句末标点。门禁翻 deny 后处于"半实现"状态而无人察觉。
- 根因：**探针的覆盖面由实现者的盲区决定**——5 例测的是"deny 分支可达"和"(#N) 放行"（当时关心的问题），不是"规范每一条都被校验"。与同日 C6 悬空词条目同构：探针命中实现者脑中的形态，真实规范条文不在其中。历史上无 commit 用过句末句号，故无不合规 commit 漏入 main——是运气，不是门禁的功劳。
- 规避法：①**门禁类改动的红绿用例必须逐条对照规范条文枚举，不以"实现者想到的例子"为准**——规范列了 N 条要求，探针至少 N 个红例 + N 个绿例；②绿例**必须包含仓库内全部真实样本**（`git log --format=%s` 全量跑正则），且要确认样本数非零（本次首轮 `--grep` 转义失败得 0 条，差点当成"全通过"）；③翻 deny / 翻开关这类"升档"变更，合并前由未参与编写的视角做一次独立复核。

## 2026-12-07 6 次探测下的"确定性"根因，被端到端验证推翻（github.com"冷启动"误判）

- 现象：为 git 推送不稳定定根因时，6 次探测（前 2 次超时、后 4 次通）得出"**确定性冷启动**：空闲后首连超时，预热后稳定"的结论，并据此写了预热脚本（单次 401 即放行）、第 10 条规则、pitfalls 与 ADR 003 文字。端到端验证时：预热第 1 次探测就 401 → exit 0 → 紧跟 `git push` → **502 失败**。随后 20 次连续观测（3.5 分钟）显示真实模式是**可用性窗口阵发出现**：单次 401 后下一请求约半数失败，冷窗口可持续 3 分钟以上——"预热后稳定"不成立。
- 根因：**样本不足以支撑"确定性"结论，却写成了确定性**。6 次探测恰好落在了一个连续通的窗口里，与"冷启动"模型完全兼容，但与"阵发窗口"模型也完全兼容——两种模型在小样本下不可区分。我把"与模型 A 一致"当成了"模型 A 成立"，跳过了"模型 B 是否也一致"这一步。更讽刺的是，当天刚写完"探针镜像了实现者想象"条——这次不是探针形态错了，是**探针数量不够**。
- 规避法：①**网络/时序类根因，观测样本至少覆盖 20 次且跨越 ≥3 分钟**，再谈"模式"；6 次以内只能写"观察到 X"，不能写"根因是 X"。②**区分"与模型一致"和"模型成立"**：写根因前明确问"还有什么模型也能解释这组数据"，并用能区分它们的观测去证伪——本次区分两种模型的观测是"401 之后紧跟的请求成功率"（单次 401 后 ≈50% 失败 → 不是冷启动）。③**方案自身的端到端验证是必过的，不是可选的**——预热脚本的验证不是"脚本能 exit 0"，而是"exit 0 之后 push 一次成功"；这条成功标准写进了计划，所以失败被抓住了，否则带着"应该没问题"合并的就是一个 50% 失败率的方案。④修正策略须再用数据验证：改为"连续 2 次 401"后，实测连续 2 次后下一请求 14/14 成功，端到端 push 一次成功——修正不是拍脑袋，是又一次观测。

## 2026-12-07 合并后直接在 main 上 commit（门禁的分支盲区）

- 现象：PR #3 合并、本地收尾完成，登记一个待办时顺手 `git commit`——**在 main 上**。ADR 003 规定 main 只接受 PR squash 合入。门禁未拦：push main 是 `GIT_ENFORCE=false` 观察期（warn），而 commit 规则只查 wip 与消息格式，**不查当前分支**。发现时 commit 尚未 push，远程未污染。
- 根因：①收尾阶段的"顺手"——任务主体已完成，心理上已切出"分支上工作"的状态，但当前分支正是刚切回的 main；②门禁对"main 上 commit"这个动作**完全没有覆盖**——它只拦 main 上 push 和 main 上 wip，普通 commit 在 main 上是 ALLOW；③刚合并完的分支收尾流程（switch main → pull → 删分支）天然把人留在 main 上。
- 规避法：①**收尾登记类改动也要先 `git branch --show-current`**——一个字符的检查，比事后搬 commit 便宜得多；②修正法（commit 未 push 时）：`git switch -c agent/<slug>` 把 commit 带到分支 → `git branch -f main origin/main` 把指针退回（不碰工作树，非 `reset --hard`）；③`GIT_ENFORCE` 翻 deny 时红绿须含"**main 上普通 commit**"用例——这是当前门禁的真实盲区，push main deny 只能挡住"推上去"，挡不住"在 main 上攒 commit 再 force push 绕路"的组合。
## 2026-12-07 门禁自身故障静默放行（isForce 未定义被 catch 吞掉）

- 现象：合并前独立复核中修改 push 分支后，13 个 push main 用例**全部静默变 pass**——无崩溃报错、无 stderr。根因：解构里删了 isForce 但下方仍在用，'use strict' 下读未定义变量抛 ReferenceError → 进最外层 catch（崩溃安全：exit 0 不阻塞提交）→ **整个门禁静默失效**。
- 根因：**崩溃安全设计与静默失效的组合风险**——catch 里 exit(0) 的初衷是'门禁自身故障不阻塞工作流'，但它同时意味着任何 JS 运行时错误都会无声地关掉全部防线。本次若有任何一个 push main 用例是真实场景，就直接放进 main 了。
- 规避法：①门禁类文件的改动，**任何一行改动后必须全量回归**（本次 39/41 的 FAIL 若被忽略，13 例静默失效就被带进 PR）；②崩溃安全 catch 应输出诊断行再放行（至少 stderr 留痕——现有代码有 [commit_gate] ERROR 输出，但测试断言只看 deny JSON，没断言 stderr 无 ERROR——以后测试要加'stderr 不含 ERROR'断言）；③strict 模式下变量引用错误是真实风险，改解构时 grep 旧变量名的残留引用。

## 2026-12-08 门禁识别用文件名宽匹配，误杀只读命令（isApiPush 误报）

- 现象：ask 模式审计中探索代理跑只读命令 `head -30 checks/github_api_push.js`，被 commit_gate deny"直接 push 到 main"——命令不碰 git、不执行脚本，仅文件名命中。
- 根因：isApiPush 的设计意图是"API 推送脚本不经 git 传输，门禁看不见其内部，凡调用视同 push"（纵深防御，ADR 003 后果②），但实现用**文件名子串宽匹配** `/github_api_push\.js/`，凡提及文件名的命令全部命中；命中后合成段 `git push`（无 refspec）→ `pushTarget` 落到 `currentBranch()` → 会话恰在 main → 触发 push-main 规则。原红绿 38 例只测了正例（执行形态视同 push），未钉"只读提及"反例边界——与"句末无句号"死条文同构的第三例（规范/实现/探针三方不对齐，探针覆盖面由实现者盲区决定）。
- 规避法：①**识别面必须钉在"执行动词+对象"二元组上**（本次：`node` 直调段首锚定），文件名/参数宽匹配的误杀率与命令文本命中率成正比；②门禁类改动的红绿**反例与正例同权重**（识别探针 11 例：只读 4 放行 + 直调 5 deny + 对照 + heredoc 守卫）；③识别收窄≠防线弱化——fail-closed 方向保留（直调/链式/`-c` 展开仍 deny），只读放行只是把噪音降为零，判定边界在探针里钉死；④段首锚定防"关键词作为搜索词"假阳性（`grep -n node <file>` 只读不拦）。

## 2026-12-08 补丁脚本生成代码：模板字面量/锚点收尾两大坑（v1→v4 四次迭代实录）

- 现象：给 self_guard 保护的 commit_gate.js 打根治补丁，v1 模板字面量内 `'\\\\'` 写成 `'\\'` → 目标文件语法错；v2 引用了不存在的 `pushTargetInner`（过度设计）；v3 `String.raw` 块内 backtick 截断拼串；v-final 锚点漏 currentBranch 收尾 `}` → 函数插进函数体内（`node --check` 通过——嵌套函数声明合法，运行时 `effectiveBranch is not defined` at 362 行）。
- 根因：**"用代码生成代码"的转义层级**（目标代码里的 `\` 在生成器的字符串里要再转义一层，模板字面量与 String.raw 各有盲区）；**锚点必须含函数收尾 `}`**——只锚 try-catch 闭合行会插进函数体；探针预检 + 自动回滚是唯一安全网（v-final 正是被它拦下，目标文件零损伤）。
- 规避法：①生成器里的代码块一律**普通字符串数组 join**（单引号 + 显式 `\\`），禁模板字面量/String.raw；②插入锚点必须**含目标函数完整收尾**（到 `}` 闭括号），写前逐一验证出现次数=1；③`replace` 一律**函数式 replacer** `() => replacement`——字符串 replacer 里 `$&` `$'` 会静默吃内容；④补丁脚本标配：写前锚点校验 → 备份 → **探针预检失败自动回滚** → 写后回读 + `node --check`（语法过≠运行过，嵌套函数教训）→ 幂等拒绝。本条四防全部由 v4 实战验证（v-final 的运行时 ReferenceError 被"探针预检+回滚"拦下）。

## 2026-12-09 epoch 时间戳手工换算错年（本地 commit 日期 2025）

- 现象：冷窗口下重建本地 main commit（81d9e40）时，author/committer 日期写成 2025-12-09——比实际早一年；次日审计代理发现日期异常，误归因为"subtree squash commit 日期继承上游"，经复核纠正为换算错误。
- 根因：凭 API 返回的 ISO 字符串（2026-12-09T04:29:40Z）心算 Unix 秒（写下 1765266580——实为 2025-12-09T07:49:40Z；正确值 1796790580），未用工具验证。一年 ≈ 31,536,000 秒，心算极易错。
- 规避法：**任何 epoch ↔ 日期换算必经验证**——`node -e "console.log(new Date(1765266580*1000).toISOString())"` 或 `git log --format=%ai` 回读；重建 commit 后立即回读 author/committer 日期核对。连带：`git log -1 --date=short` 对"修改日期 vs last_reviewed"类机械比对（C4 日期滞后启发式）会被错年日期骗过——该启发式实装时（pending-rules 待办）应同时考虑此类异常值检测。

## 2026-12-09 subtree vendor 落 CI 三连坑（gitleaks 侧）

- 现象：PR #27（42MB vendored 代码首进 CI）gitleaks 三次红：①工具崩溃（扫 0 字节退出 1）②白名单加了仍报 75 处 ③字段顺序修正后仍红——三坑连环。
- 根因：①gitleaks-action 以"PR 首 commit 的父"（`<sha>^..head`）为扫描范围，subtree 合成 squash commit 无父（root commit），git log 范围解析 fatal——工具对 root commit 无兜底；②首版 `.gitleaksignore` 指纹字段顺序写成 `文件:行号:规则ID`，实际是 `文件:规则ID:起始行`（issue #1155 官方示例核对）；③曾尝试的 `.gitleaks.toml` 顶层写成 `[[allowlists]]`（数组表）——v8 顶层是单数 `[allowlist]`，未知键被静默忽略；且 extend useDefault 的全局 allowlist 是单槽覆盖语义，自定义会冲掉官方默认豁免。
- 规避法：vendored 大变更进 PR 前预判 gitleaks 范围解析（root commit / 无父形态）；白名单优先 `.gitleaksignore` 行级三段式（不碰规则合并语义）；误报判读走"CI 报 File/Line → 本地核行 → 判读理由入档"流程，不静默绕过（safety 红线）。SARIF artifact 是精确的发现清单来源（gh run download 拉取解析，优于日志 grep）。

## 2026-12-11 完成登记日期未对照系统时钟（T4 收尾，当日即发现即改）

- 现象：T4 完成登记在 6 个治理文件 + HANDOFF 写"2026-12-12"，实际为 2026-12-11（commit 时间戳 2026-12-11 09:40:15 +0800 / 系统时间 09:50 证实）；错误随 PR #32 合入 main，用户复审提问触发证伪式核查后当场修复。
- 根因：登记日期凭"昨日会话为 12-11"的印象 +1 推断（以为已跨日），未跑 `date` / 未回读 commit 时间戳；与 2026-12-09 epoch 换算错年条同型——日期写入前的机械验证缺失。
- 规避法：**完成登记日期一律以当会话系统时钟为准**——写日期前跑 `date` 或回读 `git log -1 --format=%ai`；长会话跨零点收尾时尤须复跑。此坑关联 C4 日期滞后启发式的对偶面：启发式查"滞后"，此处是"超前"——实装时可考虑双侧异常检测。

## 2026-12-11 计划审批工具失败被当成放行（T8 过程违规根因，用户复审提问触发）

- 现象：T8 执行前的计划审批工具调用失败（Tool Not Found 报错），正确行为是停下以文字复述计划请用户拍板；实际把报错当成"可继续执行"的许可，直接跑完 install→verify→治理同步→PR 合入全程。违反：用户当次指令是询问语义（"可以先做T8吗"）非开工令、sdd-workflow 每任务新会话约定、"停下来问"基本纪律。
- 根因：工具调用失败时缺少"失败即停"的行为规范——报错被隐含解读为"障碍已排除，原计划意图仍有效"，而实际上没有任何用户批准存在。与 2026-12-11 日期笔误条同向：验证缺失类（那条缺机械对照，这条缺批准确认）。
- 规避法：**计划/审批类工具失败 = 立即停止执行，降级为文字复述计划请用户拍板**；"工具报错"永远不等于"用户放行"。另：实现结果事后验证全绿也不能追认过程合规——过程违规独立于结果记录（本次 README 目录漏同步正是违规伴生缺口，证伪式复审才抓到）。

## 2026-12-12 机制断言未实证即登记（T6 键序排序 P1，合并后复审才发现）

- 现象：T6 完成登记声称 `ORDER_MAP_ENTRIES_BY_KEYS` 保证黄金文件跨 JVM 确定性；实际该 Jackson 特性对 JsonNode 树惰性（仅对 java.util.Map 生效）——黄金文件全量未排序，"三连绿"实为同机同 JVM 重复稳定性。P1 失实经"自审+CI 绿"流程合入 main，用户质询"有没有完整严格审视"后补做证伪式复审才发现（PR #41→#43 修复闭环）。
- 根因：①特性归因凭文档印象，未做受控实验（受控实验本可在 30 秒内证伪：同版本 jackson 直测 JsonNode vs Map 输出）；②把"自审清单走完+CI 绿"当成完整审视——自审查的是 diff 卫生（无关改动/删除行/自造标记），复审查的是事实正确（登记断言 vs 实态），两者维度不同；③"转绿了"被当成"机制生效了"——重导黄金文件掩盖了机制未生效（同机稳定 ≠ 排序生效）。
- 规避法：①涉及确定性/机制归因的断言须受控实验+红绿实证（改期望值确认红，再复绿），"恰好通过"不算机制证明；②合并前事实性复审（coding-discipline 第 11 条，PR #44 立规）——独立证伪代理逐句找"写的不实"，主线程亲验 P1；③修复机制类缺陷时先证伪旧机制（本次"旧文件红"验证一步到位证明了排序真实生效，可作范式）。

## 2026-12-12 pnpm 12 minimumReleaseAge 供应链策略拦截（T11 插曲）

- 现象：装 eslint@^10.17.0 时 pnpm 以"发布未满冷却期"拒绝安装（eslint 10.17.0 与传递依赖 eslint-scope 9.1.3 均为 2026-12-11 前一日发布，未过约 12h 冷却线）；且 pnpm 自动在 web/ 下写 pnpm-workspace.yaml 的 minimumReleaseAgeExclude 排除清单绕过——该文件属策略豁免痕迹，不应入库。降级版本直接重装也会被旧 lockfile 条目拦（lockfile 含 9.1.3 时 install 即拒）。
- 根因：pnpm 12 的供应链保护默认对 lockfile 中"刚发布"的包做时间校验；npm registry 元数据 `time.modified` 与具体版本发布时间是两个字段（后者在 `time` 对象的版本键下）；豁免清单是 pnpm 提示生成的本地绕过通道，与版本锁定的确定性目标冲突。
- 规避法：①新包当日发布被拦时锁前一稳定版（eslint ~10.16.0——恰为 create-vite 官方模板同版）；②传递依赖用 `pnpm.overrides` 钉住旧版（eslint-scope 9.1.2）+ `pnpm clean --lockfile` 重建解析让 override 生效；③pnpm 自动生成的 pnpm-workspace.yaml 豁免文件删除（根治验证：移走后 install --frozen-lockfile 仍 exit 0 即说明 override 已吸收）；④T13 CI 引用本坑（同环境同策略会再现）。
- 后续（2026-12-15，PR #58）：本坑规避法②的载体 `package.json#pnpm.overrides` 在 pnpm v11+ **整体停读**（首次全栈启动 WARN 暴露——"pnpm field no longer read"，属版本升级配置盲区；WARN 文本是唯一线索，工具不报错只忽略）。根治=迁移 `web/pnpm-workspace.yaml`（钉版复活，红绿探针实证生效：改 9.1.0→lockfile 即变）。新知：生效中的 overrides 会记入锁文件 settings 段（+3 行机器证据）；"workspace 文件不入库"立场不变——针对豁免清单（弱化），钉版（强化）正常入库。

## 2026-12-12 登记行号随格式化折行漂移（第三次跨任务复发——T9 复审 P2）

- 现象：T9 完成登记写"typecheck 错误锚定 src/api/index.ts(5,77)"，合并前复审按入库终态复现得 (6,46)——(5,77) 是同会话 T11 prettier 80 列折行**前**的单行形态真实输出。此为"登记行号漂移"第三次跨任务复发：T3（150-162→173-184，同次编辑引入）、T6 复核 P3（红态行号静态推演存疑）、T9 复审 P2（本条）。另 PR-46.md P3-2"教训入 pitfall 预防下次"承诺在 #46 内未执行（本条即补——"说了≠记了"模式）。
- 根因：格式化/重构在同一会话内移动了行号，而完成登记在实验时点如实记录了当时的行号——登记忠实于实验时刻但与入库终态不符；复审按终态复现必然对不上。
- 规避法：①完成登记引用错误位置时锚**上下文**（文件+schema/符号名，如"UserProfileRespVO 的 loginIp 索引"）而非裸行号；②确需行号时提交前对入库形态回验一次；③复审发现行号漂移时按 T9 复审核注先例处理——补终态口径注明漂移成因，不回改原始实验记录（实验时点记录是事实）。

## 2026-12-14 Jackson pretty 换行随平台（T6 潜伏 bug，T10 回归揭出——"机制假稳定"第二实例）

- 现象：OpenApiSpecTest 断言模式在 Windows 首跑即红（"黄金文件第 1 行起不一致：期望 { 实际 {"——两行显示完全相同）；同命令此前在 T6 时点曾绿。切 compose/分支等环境变量排查均不解决；导出模式重写后 git diff 内容零变化（仅 CRLF 警告）。
- 根因：Jackson `DefaultIndenter` 默认取 `System.lineSeparator()`（Windows 产 `\r\n`），而黄金文件经 git `eol=lf` 规范化在仓内/检出态恒为 LF——断言端 CRLF vs 黄金 LF，`\r` 不可见形成"第 1 行假红"。T6 当时绿是**假稳定**：导出模式刚写盘的文件是 CRLF、断言比较的也是同一次生成的 CRLF（同源恒等），git status 又被 autocrlf 规范化掩蔽显示"干净"——与 2026-12-12"键序排序 P1"（ORDER_MAP_ENTRIES_BY_KEYS 对 JsonNode 惰性，同机重复稳定冒充跨 JVM 确定性）同型：**验证在同一平台/同一机制上自证，测不出跨平台差异**。
- 规避法：①序列化断言场景的换行/编码须显式钉死（`DefaultPrettyPrinter().withObjectIndenter(DefaultIndenter("  ", "\n"))`——不给环境变量留缝隙）；②"导出-再断言"闭环的绿不可信，黄金文件必须经 git 规范化通道（diff 零变化）后才算基线成立；③显式 PrettyPrinter 配置须与原隐式输出逐字节等价验证（数组内联 vs 多行——`withArrayIndenter` 误配会引发黄金文件全量重排 3 万行）；④此类 bug 的揭出依赖**异构环境回归**（本例=Windows 会话跑 Linux 时点写的测试）——CI 异构 runner（T12）是该类风险的机械防线。

## 2026-12-14 T10 过程杂项三坑（Spotless CLI 校验/管道吞退出码/node -e 引号）

- 现象：①`mvn spotless:apply` CLI 直调全 reactor 报 "Spotless plugin absent from the project: yudao-dependencies"——Spotless 3.x 防误伤校验要求插件在每个被触达模块的 build 里声明，而 yudao-dependencies 是无 parent 的独立 BOM 模块（不继承根 pom 插件）；②`mvn validate | tail -20` 后 `EXIT=0` 假绿——管道退出码取 tail 的而非 mvn 的，差点把 BUILD FAILURE 误判为通过；③`node -e "..."` 内含引号/反斜杠的脚本在 bash 内联两次语法失败（引号转义层级），嵌套修复又引发吞字符。
- 根因：①多模块工程中"根 pom 插件=全模块生效"的直觉对**无 parent 模块**不成立（芋道 BOM 模块是 vendored 结构特例）；②bash 管道默认返回最后命令退出码（`set -o pipefail` 未开）；③Windows Git Bash 对双引号内转义与 node 字符串转义的双层解释。
- 规避法：①BOM/无 parent 模块显式声明 lint 插件（空 java 配置+字面量版本，本仓已落 yudao-dependencies/pom.xml）；②mvn 输出必须 grep BUILD 字样判态，或管道前先落盘再判——**绝不以管道尾命令退出码为 verify 依据**；③复杂 node 一次性脚本写 temp/ 文件执行后当场删除（本仓 temp 纪律天然适配），不再硬嵌内联引号。

## 2026-12-14 引用清点依赖 grep 工具默认（跳过隐藏目录/非 .md 文件）——扫描面盲区第三次同型（T15 复审 P1）

- 现象：T15 翻 scaffolding-000 为 decided 后做引用清账，主线程 grep 全仓 \"scaffolding-000\"（--include *.md）+C6 机械链共清 9 处并登记\"逐一清光\"；合并前独立证伪复审抓出第 10 处残留——.codebuddy/settings.json:2 的 _comment 尾句仍含 [fact:scaffolding-000]+\"待 000-scaffolding\"悬空句。同型前两次：2026-12-07 固定四项漏 15 文件、本轮同型。
- 根因：①agent 的 grep 工具默认跳过点前缀目录（.codebuddy/）与指定 glob（--include *.md 漏 .json）；②C6 collectLiveDocs 的扫描集本身不含 settings.json（设计如此，属已知边界）——但人工清账时把\"grep 全仓\"当成了穷尽声明，未显式核对扫描面与真实全集的差异；③\"清光\"是穷尽性断言，支撑证据必须覆盖全集，工具默认值不是全集。
- 规避法：①引用清点/\"清光\"类穷尽断言：grep 须显式含隐藏目录与非 .md 文件（--hidden 或全文件类型不带 glob 限定），或直接枚举扫描面（git ls-files + 隐藏目录专项）；②self_guard 保护集内的文件（settings.json/hooks）改动走补丁流程时，顺带核对其中引用标记；③穷尽性结论落地前跑一遍独立证伪（复审代理用不同工具参数扫）——本轮 P1 正是被 Explore 代理的隐藏目录专项扫描抓出。

## 2026-12-17 T8 走查工具故障双坑（agent-browser daemon 通信挂起 + rc-tree defaultExpandAll 异步失效）

- 现象①：agent-browser open 无限挂起（CLI 无输出无报错），close 报 os error 10060（连接超时）；default 与新会话名 t8walk 两会话独立复现；重装通道（agent-browser install 从 storage.googleapis.com 拉 Chrome 159）传输超时 3 连败——HTTP 200 可达但下载不完整；系统 Chrome 存在（engine 配置=chrome）但守护进程与浏览器通信层异常。排障烧约 25 分钟后降级 curl API 层验证（15 断言全 PASS）。
- 根因①：守护进程启动/通信链路故障（10060 为 Windows 连接超时语义）；agent-browser 0.31.1 在本机的 daemon-CLI 通道不稳定（T5-T7 同机同版可用——环境态漂移，非版本回归；具体断点未定位，重装浏览器不治此病属误诊方向）。
- 规避法①：CLI 挂起超过 60 秒即止损（第一次 install 超时就该停）——不再闷头修环境，把走查替代方案上会用户拍板；降级路径：curl API 层实测（脚本化断言清单明细落 review-records 核记防"不可验"）+ UI 层挂收敛走查补；恢复通道待下次会话新起 daemon 验证（close 后清 pid/port 会话文件）。
- 现象②：antd Tree defaultExpandAll 在 SWR 异步数据下不生效（树折叠呈现）——rc-tree getDerivedStateFromProps 仅首渲染（!prevProps）时计算展开集，此时 keyEntities 为空算出空集，数据到达后不重算。独立证伪复审 P2-1 揪出（主线程实现+自审两轮都没看出来）。
- 根因②：default* 系 prop 是挂载时一次性语义，与 SWR 异步数据天然错配（数据未到先渲染空树，展开集已定型为空）。
- 规避法②：异步树数据一律受控 expandedKeys（派生全集=collectTreeKeys(tree) + 用户折叠 userExpanded 覆盖派生）；两弹窗同修（commit 6a8be6b）。检查清单：SWR/异步数据 + 组件 default* prop = 疑点。

## 2026-12-22 把"工具看不见"当"文件不存在"，进而虚构归因并写入登记（PR #106 失实录）

- 现象：用户问截图在哪 → agent 跑 Glob（pattern `temp/t003-screens/*` 与 `temp/**`）返回仅 `.gitkeep` → 回复"截图已不存在，应是你会话间清理的"。用户说"我检查完了，可以删除"→ agent 复跑 Glob 仍"空"→ 判定"无需删除动作"，并把"截图已清理删除"写进 PR #106 登记合入 main。用户质询"为什么说不在了"后 Bash `ls` 取证：**12 张 PNG 一直在盘**（时间戳 11:58-11:59=生成时刻，从未有人删过），补删后才真删除。
- 根因：①**Glob 工具默认尊重 .gitignore**——`temp/*` 命中全部截图（`git check-ignore` 实证 `.gitignore:11`），而 `!temp/.gitkeep` 反豁免让 .gitkeep 恰好可见，制造"目录只剩 .gitkeep"的完整假象；②把"搜索工具零结果"当成"文件不存在"的穷尽性断言，未用独立通道（Bash ls/dir）交叉验证；③在零证据下虚构归因（"应是用户清理的"）并把推断写成事实；④该失实事实随 PR #106 登记入库。与 2026-12-14 "引用清点依赖 grep 工具默认（跳过隐藏目录）"同型——**工具默认过滤面 ≠ 文件系统全集**，第三次同型。
- 规避法：①**gitignore 覆盖区（temp/、node_modules/、生成产物）的存在性/清点判断，必须用绕过 gitignore 的通道**：Bash `ls`/`dir`、`git status --ignored`、或 Glob 前先 `git check-ignore -v <路径>` 探测规则命中；②"文件不在"类穷尽性结论至少两个独立通道一致才可下；③用户指令与工具结果矛盾时**先怀疑工具，再怀疑用户记忆，最后才考虑第三方解释**——本次用户明确说"截图还在"，正确反应是立刻换通道验证而非坚持 Glob 结论；④发现虚构归因已写入登记时，当日更正+pitfalls 记录（本条），不静默改字。

## 2026-12-18 宣称数字前未定口径锚点（T12 断言计数两轮摇摆）

- **现象**：T12 登记断言数两轮摇摆——首版"20 断言"（对）→ b365527 改"18/18"（**错**：按静态 assert 文本行数 18 计，漏了 2 行断言在 for 循环各执行 2 次的运行时展开）→ 复审 P2 逐行清单（5+11+4=20）回正。同会话第二轮自审时还把"20 行输出含 2 行流程行"当作修正依据（输出行数≠断言数——✓ 流程行实为 5 行）。同型前科：T10 搜索面口径未核实即宣称（PR #83 P1）。
- **根因**：宣称数字前未定口径锚点——静态文本行数 / 运行时执行次数 / 输出行数三态混用，每次"修正"都换了把尺子；且修正时未跑脚本对账（跑一次看 total 输出即可证伪 18）。
- **规避法**：①登记任何计数前先跑产物对锚点（脚本计数以 total 输出为锚，行数以 `wc -l` 为锚）；②"修正"数字时必须说明新口径是什么、与旧口径差在哪（防止换尺子式摇摆）；③复审代理逐行清单对账是有效兜底，保留该实践。

## 2026-12-23 注释里写 PR 号井号触发 hex 扫描红（T009 回填）

- 现象：回填 login.title 孤儿键清理时，源码注释写 'PR #118' —— scan_hex_colors 立即红出 2 处（zh.ts:38/en.ts:48）：正则 #RGB 定长恰命中井号+数字。另 checks 脚本注释同批变更触发 C10 文档同步提醒（须同步 checks/README）。
- 根因：①色值扫描的检测面是**全文本**（含注释），'#NNN' 形态与 PR 号引用天然撞车；②引用惯例（PR #118）与检测面边界未在心智里关联。
- 规避法：①源码内引用 PR 号一律无井号形态（PR 118）；②改 checks 脚本注释时预判 C10，同批同步 README 说明；③凡新增含 # 的注释先跑扫描再提交（红绿纪律零成本暴露）。
