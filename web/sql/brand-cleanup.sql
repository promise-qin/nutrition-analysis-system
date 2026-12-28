-- ============================================================================
-- brand-cleanup.sql —— 003 T007 品牌清理 DB 侧（待办 #24 ③④）
-- ============================================================================
-- 目的：芋道 vendored 基座遗留的演示外链菜单与演示租户名清理（品牌白标）。
--   ③首页外链菜单：作者动态(194)/Boot 开发文档(347)/Cloud 开发文档(348)
--     ——T003 裁剪后幸存的全部 http 外链菜单（component 为 NULL 的目录型外链）。
--   ④系统租户名：system_tenant id=1"芋道源码"→"山东国康"（用户拍板）。
--     本快照（2026.11）DESCRIBE 实锚：system_tenant 无 system_title/logo_url
--     等租户品牌化字段（该字段族属芋道更新版），name 为唯一品牌字段。
--
-- 备份表（保留至 T008 终验后处置，T003 同款纪律）：
--   system_menu_bak_t007（3 行）/ system_role_menu_bak_t007（1 行）
--   / system_tenant_bak_t007（1 行）
--
-- 前置条件：
--   * docker compose 双容器 healthy（MySQL 13306 / Redis 16379）
--   * 本脚本幂等可重放（DELETE 按 id 集合；UPDATE 重跑同值无害）
--
-- 执行实录（2026-12-28，用户逐项确认：删除 3 行/租户名"山东国康"）：
--   menu 3,312→195 后本批再删 3（195→192）；role_menu 关联 1 行清理；
--   tenant name=山东国康；全库 path LIKE 'http%' 归零。
--   Redis 无权限缓存键（后端未运行态执行，起服从 DB 重建，免 DEL 补偿）。
--
-- 重灌说明：重放 server/sql/mysql/ruoyi-vue-pro.sql（幂等 DROP+CREATE）
--   会还原全部 3,507 行菜单与租户种子——本脚本须在其后重跑。
--
-- 否决方案留档：status=1 停用不删（芋道官方"优先停用"建议）——外链
--   菜单与租户名属品牌白标目标而非功能裁剪，库内残留即用户可见暴露，
--   删除+备份表+本脚本可重放优于停用。
-- ============================================================================

-- ③ 外链菜单删除（含 role_menu 关联）
DELETE FROM system_role_menu WHERE menu_id IN (194, 347, 348);
DELETE FROM system_menu WHERE id IN (194, 347, 348);

-- ④ 系统租户改名（用户拍板"山东国康"）
UPDATE system_tenant SET name = '山东国康', updater = '1', update_time = NOW() WHERE id = 1;

-- post-check（应全为预期值）
-- SELECT COUNT(*) FROM system_menu WHERE id IN (194,347,348);        -- 期望 0
-- SELECT COUNT(*) FROM system_role_menu WHERE menu_id IN (194,347,348); -- 期望 0
-- SELECT name FROM system_tenant WHERE id = 1;                        -- 期望 山东国康
-- SELECT COUNT(*) FROM system_menu WHERE path LIKE 'http%';           -- 期望 0
