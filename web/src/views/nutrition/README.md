# nutrition/ —— 营养业务功能落位区（003 T006 预留 → 004 T10 扩八）

> 003-frontend-base 落位预留产物；004 T10 落八模块占位页+菜单骨架（2026-12-30）。营养字段建模红线：挂 `[fact:data-source]` 闸门（`memory/open-facts.md`），归 specs/005 营养口径底座——数据源技术决策（已顺延三轮：002→003→004 三次插队）完成前不建模。

## 004+ 功能落位规则

八个子目录对应 PRD（docs/prd.md）营养功能域，占位页已落位、真页面按归属覆盖：

| 子目录              | 菜单名   | 功能域                         | PRD 锚 | 红线提示          |
| ------------------- | -------- | ------------------------------ | ------ | ----------------- |
| `profile/`          | 档案管理 | 档案（CRUD+全景视图+完整度）   | FR-01  | —                 |
| `tags/`             | 标签管理 | 自定义标签（过敏原/体质/目标） | FR-01  | —                 |
| `measurement/`      | 基础测量 | 人体测量录入+历史趋势          | FR-01  | —                 |
| `survey/`           | 膳食调查 | 膳食调查与记录（24h 回顾法等） | FR-02  | —                 |
| `analysis/`         | 营养分析 | 营养分析与评估                 | FR-03  | 依赖 005 口径底座 |
| `meal-plan/`        | 配餐管理 | 膳食计划与配餐                 | FR-04  | 依赖 005 口径底座 |
| `report/`           | 报告中心 | 评估报告与随访                 | FR-05  | 依赖 005 口径底座 |
| `food-composition/` | 成分库   | 成分库（版本化）               | FR-06  | data-source 闸门  |

- 目录命名沿仓规 kebab-case；路径一律 ASCII
- 后续新增功能域时增开子目录，不往现有目录塞跨域页面

## 占位页结构（004 T10 形态 A：共享骨架+薄壳）

- 共享骨架：`src/components/ModulePlaceholder.vue`（三段式+el-empty+返回首页主按钮）
- 八个 `index.vue` 为薄壳：`defineOptions name` 与菜单 `component_name` **逐字一致**（keep-alive include 匹配组件 name，`index.vue` 文件名推断全为 `index` 必串——显式声明为硬要求）
- 真实页面开发时**直接覆盖薄壳文件**（name 保持不变，路由/缓存/权限零改动）；共享骨架引用递减至 0 后一并删除

## 菜单驱动动态路由机制

菜单数据由 `web/sql/nutrition-menu.sql` 管理（004 T10 落位，menu id 30000 段+common 角色授权）：

1. **menu 表插行**：菜单变更一律 **SQL 脚本入库**（环境间可重放——重灌库后重跑该脚本即可；页面上点改菜单属环境间漂移源，禁止）
2. **views 落文件**：前端在 `src/views/nutrition/<子域>/` 落页面文件——**必须先落文件再插菜单**（`import.meta.glob` 编译期扫盘）
3. **动态注册**：基座 `permissionStore.generateRoutes` 从 `get-permission-info` 拉取菜单 → `import.meta.glob` 按 DB component 路径解析组件 → 路由动态注册——前端**无需手写路由文件**

> 组件解析白名单按 DB 组件路径匹配，故 menu 行 component 值与 views 文件路径必须逐字一致（T003 曾出现 8 行 kebab/camel 错位致 console 报错的先例）。

## 现阶段边界（004 T10 后）

- 八模块均为占位页（`ModulePlaceholder`），不含任何业务代码/字段
- 营养数据模型/字段结构归 005 data-model 相位，以 `[fact:data-source]` 决策为前置
