# T13 收敛走查实录（2026-12-18）

> implement 末尾收敛检查的走查证据落盘。走查通道：agent-browser（本会话自愈可用；中途 daemon 一次挂起后重启自愈——第六次故障，止损重启未降级）。环境：compose 双 healthy / 后端 48080 health UP / 前端 dev 5173 / 视口 1280×800。

## 一、SC-004 静态管线终验（四命令当日复跑）

| 命令 | 结果 |
|---|---|
| `corepack pnpm typecheck` | exit 0 |
| `corepack pnpm lint`（eslint+prettier） | exit 0 |
| `corepack pnpm build`（tsc+vite） | exit 0（2.08s；index chunk 730.75 kB 超提示阈值为警告非错误） |
| `corepack pnpm check:api` | exit 0（openapi-typescript --check 零 diff） |

## 二、UI 层走查（本会话新增验证）

### 登录与守卫（FR-001 补证）
- 清 token 访问 `/system/user` → 守卫拦至 `/login?from=%2Fsystem%2Fuser`（回跳地址携带，T3/T5 既有链路复证）。
- 错误密码 admin/wrongpass99 → **单条** toast「登录失败，账号密码不正确」+ 停留登录页 + 账号 admin 保留（FR-001 场景 2 + FR-009 终验）。
  - 注：初测选择器 `[class*=ant-message]` 计出 5 为嵌套 DOM 计数假象；精确选择器 `.ant-message-notice` 复验=1 条。T5 已登记的 SWR 重试×toast 叠加在登录页表单提交路径不出现（该观察项属挂载期 revalidate 场景）。

### FR-009 错误口径（补证）
错误凭证提交：统一 toast 呈现后端中文 msg，无裸异常。结论=通过。

### FR-011 国际化（补证）
- 主布局顶栏语言按钮切英文 → `document.lang=en`、登出按钮「Sign out」即时生效；localStorage `locale=en` 持久化；切回中文 → `lang=zh`、「登出」。
- 事实澄清：语言切换入口仅在主布局顶栏（`layouts/main.tsx:55-61`），登录页无语言按钮（T4 临时按钮 T6 已按计划移除）——FR-011 字面"登录页与主布局的框架文案"切换指文案覆盖面，切换入口在主布局为既定设计。

### T8 三弹窗 UI 欠账（PR-80.md 挂账项）
- 角色表单弹窗：打开渲染正常（角色名称/标识/排序/状态/备注+确定取消）。
- 菜单权限弹窗：树虚拟滚动实证（容器 scrollHeight 97720px / 视高 360px——3490 节点仅渲染可见区）；受控展开正常（初始 4 节点展开）；勾选交互正常（点「系统管理」父节点 → 11 节点勾选，checkStrictly 严格模式父子独立如实现口径）。
- 数据权限弹窗：权限范围 Select 正常；选「指定部门」（dataScope=2）→ 部门树渲染（13 节点/3 展开，受控展开生效）。
  - 过程误判排除：初测选「本部门及以下」（dataScope=1）树不出现——读码核实为条件渲染预期行为（`data-scope-form.tsx:122` 仅 DEPT_CUSTOM=2 渲染树），非缺陷。

### T9 部门页 UI 欠账（PR-81.md 挂账项）
- 树行展开：点「展开/折叠」→ 子部门行出现（3 行：芋道源码+某个子部门+某个子部门 2）；折叠 → 复位 14 行。
- 排序展示：抽查 5 行 sort 列 1/1/2/3/4 升序排列（同父分组序）。

### SC-003 无横向滚动（六页面）
`document.documentElement.scrollWidth === window.innerWidth`（1280=1280）逐页断言：登录/用户/角色/部门/租户/套餐——**全过**。

### SC-005 深浅两态（六页面+三弹窗）
- 本会话系统偏好为深色（`prefers-color-scheme: dark` 匹配）→ 无存储默认渲染深色（跟随系统，T11 机制复证）。
- 顶栏三态 Dropdown 切浅色 → `data-theme=light`+localStorage `theme=light`+表格背景 `rgb(255,255,255)` 三联动即时生效。
- 截图 22 张落 `D:\temp\t13-walkthrough\`（daemon 工作目录为盘根，相对路径解析到 workspace 外——见偏差登记）：六页×深浅两态+角色/菜单权限/数据权限三弹窗×两态+三张交互过程图（08b 勾选后/04b 展开后/09c 指定部门树）。
- **视觉目验降级（如实登记）**：本会话 agent 视觉通道实测不可用（ViewImage 返回"模型不接受图像输入"，与 T11 同型）→ 按拍板口径降级为用户人工目验。SC-005 终验证据=D0M/CSS token 断言（T11+本会话 `bg rgb(255,255,255)`/`rgb(141...)` 系列）+ 用户对 22 张截图的人工抽查。

## 三、走查通道偏差登记

- agent-browser daemon 本会话第六次故障：走查中段 eval 链挂起（>4 分钟无输出，两次 TaskStop 止损）→ `close --all` 后重启 daemon 自愈，后续命令全通。未降级 playwright-cli（自愈发生在止损重启后，先试 agent-browser 的拍板口径兑现）。
- daemon 相对路径截图落 workspace 外（`../temp/...` 解析到 `D:\temp\`）——agent-browser daemon cwd 与 shell cwd 不一致所致。截图保留供用户抽查，抽查完成后删除（temp 纪律）。

## 四、缺陷结论

走查全程零 UI 缺陷发现（三弹窗/部门树行/两态切换/守卫/错误呈现/语言切换全过）。初测两个疑点（toast×5、数据权限树不渲染）均经复验/读码排除为测试方法学与预期行为，非产品缺陷。
