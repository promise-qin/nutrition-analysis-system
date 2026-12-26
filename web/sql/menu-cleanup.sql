-- ============================================================================
-- menu-cleanup.sql —— 003 T003 菜单数据 SQL 清理（FR-004 / SC-003）
-- ============================================================================
-- 目的：T002 裁掉 17 个业务模块（views/api 双侧）后，system_menu 表残留指向
--   已删视图目录的菜单行，登录后 console 报"未找到视图组件"。本脚本按
--   "component 不可解析闭包"口径删除菜单数据，使 console 报错归零。
--
-- 删除范围（25 个闭包根，物理实删 3,312 行；生成脚本语义集 3,271 行）：
--   18 个被裁模块菜单根（对应 views 侧 17 个模块目录——ai1/ai2 同属 AI 模块目录
--     树但菜单根各自独立）：pay(114) bpm(148) report(207) mp(272) member(373)
--     mall(449) crm(480) erp(597) ai1(791) iot(860) mes(959) wms(1348)
--     im(1418) hrm(1476) fms(1894) pms(8000) oa(8200) ai2(20738)
--   2 个从未进基座的模块根：cms(1637) eam(12940)——views 目录从未 vendor，
--     菜单数据却随 000 T4 全量导入（T002 前后都报错，闭包口径必含）
--   eam 外围：workbench(22429) chart-center(22430)
--   infra demo03 演示页（erp 主子表演示，T002 实录 #7）：536 549 555
--
-- 附带修正（8 行 UPDATE，非删除——保留功能的 component 数据错位）：
--   上游种子数据 component 路径与基座 views 实际目录不一致（kebab-case/
--   camelCase 双层目录），按 views 实态修正，修复后功能页可正常解析：
--     21  system/operatelog/index      → system/operate-log/index
--     22  system/loginlog/index        → system/login-log/index
--     86  infra/apiAccessLog/index     → infra/api-access-log/index
--     89  infra/apiErrorLog/index      → infra/api-error-log/index
--     182 system/tenantPackage/index   → system/tenant/package/index
--     187 infra/fileConfig/index       → infra/file-config/index
--     195 infra/dataSourceConfig/index → infra/data-source-config/index
--     565 infra/webSocket/index        → infra/web-socket/index
--
-- 前置条件：
--   * 删除前先建备份表（见下方 Backup 段）——保留至 T008 终验后处置。
--   * 执行须用户人工确认（宪法 Must Never #2——DB 数据删除闸门）。
--   * SQL 直删绕过 @CacheEvict，执行后须重启后端（或清 Redis 权限缓存）
--     再走查（Redis key 前缀：permission_menu_id_list 等）。
--
-- 重灌机制说明：
--   * 本项目无自动重灌（application-local.yaml 无 spring.sql.init，
--     Quartz initialize-schema=NEVER——000 T4 手动导入实态）。
--   * 需要完整重灌时：重放 server/sql/mysql/ruoyi-vue-pro.sql（DROP+CREATE
--     幂等，恢复"SQL 文件态"3,507 行）。注意 live DB 的 system_role_menu
--     已漂移（2026-12-18 前后新增约 4,100+ 行租户角色绑定；T003 执行时点
--     实测 6,519 vs 文件态 2,386），重灌还原的是
--     文件态而非当前 live 态。
--
-- 幸存表登记（不清理，跟随上游设计）：
--   * system_tenant_package.menu_ids（JSON 列）引用被删菜单 id 将悬空。
--     芋道官方"迁移模块"文档与本地 vendored 源码（MenuServiceImpl.
--     deleteMenuList → processMenuDeleted → roleMenuMapper.
--     deleteListByMenuId，yudao-module-system PermissionServiceImpl.java:178）
--     均只清 system_menu + system_role_menu 两表，不触碰 tenant_package；
--     悬空引用无安全/功能影响（权限查询 join system_menu 过滤 deleted，
--     套餐经 UI 编辑时按有效菜单重建）。影响面仅租户套餐管理页显示。
--
-- 对比方案否决理由（留档）：
--   * 前端路由注册容错过滤（不可解析即跳过）——遮掩根因（菜单数据与代码
--     事实漂移永续存在），SQL 清理可逆且根治，SC-003 唯一路径。
--
-- 判定语义（与前端一致，生成脚本 temp/gen-delete-set.js 模拟）：
--   后端 AuthConvert.java:54 组树前 removeIf(BUTTON)——按钮不进路由树；
--   前端 router-helper.ts findViewComponent：叶子菜单按 component 精确
--   四态+模糊 includes 匹配 glob 键，未命中即 console.error。
--   本删除集 = 不可解析叶子 + 向下闭包（含按钮）+ 向上收拢死目录
--   （外链行走 iframe 分支不删；保留功能行零误删断言通过）。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Backup（执行删除前先跑；表名带 t003 后缀，保留至 T008 终验后处置）
-- ----------------------------------------------------------------------------
-- CREATE TABLE system_menu_bak_t003 AS SELECT * FROM system_menu;
-- CREATE TABLE system_role_menu_bak_t003 AS SELECT * FROM system_role_menu;

-- ----------------------------------------------------------------------------
-- Fix（先修后删：8 行保留功能 component 数据错位修正）
-- ----------------------------------------------------------------------------
UPDATE system_menu SET component = 'system/operate-log/index'    WHERE id = 21;
UPDATE system_menu SET component = 'system/login-log/index'      WHERE id = 22;
UPDATE system_menu SET component = 'infra/api-access-log/index'  WHERE id = 86;
UPDATE system_menu SET component = 'infra/api-error-log/index'   WHERE id = 89;
UPDATE system_menu SET component = 'system/tenant/package/index' WHERE id = 182;
UPDATE system_menu SET component = 'infra/file-config/index'     WHERE id = 187;
UPDATE system_menu SET component = 'infra/data-source-config/index' WHERE id = 195;
UPDATE system_menu SET component = 'infra/web-socket/index'      WHERE id = 565;

-- ----------------------------------------------------------------------------
-- Delete（25 闭包根递归子树 + role_menu 悬空清理——官方两表口径）
-- ----------------------------------------------------------------------------
START TRANSACTION;

-- 期望删除行数：3,271（目录 140 / 菜单 675 / 按钮 2,456）
WITH RECURSIVE del(id) AS (
  SELECT id FROM system_menu WHERE id IN (
    -- 17 个被裁模块根
    114,   -- pay 支付管理
    148,   -- bpm 工作流程
    207,   -- report 报表管理（type=2 根）
    272,   -- mp 公众号
    373,   -- member 会员中心
    449,   -- mall 商城系统
    480,   -- crm CRM 系统
    597,   -- erp ERP 系统
    791,   -- ai1 AI Agent 平台
    860,   -- iot IoT 物联网
    959,   -- mes MES 系统
    1348,  -- wms WMS 系统
    1418,  -- im IM 即时通讯
    1476,  -- hrm HRM 人力资源
    1894,  -- fms FMS 财务系统
    8000,  -- pms PMS 项目管理
    8200,  -- oa OA 办公
    20738, -- ai2 AI2
    -- 2 个从未进基座的模块根
    1637,  -- cms CMS 系统
    12940, -- eam EAM 资产管理
    -- eam 外围目录
    22429, -- workbench 工作台
    22430, -- chart-center 图表中心
    -- infra demo03 演示页（erp 主子表）
    536,   -- demo03-inner
    549,   -- demo03-normal
    555    -- demo03-erp
  )
  UNION ALL
  SELECT m.id FROM system_menu m JOIN del d ON m.parent_id = d.id
)
DELETE FROM system_menu WHERE id IN (SELECT id FROM del);

-- 角色菜单关联清理（官方"迁移模块"口径：清悬空 menu_id；兼容 live 漂移态）
DELETE FROM system_role_menu
WHERE menu_id NOT IN (SELECT id FROM system_menu);

COMMIT;

-- ----------------------------------------------------------------------------
-- Post-check（删后断言，任一非零即回滚检查：RESTORE 见备份表）
-- ----------------------------------------------------------------------------
-- 1) 期望 0：不可解析叶子（component 非空的 t2 行，path 解析对 views 失配）
--    （以删除集生成脚本语义为准的抽样断言，逐行清单见 temp/delete-ids.json）
-- 2) 期望 0：SELECT COUNT(*) FROM system_role_menu rm
--      LEFT JOIN system_menu m ON rm.menu_id = m.id WHERE m.id IS NULL;
-- 3) 期望 195（3,507 - 3,312）：SELECT COUNT(*) FROM system_menu;
--    注：物理递归子树实删 3,312 行（较生成脚本语义集 3,271 多 41 行——语义集
--    只建模 status=0 运行时报错面，物理子树把停用行与挂死父按钮一并删除）。
--    41 行完整清单（删后逐 id 比对 bak 表差集实锚）：
--    794,855,856,857,858,859,12690,12957,12958,12959,12960,12961,13109,13259,
--    13417,13434,20745,20746,20747,20778,20779,20780,20781,21122,21125,21128,
--    21131,21560,21615,21618,21621,21624,21627,21635,25344,25379,25401,25403,
--    25405,25406,25407
--    本文件头部"3,271"为脚本语义口径，物理口径以 3,312 为准（2026-12-26 执行实录）。
