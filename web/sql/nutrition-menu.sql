-- ============================================================================
-- nutrition-menu.sql —— 004 T10 营养导航骨架（FR-011/012）
-- ============================================================================
-- 目的：侧栏新增"营养业务"顶级目录+八模块菜单（system_menu 插行）+
--   common 角色授权（system_role_menu 插行）——PRD 能力域 1-6 全量对齐。
--
-- 模块清单（id / 菜单名 / component / component_name / keep-alive 锚）：
--   30000 营养业务   目录   component=NULL（type=1）
--   30500 档案管理   nutrition/profile/index          NutritionProfile
--   31000 标签管理   nutrition/tags/index             NutritionTags
--   31500 基础测量   nutrition/measurement/index      NutritionMeasurement
--   32000 膳食调查   nutrition/survey/index           NutritionSurvey
--   32500 营养分析   nutrition/analysis/index         NutritionAnalysis
--   33000 配餐管理   nutrition/meal-plan/index        NutritionMealPlan
--   33500 报告中心   nutrition/report/index           NutritionReport
--   34000 成分库     nutrition/food-composition/index NutritionFoodComposition
--
-- 实锚（2026-12-30 插入前复核）：
--   * MAX(system_menu.id)=920（T6/T7 清理后 25400 段已释放）——30000 段
--     避让官方 1-9999 段+社区二开高段惯例，八模块各留 500 预留间隔
--   * 顶级目录现 2 个：系统管理 sort=10 / 基础设施 sort=20——营养业务
--     sort=5 排最前（核心业务主入口，用户拍板 2026-12-30）
--   * 租户 1 package_id=0（系统内置，不走套餐）+ system_tenant_package
--     0 行——FR-011"套餐 menu_ids 核对"实锚为断言（见 post-check ⑥）
--   * system_role 仅 super_admin(1)/common(2)——super_admin 超集角色
--     天然可见全部菜单，common 需逐 id 授权（role_menu 坑）
--
-- 前置条件（执行纪律）：
--   * 八个占位页 .vue 文件必须先落位（import.meta.glob 编译期扫盘——
--     只插菜单没建文件=打开即 404，顺序硬约束）
--   * 执行前 SELECT MAX(id) 实锚复核（防 id 段被占，本文件 Header 锚
--     过期时如实更新，不照抄）
--   * 环境断言：SELECT DATABASE() 确认目标库为 ruoyi-vue-pro
--   * 插入为新增行（非破坏性），执行前后 COUNT 落盘核对
--
-- 幂等性：INSERT ... SELECT ... WHERE NOT EXISTS（按 id 判存，重跑同
--   id 零副作用）；role_menu 同款幂等。
--
-- 执行后：须清菜单/权限缓存再走查（SQL 直插绕过 @CacheEvict——本地
--   开发库 Redis 走 FLUSHDB，T7 先例通道；或重启后端）。
--
-- 重灌说明：重放 server/sql/mysql/ruoyi-vue-pro.sql 后本脚本须重跑
--   （种子侧 menu 不含营养菜单——种子整体漂移已挂独立待办
--   pending-rules 2026-12-29 条，本脚本即环境间可重放通道）。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Insert ①：顶级目录"营养业务"（type=1 目录，sort=5 排最前，用户拍板）
-- ----------------------------------------------------------------------------
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 30000, '营养业务', '', 1, 5, 0, '/nutrition',
  'ep:apple', NULL, NULL, 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 30000);

-- ----------------------------------------------------------------------------
-- Insert ②：八模块菜单（type=2 菜单，sort 1-8，component 与视图路径逐字一致）
--   component 值写全路径（import.meta.glob 为 includes 模糊匹配，防误命中）
--   component_name 与薄壳 defineOptions name 逐字一致（keep-alive include 匹配）
-- ----------------------------------------------------------------------------
INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 30500, '档案管理', '', 2, 1, 30000, 'profile',
  'ep:user', 'nutrition/profile/index', 'NutritionProfile', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 30500);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 31000, '标签管理', '', 2, 2, 30000, 'tags',
  'ep:price-tag', 'nutrition/tags/index', 'NutritionTags', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 31000);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 31500, '基础测量', '', 2, 3, 30000, 'measurement',
  'ep:data-line', 'nutrition/measurement/index', 'NutritionMeasurement', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 31500);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 32000, '膳食调查', '', 2, 4, 30000, 'survey',
  'ep:notebook', 'nutrition/survey/index', 'NutritionSurvey', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 32000);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 32500, '营养分析', '', 2, 5, 30000, 'analysis',
  'ep:pie-chart', 'nutrition/analysis/index', 'NutritionAnalysis', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 32500);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 33000, '配餐管理', '', 2, 6, 30000, 'meal-plan',
  'ep:food', 'nutrition/meal-plan/index', 'NutritionMealPlan', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 33000);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 33500, '报告中心', '', 2, 7, 30000, 'report',
  'ep:document', 'nutrition/report/index', 'NutritionReport', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 33500);

INSERT INTO system_menu (id, name, permission, type, sort, parent_id, path,
  icon, component, component_name, status, visible, keep_alive, always_show,
  creator, updater)
SELECT 34000, '成分库', '', 2, 8, 30000, 'food-composition',
  'ep:grid', 'nutrition/food-composition/index', 'NutritionFoodComposition', 0, b'1', b'1', b'1', '1', '1'
WHERE NOT EXISTS (SELECT 1 FROM system_menu WHERE id = 34000);

-- ----------------------------------------------------------------------------
-- Insert ③：common 角色（id=2）授权行——新菜单不授权=角色不可见（调研坑①）
--   super_admin(1) 为超集角色不插行；目录 30000 与八菜单共 9 行
-- ----------------------------------------------------------------------------
INSERT INTO system_role_menu (role_id, menu_id, creator, updater, deleted)
SELECT 2, m.id, '1', '1', b'0'
FROM system_menu m
WHERE m.id IN (30000, 30500, 31000, 31500, 32000, 32500, 33000, 33500, 34000)
  AND NOT EXISTS (
    SELECT 1 FROM system_role_menu rm
    WHERE rm.role_id = 2 AND rm.menu_id = m.id AND rm.deleted = 0
  );

-- ----------------------------------------------------------------------------
-- Post-check（应全为预期值——DB truth 断言，走查前人工核对落盘）
-- ----------------------------------------------------------------------------
-- ① 营养菜单计数：期望 9（1 目录+8 菜单）
-- SELECT COUNT(*) FROM system_menu WHERE id IN (30000,30500,31000,31500,32000,32500,33000,33500,34000);
-- ② 目录结构与排序：期望 营养业务 sort=5 parent=0；八模块 parent=30000
-- SELECT id, name, type, sort, parent_id, path, component, component_name
--   FROM system_menu WHERE id >= 30000 ORDER BY id;
-- ③ component 路径与视图文件逐字一致（前端侧走查断言，此列人工比对）
-- ④ common 角色授权：期望 9
-- SELECT COUNT(*) FROM system_role_menu WHERE role_id = 2
--   AND menu_id IN (30000,30500,31000,31500,32000,32500,33000,33500,34000) AND deleted = 0;
-- ⑤ MAX(id) 复核：期望 34000（插入后）
-- SELECT MAX(id) FROM system_menu;
-- ⑥ 套餐核对（FR-011 字面项，实锚零动作断言）：期望 0
-- SELECT COUNT(*) FROM system_tenant_package WHERE deleted = 0;
