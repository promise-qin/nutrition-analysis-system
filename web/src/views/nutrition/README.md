# nutrition/ —— 营养业务功能落位区（003 T006 预留）

> 003-frontend-base 落位预留产物：本目录现阶段**只承载本 README 与空子目录**，不含任何页面/组件/字段。营养字段建模红线：挂 `[fact:data-source]` 闸门（`memory/open-facts.md`），归 specs/005 营养口径底座——数据源技术决策（已顺延三轮：002→003→004 三次插队）完成前不建模。

## 004+ 功能落位规则

五个子目录对应 PRD（docs/prd.md）首批营养功能域，新页面按归属落位：

| 子目录              | 功能域                              | PRD 锚 |
| ------------------- | ----------------------------------- | ------ |
| `profile/`          | 档案（CRUD+全景视图+标签+基础测量） | FR-01  |
| `tags/`             | 自定义标签                          | FR-01  |
| `measurement/`      | 基础测量录入                        | FR-01  |
| `survey/`           | 膳食调查（24h 回顾法等）            | FR-02  |
| `food-composition/` | 成分库（版本化）                    | FR-06  |

- 目录命名沿仓规 kebab-case；路径一律 ASCII
- 后续新增功能域时增开子目录，不往现有目录塞跨域页面

## 菜单驱动动态路由机制

004+ 新页面上线路径（与 003 T003 惯例对齐）：

1. **menu 表插行**：后端 `system_menu` 插入菜单数据（component 路径指向本目录下页面，如 `nutrition/profile/index`）——菜单变更一律 **SQL 脚本入库**（环境间可重放，`web/sql/menu-cleanup.sql` 先例；页面上点改菜单属环境间漂移源，禁止）
2. **views 落文件**：前端在 `src/views/nutrition/<子域>/` 落页面文件
3. **动态注册**：基座 `permissionStore.generateRoutes` 从 `get-permission-info` 拉取菜单 → `import.meta.glob` 按 DB component 路径解析组件 → 路由动态注册——前端**无需手写路由文件**

> 组件解析白名单按 DB 组件路径匹配，故 menu 行的 component 值与 views 文件路径必须逐字一致（T003 曾出现 8 行 kebab/camel 错位致 console 报错的先例）。

## 现阶段边界（004 启动前）

- 本目录不放任何业务代码；`.gitkeep` 在首个真实文件落位时随目录自然替代
- 营养数据模型/字段结构归 005 data-model 相位，以 `[fact:data-source]` 决策为前置
