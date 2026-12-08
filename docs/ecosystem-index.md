# 生态资源索引（ecosystem-index.md）

> **last_reviewed: 2026-12-07**（C4 新鲜度监控：>90 天未复审将告警）
> 定位：带评估结论的 VibeCoding/agentic engineering 生态资源完整清单。与 awesome 式纯链接清单的差异：**每条带口径日期+结论+何时可取用**——纯链接堆无法维护，恰是上游三大清单停更/半成品的死因。
> 维护规则：新收录必须带结论与口径日期（未评估条目一律标 [未评估]，不得作推荐依据）；季度审查随宪法"文档即活工件"联动（C4 机械兜底）。
> 本清单是 docs/research/VibeCoding 规范与最佳实践研究报告（下称"研究报告"）§七证据源的入口化——完整证据分级与可信度速查见报告原文。

## 一、官方标准层

| 资源 | 地址 | 口径 | 评估结论 | 何时可取用 |
|---|---|---|---|---|
| AGENTS.md | https://agents.md/ | 60k+ 项目（2026-08 官网口径） | 纯 Markdown 无 schema、AAIF 托管的事实标准；Claude Code 2.1.277 起兼容 | 跨工具协作时建薄指针切换（ADR 001 已留路径，成本≈1 文件） |
| Agent Skills（SKILL.md 规范） | https://agentskills.io/ | 27+ 工具支持（2026-11） | AAIF 三大创始项目之一；三层渐进披露（元数据~100 token→正文→references） | 增建 .codebuddy/skills/ 流程型 skill 时直接按此规范建（session-close 已按此落地），不自造格式 |
| anthropics/skills（参考实现） | https://github.com/anthropics/skills | 202.5k★（2026-11-30，另有 113.8k 缓存口径） | 官方 19 技能；docx/pdf/pptx/xlsx 是生产级实现（2026-11-06 Apache-2.0 全开源）；无 release/tag，取用需自 pin commit | 需要文档处理/参考技能写法时 |
| MCP | https://modelcontextprotocol.io/ | AAIF 托管 | 标准成熟但生态风险高（52% server 废弃、CVE 累积 382 条） | 引入任何 MCP server 前先过 safety 红线（新依赖人审） |

## 二、SDD 方法论层

| 资源 | 地址 | 口径 | 评估结论 | 何时可取用 |
|---|---|---|---|---|
| github/spec-kit | https://github.com/github/spec-kit | 153k★（2026-12-01） | **推荐骨架**：constitution→specify→plan→tasks；3 天一发版极活跃；仅"产物文件存在"级机器验证 | 模板参照源（specs/_templates 已本地化）；上游模板持续演进可随用随参考 |
| OpenSpec | https://github.com/Fission-AI/OpenSpec | 76k★（2026-12-01） | 轻量规约层，活文档+变更提案两区分离；仅校验 Markdown 结构 | brownfield 增量改造场景可参考其 delta spec 模式 |
| BMAD-METHOD | https://github.com/bmad-code-org/BMAD-METHOD | 56k★（2026-12 初） | **不采**：v7 alpha 安装路径断裂+许可证 NOASSERTION+角色派与单人项目不匹配 | 多人大团队角色分离需求出现时重评估 |
| GSD（get-shit-done） | https://github.com/gsd-build/get-shit-done | 64.1k★ | 极简元提示框架，并行多代理+上下文轮换 | 不采：与 sdd-workflow 双轨设计重叠 |
| Taskmaster | https://github.com/eyaltoledano/claude-task-master | 28k★（2026-08-18） | **不采**：2026-04 冻结；"自动验证"为 agent 自报 JSON，伪造可通过（vteam 横评实证） | 无——其任务图理念已由 specs/tasks 模板吸收 |
| Kiro | https://kiro.dev/ | 商业（AWS） | 商业产品级验证（全面替代 Amazon Q Developer）；EARS 记法有借鉴价值；AWS 深度绑定 | spec 模板的 EARS 句型（WHEN...THE SYSTEM SHALL...）可选择性借鉴 |

## 三、个人规范层

| 资源 | 地址 | 口径 | 评估结论 | 何时可取用 |
|---|---|---|---|---|
| andrej-karpathy-skills | https://github.com/multica-ai/andrej-karpathy-skills | 212k★（2026-11 awesome 榜口径） | 单文件四准则，极短零依赖——**本项目 coding-discipline 规则的译编源** | 已吸收（12 条结构+正反例库）；上游更新时对照 |
| mattpocock/skills | https://github.com/mattpocock/skills | 320k★（2026-11 口径） | 27 个 skill 按"用户触发/模型自触发"分组 | skills/ 实装时的分组模式参考 |

## 四、检查与工具层

| 资源 | 地址 | 评估结论 | 何时可取用 |
|---|---|---|---|
| agentslint | https://github.com/jyablonski/agentslint | 静态引用完整性检查（git index 为清单，零执行零联网） | doc_consistency C1 的设计参照；将来有 AGENTS.md/package.json 时可直接用 |
| ctxtruth | https://github.com/Fabrimat/ctxtruth | 六项确定性检查，26 仓库实测 0 误报 | 同上；其"宁可漏报不误报"原则已被 C1 采纳 |
| agentsmd-lint | npm @agentwares/agentsmd-lint | 评分制 lint（A-F）；否定句忽略等误报压制启发式 | 参照 |
| contextcheck | https://www.npmjs.com/package/contextcheck-cli | "false positives worse than missed detections"设计原则 | 已内化为 doc_consistency 设计原则 |
| docrot | https://github.com/andimrob/docrot | frontmatter 新鲜度三策略（interval/until_date/code_changes） | C4 的设计参照；code_changes 策略将来可借鉴 |
| agent-gates | 上轮门禁调研来源 | "同一纪律被踩 N 次才升级 deny"渐进门禁判据 | 已内化（HARD_BLOCK warn→block 路径） |

## 五、清单与模板层

| 资源 | 地址 | 口径 | 评估结论 | 何时可取用 |
|---|---|---|---|---|
| awesome-claude-code | https://github.com/hesreallyhim/awesome-claude-code | 59.1k★（2026-12-03） | **半成品**：内容迁 README_ALTERNATIVES/ 停更中 | 找 Claude Code 生态工具时（注意内容暂在备选目录） |
| awesome-cursorrules | https://github.com/PatrickJS/awesome-cursorrules | 41.2k★（2026-12-01） | 低频维护；主体为已弃用的 .cursorrules 旧格式语料库 | 抄改单个技术栈规则全文时（CC0），须迁入现行格式 |
| awesome-vibe-coding | https://github.com/filipecalegario/awesome-vibe-coding | 5.4k★ | **停更 7 个月**（最后 push 2026-04-15） | 仅历史参考 |
| Agent Rules Books | 检索来源（3.2k★） | 从《整洁代码》《重构》《DDD》经典转录成 AGENTS.md 规则 | 端级规则填正文时的高质量参考（约束语义清晰可评审） |

## 六、实证与研究层（研究报告 §七入口）

| 资源 | 结论要点 |
|---|---|
| GitGuardian 2026 | AI 辅助 commit 泄密率 3.2% vs 基线 1.5%（safety 规则的实证依据） |
| OWASP LLM/MCP Top 10 | 提示注入无万全预防，只能多层缓解（L01:2025） |
| GitClear 纵向数据 | 重构占比 25%→10%、克隆激增——认知债的量化证据 |
| vteam-harness 横评 | 主流 SDD 工具的机器验证全部落空（Spec Kit 仅查文件存在、Taskmaster 自报 JSON 可伪造）——本项目机械验证层的定位依据 |
| ETH Zurich（arXiv 2602.11988） | 上下文文件总体不提升成功率反增 20% 推理成本——"短而准"设计的依据 |
| Vercel 实测 | 压缩文档索引使任务通过率 100% vs 基线 53% |
| arXiv 2611.38347 | vibe-coded 仓库测试覆盖普查（52.8% vs 流行项目 88-94.6%） |
| Uvik 独立基准 | SDD 质量提升约 +10pp 但边缘、更慢——双轨设计的依据 |

完整证据分级（A-D 级）与已排除讹传清单见 docs/research/vibecoding-research.md §七。

## 已排除清单（防重蹈）

| 已排除项 | 排除理由 |
|---|---|
| "AGENTS.md 五大 Section"规范说法 | 与官网"无必填字段"矛盾，二手讹传 |
| Taskmaster 自动验证 | agent 自报 JSON，伪造可通过 |
| BMAD v7 | alpha+许可证未定 |
| .cursorrules 存量资产 | Cursor 已迁移 .cursor/rules/*.mdc |
| 未标注口径日期的 star 数 | 同一仓库快照差可达 20-40% |
