-- ============================================================================
-- prod-data-cleanup.sql —— 004 T6 演示数据清理（FR-001/002/003/009 / SC-003）
--   T7 执行期红队补丁（2026-12-30，执行内一并修正+偏差登记）：新增⑨QRTZ 幽灵
--   调度清理/⑩审计日志清理/admin 补挂部门+昵称邮箱脱演示/租户兜底改写
--   id!=1/套餐全清——详见下方各步注记。
-- ============================================================================
-- 目的：清除芋道 vendored 基座遗留的演示数据（演示账号/角色/部门/租户/
--   站内信/示例配置/被裁模块字典/示例文件配置），本地 DB 与种子 SQL 双轨
--   同步（防重建复活——SC-003 断言：种子重灌后演示数据零复活）。
--
-- 范围实锚（2026-12-29，live 库 SELECT 预检三查——数量+主键+抽样）：
--   * system_users：46 行中 45 个非白名单（种子 28+运行态累积 17——
--     isoadmin×16/t7/t10 走查残留等）；删除口径=username != 'admin'
--     AND deleted = 0（按 id 集合写法见下，行数以 post-check 落盘为准）
--   * system_role：37 行中 35 个非白名单（种子 7+运行态累积 28）；
--     保留白名单 code：super_admin(1)/common(2)
--   * system_dept：100 根保留（已改名"山东国康"）；101-109 演示树+
--     110/111（租户 121/122 根）/112/113/116/117/125 全删
--   * system_tenant：1 号保留；非 1 号全删（T7 红队补丁④：原锚 121/122/
--     165/166 已漂移——live 实况 20 租户含走查残留 iso-test-a/b×14 对
--     174-189/T10walkTenant 173/Peter 166；兜底改写 id != 1 同 dept 模式）；
--     套餐全删（111/113/114/119——原锚漏 119 T10walkTenant 套餐）
--   * admin 行脱演示（T7 红队补丁③）：dept_id 103（删除集内）→100 根；
--     post_ids [1,2] 随岗位删除悬空→置空；nickname"芋道源码"→"系统管理员"；
--     演示邮箱/手机号（13aoteman@126.com/18818260272）→置空（SC-005 用户
--     可见面——种子侧同步）
--   * 部门 100 根品牌残留（T7 红队补丁③b，Header 锚失实勘正）：live 库
--     名仍为"芋道源码"（brand-cleanup 只改了租户名未改部门名——脚本
--     Header"已改名山东国康"失实）；双侧 UPDATE 为"山东国康"+演示联系
--     方式置空（15888888888/ry@qq.com）
--   * system_notify_message：95 行全删（演示消息）；notify_template 0 行
--     （本地已空，种子亦无——register 模板未在本库，白名单项如实标注）
--   * infra_config：id 12（test2 垃圾行）+14-66（eam 52 行+ai2 1 行）删；
--     id 2（init-password）/7-10（url 监控）保留——生产基线登记对象（T8）
--   * 字典：dict_type 477 行删 454（非 system_/infra_ 前缀：mes/cms/oa/
--     eam/hrm/ai1/iot/pms/im/fms/bpm/promotion/crm/trade/brokerage/pay 等
--     16 前缀组）；dict_data 2188 行删 2084；保留 23+104（system_*/infra_*
--     枚举——登录日志/通知模板/短信/OAuth2 等运行依赖）
--   * pay demo 菜单树（用户 2026-12-29 二次拍板：整树 38 行口径）：本地 DB
--     已随 003 T003 menu-cleanup 闭包删除；种子侧 114"支付管理"整树 38 行
--     （含 demo 段 349/583-593 十二行+pay 正规功能段 26 行）+role_menu 97
--     行关联（role 2 十九行+role 109/111 七十八行）+套餐 111 数组内子树
--     id 一并清理（种子改写承载；DB 侧 DELETE 幂等零行无害——重灌库上
--     重跑本脚本时兜底清除）。偏差登记：实锚 38/97 vs T2 复审清单 4/6。
--   * 伴生残留（T2 复审移交+用户 2026-12-29 拍板纳入）：
--     infra_job id=33（demoJob）+39 行被裁模块 job（pay/mall/iot/hrm/cms/
--     ai2 等 handler 已随 T2-T4 删除，停用态死重——成熟规范：删 handler
--     同批清数据行，避免误启用即报错+审计误导；保留 25/26/27 三行——
--     accessLogCleanJob/errorLogCleanJob/jobLogCleanJob handler 代码实存）
--     system_oauth2_client id=40-42（biubiu test+yudao-sso-demo×2）
--     system_sms_template id=2/3/6/7/12（test/demo 模板）
--   * infra_file_config：12 行全为"（示例）"行（实锚排查无真实云密钥——
--     config 为示例串非凭证；id=22 七牛为 master 行）——演示数据同批删。
--     副作用如实登记：删除后无 master 存储配置，文件上传报错属预期
--     （营养业务自建存储后恢复，见 specs/004 偏差清单）
--   * QRTZ 表（T7 红队补丁①）：job_details/triggers 各 11 行中 8 个 job 的
--     handler 类已随 T2-T4 删除（pay/trade/brokerage 系）；JobHandlerInvoker
--     按 JOB_NAME 找 bean 失败即抛 ClassNotFound——重启后端每秒报错
--     （payNotifyJob cron=* * * * * ?）。按 FK 顺序删：cron_triggers→
--     triggers→job_details→fired_triggers；保留 3 个 handler 实存 job
--     （accessLogClean/errorLogClean/jobLogClean）的 QRTZ 行（种子同口径）。
--     qrtz_locks 2 行为 Quartz 集群锁骨架（STATE_ACCESS/TRIGGER_ACCESS），
--     调度器启动自动重建，保留不动。
--   * 审计日志（T7 红队补丁②）：login_log 220/operate_log 45/
--     api_error_log 7 行均为走查期演示活动痕迹（username 冗余字段指向
--     将删用户）——FR-003 演示数据清零字面遗漏面，live 侧全清（种子 0 行
--     已证，无需种子动作）。job_log/sms_log/mail_log 已 0 行。
--
-- 保留白名单（登录链路+系统骨架——plan 方案 C）：
--   admin 用户 / super_admin+common 角色 / 部门 100 根 / 1 号租户（山东国康）
--   / default OAuth2 客户端 / register 通知模板（种子侧；本库 0 行如实标注）
--
-- 前置条件（执行纪律）：
--   * 执行前先跑 Backup 段建备份表（保留至 T11 终验后处置，T003/T007 先例）
--   * live 执行前环境断言：SELECT DATABASE() 确认目标库为 ruoyi-vue-pro
--     （防跑错库事故——调研吸收实践）
--   * 删除前逐表 SELECT 预检（同 WHERE 三查：数量+主键+抽样——安全
--     DELETE 第一铁律；本文件 Post-check 段兼作预检查询；**预检数字按
--     执行当日实况核对，不照抄 Header 锚——2026-12-30 漂移实证**）
--   * 破坏性操作逐表用户确认（宪法 Must Never #2——T7 执行会话语境）
--   * SQL 直删绕过 @CacheEvict：执行后须重启后端（或清 Redis 权限缓存
--     permission_menu_id_list 等前缀键）再走查（menu-cleanup 先例口径）；
--     本地开发库 Redis 直走 FLUSHDB（数据全为会话/缓存——T7 拍板）
--   * 执行时后端须停机（48080 无监听窗口执行——避免删除期间并发写入
--     与 Quartz 调度干扰）
--
-- 幂等性：DELETE 按 id 集合/内容特征集合，重跑同 WHERE 零副作用；
--   悬空 role_menu 兜底语句 join 过滤，无 menu 悬空时零行。
--
-- 删除顺序（十步——先断令牌、先删关联表后删主表，防孤儿行；每步前
--   SAVEPOINT t7_step<N> 支持单步回退——T7 拍板增强，MySQL 误删手册进阶姿势）：
--   ①oauth2 token 断登录态 → ②user_role/user_post → ③system_users
--   → ④role_menu → ⑤system_role → ⑥system_dept 叶到根+admin 补挂
--   → ⑦tenant 侧（租户/套餐兜底改写） → ⑧通知/配置/字典/伴生残留
--   → ⑨QRTZ 幽灵调度（FK 顺序） → ⑩审计日志（运行态痕迹）
--
-- 重灌说明（menu-cleanup 先例）：本项目无自动重灌（无 spring.sql.init，
--   Quartz initialize-schema=NEVER）。需要完整重灌时：重放
--   server/sql/mysql/ruoyi-vue-pro.sql（DROP+CREATE 幂等）。种子已同步
--   清理（本任务双轨），重灌后即 SC-003 语义：演示数据零复活——本脚本
--   在重灌库上重跑亦幂等绿（post-check 全过）。
--
-- 否决方案留档：
--   * 芋道官方"优先停用不删"（菜单 status=1）——brand-cleanup 先例已
--     否决：演示账号属 OWASP A07:2025 默认凭据风险（CWE-798/1392），
--     停用不清除凭据记录；品牌白标场景库内残留即用户可见暴露。
--   * TRUNCATE 全清——保留白名单行（admin/系统角色/部门 100/租户 1）
--     不在删除集，TRUNCATE 会连白名单一起清。
--   * 逻辑删除（deleted=1）——演示数据目标是"不存在"而非"不可见"，
--     复活面与查询面均需归零（SC-003 走查断言零演示条目）。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Backup（执行删除前先跑；表名带 t006 后缀，保留至 T11 终验后处置）
--   T7 补丁扩展：+QRTZ 四表+审计日志四表（红队盲区对象一并可回滚）
-- ----------------------------------------------------------------------------
-- CREATE TABLE system_users_bak_t006 AS SELECT * FROM system_users;
-- CREATE TABLE system_role_bak_t006 AS SELECT * FROM system_role;
-- CREATE TABLE system_dept_bak_t006 AS SELECT * FROM system_dept;
-- CREATE TABLE system_tenant_bak_t006 AS SELECT * FROM system_tenant;
-- CREATE TABLE system_tenant_package_bak_t006 AS SELECT * FROM system_tenant_package;
-- CREATE TABLE system_notify_message_bak_t006 AS SELECT * FROM system_notify_message;
-- CREATE TABLE infra_config_bak_t006 AS SELECT * FROM infra_config;
-- CREATE TABLE system_dict_type_bak_t006 AS SELECT * FROM system_dict_type;
-- CREATE TABLE system_dict_data_bak_t006 AS SELECT * FROM system_dict_data;
-- CREATE TABLE system_oauth2_client_bak_t006 AS SELECT * FROM system_oauth2_client;
-- CREATE TABLE system_sms_template_bak_t006 AS SELECT * FROM system_sms_template;
-- CREATE TABLE infra_job_bak_t006 AS SELECT * FROM infra_job;
-- CREATE TABLE infra_file_config_bak_t006 AS SELECT * FROM infra_file_config;
-- CREATE TABLE system_user_role_bak_t006 AS SELECT * FROM system_user_role;
-- CREATE TABLE system_user_post_bak_t006 AS SELECT * FROM system_user_post;
-- CREATE TABLE system_role_menu_bak_t006 AS SELECT * FROM system_role_menu;
-- CREATE TABLE QRTZ_CRON_TRIGGERS_bak_t006 AS SELECT * FROM QRTZ_CRON_TRIGGERS;
-- CREATE TABLE QRTZ_TRIGGERS_bak_t006 AS SELECT * FROM QRTZ_TRIGGERS;
-- CREATE TABLE QRTZ_JOB_DETAILS_bak_t006 AS SELECT * FROM QRTZ_JOB_DETAILS;
-- CREATE TABLE QRTZ_FIRED_TRIGGERS_bak_t006 AS SELECT * FROM QRTZ_FIRED_TRIGGERS;
-- CREATE TABLE system_login_log_bak_t006 AS SELECT * FROM system_login_log;
-- CREATE TABLE system_operate_log_bak_t006 AS SELECT * FROM system_operate_log;
-- CREATE TABLE infra_api_access_log_bak_t006 AS SELECT * FROM infra_api_access_log;
-- CREATE TABLE infra_api_error_log_bak_t006 AS SELECT * FROM infra_api_error_log;
-- CREATE TABLE system_users_bak_t006_admin AS SELECT * FROM system_users WHERE id = 1;
--   （admin 行专项快照——补丁③ UPDATE 前后对照用）

-- ----------------------------------------------------------------------------
-- Delete（十步顺序；每步为独立小节，事务整体包裹；每步前 SAVEPOINT）
-- ----------------------------------------------------------------------------

-- 环境断言（执行会话首查；非绿即停）
-- SELECT DATABASE();  -- 必须为 ruoyi-vue-pro

START TRANSACTION;

-- ① oauth2 令牌：断演示账号登录态（本地 193 行全为演示会话；admin 的
--   令牌一并失效——重新登录即可，属清理预期）
SAVEPOINT t7_step1;
DELETE FROM system_oauth2_access_token;
DELETE FROM system_oauth2_refresh_token;

-- ② 关联表：user_role（49 行中 47 演示关联）+ user_post（11 行中 10 演示
--   关联；user_id=1 的 2 行保留——admin 岗位关联）
SAVEPOINT t7_step2;
DELETE FROM system_user_role WHERE user_id != 1;
DELETE FROM system_user_post WHERE user_id != 1;

-- ③ 用户主表：45 个演示账号（种子 28+运行态 17；白名单=admin）
SAVEPOINT t7_step3;
DELETE FROM system_users WHERE username != 'admin';

-- ④ 角色菜单关联：演示角色全清（35 非白名单角色）+ 兜底清悬空
--    （本地实测 0 悬空——T2+menu-cleanup 已清；保留兜底防种子侧漏网）
SAVEPOINT t7_step4;
DELETE FROM system_role_menu WHERE role_id NOT IN (SELECT id FROM (SELECT id FROM system_role WHERE code IN ('super_admin', 'common')) AS t);
DELETE FROM system_role_menu WHERE menu_id NOT IN (SELECT id FROM (SELECT id FROM system_menu) AS m);

-- ⑤ 角色主表：35 个演示角色（白名单 code=super_admin/common）
SAVEPOINT t7_step5;
DELETE FROM system_role WHERE code NOT IN ('super_admin', 'common');

-- ⑥ 部门：演示树全删（100 根白名单保留——已改名"山东国康"）
--    叶到根顺序删除（101-109 树+110/111 租户根+112/113/116/117/125 散根）
SAVEPOINT t7_step6;
DELETE FROM system_dept WHERE id IN (101,102,103,104,105,106,107,108,109,110,111,112,113,116,117,125);
-- 运行态兜底：任何非 100 根的残留部门（含后续走查新增）一并清除
DELETE FROM system_dept WHERE id != 100;
-- T7 补丁③ admin 行修正：补挂 100 根（dept_id=103 在删除集内——悬空修复）+
--   post_ids 置空（岗位将全删，[1,2] 悬空）+昵称"芋道源码"→"系统管理员"+
--   演示邮箱/手机置空（SC-005 用户可见面；种子侧同步）
UPDATE system_users SET dept_id = 100, post_ids = NULL, nickname = '系统管理员',
  email = NULL, mobile = NULL WHERE username = 'admin' AND id = 1;
-- T7 补丁③b 部门 100 根改名（live 侧——brand-cleanup 遗漏面勘正）：
--   "芋道源码"→"山东国康"+演示联系方式置空（Header 失实勘正，种子同步）
UPDATE system_dept SET name = '山东国康', phone = NULL, email = NULL
  WHERE id = 100 AND name = '芋道源码';

-- ⑦ 租户侧（T7 补丁④兜底改写）：非 1 号租户全删（原锚 121/122/165/166 已
--    漂移——2026-12-30 live 实况 20 租户：走查残留 iso-test-a/b×14 对
--    174-189+T10walkTenant 173+Peter 166；id != 1 兜底同⑥ dept 模式）；
--    套餐全删（111/113/114/119——原锚漏 119 T10walkTenant 套餐）；
--    租户侧角色已在⑤按 code 清（tenant_admin 非白名单）
SAVEPOINT t7_step7;
DELETE FROM system_tenant WHERE id != 1;
DELETE FROM system_tenant_package;

-- ⑧ 通知/配置/字典/伴生残留
SAVEPOINT t7_step8;
-- 站内信：95 行演示消息全清（无白名单行——通知发送对象均为演示账号）
DELETE FROM system_notify_message;
-- infra_config：test2 垃圾行（12）+ eam 编号规则 52 行（14-66 中 eam 段）+
-- ai2 工作流（66）——id 2/7/8/9/10 保留（生产基线登记对象，T8 语境）
DELETE FROM infra_config WHERE id = 12;
DELETE FROM infra_config WHERE category IN ('eam', 'ai2');
-- 字典：非 system_/infra_ 前缀全删（dict_type 454+dict_data 2084）
DELETE FROM system_dict_type WHERE type NOT LIKE 'system\_%' AND type NOT LIKE 'infra\_%';
DELETE FROM system_dict_data WHERE dict_type NOT LIKE 'system\_%' AND dict_type NOT LIKE 'infra\_%';
-- 伴生残留（T2 复审移交+用户拍板 2026-12-29 纳入；含 12-29 二次拍板死重 job 扩围）
-- job：id=33 demoJob + 39 行被裁模块 job（handler 已删）；保留 25/26/27（handler 实存）
DELETE FROM infra_job WHERE id NOT IN (25, 26, 27);
DELETE FROM system_oauth2_client WHERE id IN (40, 41, 42);                  -- biubiu test + yudao-sso-demo ×2
DELETE FROM system_sms_template WHERE id IN (2, 3, 6, 7, 12, 9, 10, 11, 17);  -- test/demo/bpm 模板（bpm 4 行为 12-29 拍板扩围：被裁模块同死重逻辑）
-- 第五批（2026-12-29 复审后拍板：P2-3 SMS 渠道改删+P3-1 范围外演示数据表一并清）
-- SMS 渠道：三行演示渠道（Ballcat 含阿里云 AK 形态串——上游公开演示串；调研四源一致
--   删+种子同步：渠道页明文露 apiKey/apiSecret 面+真渠道接入时新建不破坏链路——
--   P2-3 复审发现任务原文"保留禁用"与 FR-003 演示数据清零目标矛盾，拍板删除）
DELETE FROM system_sms_channel;
-- 演示内容表：公告/邮件账号/邮件模板/社交客户端/岗位（SC-003 断言清单原未覆盖——
--   复审 P3-1 发现，拍板一并清；social_client live 已 0 行仅种子侧复活源）
DELETE FROM system_notice;
DELETE FROM system_mail_account;
DELETE FROM system_mail_template;
DELETE FROM system_social_client;
DELETE FROM system_post;
-- user_post 保留行（admin 岗位关联）随 post 演示岗位删除同批清（悬空防线）
DELETE FROM system_user_post;
-- pay demo 树兜底（重灌库重跑语境：种子已改写但 menu-cleanup 未跑时兜底清除
--   114 整树 38 id——live 库已删，本 DELETE 幂等零行无害）
DELETE FROM system_menu WHERE id IN (114,118,119,120,121,123,124,125,126,127,128,135,122,778,779,780,781,136,137,141,142,143,147,349,583,584,388,389,585,586,587,588,589,590,591,592,593,921,922);
DELETE FROM system_role_menu WHERE menu_id IN (114,118,119,120,121,123,124,125,126,127,128,135,122,778,779,780,781,136,137,141,142,143,147,349,583,584,388,389,585,586,587,588,589,590,591,592,593,921,922);
-- 文件配置：12 行"（示例）"行全删（实锚无真实密钥；id=22 master 删除后
--   无默认存储——文件上传报错属预期，登记 specs/004 偏差清单）
DELETE FROM infra_file_config;

-- ⑨ QRTZ 幽灵调度（T7 红队补丁①）：handler 已删的 8 job（pay/trade/
--    brokerage 系）按 JOB_NAME 定向清；保留 handler 实存 3 job 的 QRTZ 行
--    （accessLog/errorLog/jobLogClean——与 infra_job 保留 25/26/27 同口径）。
--    FK 依赖顺序：先删 cron_triggers（子）→ triggers（父）→ job_details；
--    fired_triggers/scheduler_state/locks 无本批数据（fired=0 已证）。
--    种子 quartz.sql 同步削除（4 INSERT 行→3 job 口径）。
SAVEPOINT t7_step9;
DELETE FROM QRTZ_CRON_TRIGGERS
  WHERE TRIGGER_NAME IN ('payNotifyJob','payOrderSyncJob','payOrderExpireJob',
    'payRefundSyncJob','tradeOrderAutoCancelJob','tradeOrderAutoReceiveJob',
    'tradeOrderAutoCommentJob','brokerageRecordUnfreezeJob');
DELETE FROM QRTZ_TRIGGERS
  WHERE TRIGGER_NAME IN ('payNotifyJob','payOrderSyncJob','payOrderExpireJob',
    'payRefundSyncJob','tradeOrderAutoCancelJob','tradeOrderAutoReceiveJob',
    'tradeOrderAutoCommentJob','brokerageRecordUnfreezeJob');
DELETE FROM QRTZ_JOB_DETAILS
  WHERE JOB_NAME IN ('payNotifyJob','payOrderSyncJob','payOrderExpireJob',
    'payRefundSyncJob','tradeOrderAutoCancelJob','tradeOrderAutoReceiveJob',
    'tradeOrderAutoCommentJob','brokerageRecordUnfreezeJob');
DELETE FROM QRTZ_FIRED_TRIGGERS
  WHERE JOB_NAME IN ('payNotifyJob','payOrderSyncJob','payOrderExpireJob',
    'payRefundSyncJob','tradeOrderAutoCancelJob','tradeOrderAutoReceiveJob',
    'tradeOrderAutoCommentJob','brokerageRecordUnfreezeJob');

-- ⑩ 审计日志（T7 红队补丁②）：走查期演示活动痕迹——username 冗余字段
--    指向将删用户（登录日志页显示已删用户名）；种子侧 0 行（已证），
--    运行态全清。infra_api_access_log 当前 0 行，语句保留作幂等兜底。
SAVEPOINT t7_step10;
DELETE FROM system_login_log;
DELETE FROM system_operate_log;
DELETE FROM infra_api_access_log;
DELETE FROM infra_api_error_log;

COMMIT;

-- ----------------------------------------------------------------------------
-- Post-check（删后断言，人工核对落盘；亦兼作删除前 SELECT 预检——
--   期望值两用：删前=删除集行数，删后=0/保留集）
-- ----------------------------------------------------------------------------
-- 1) 用户：期望 1（仅 admin）
--    SELECT COUNT(*) FROM system_users WHERE deleted = 0;
-- 2) 角色：期望 2（super_admin/common）
--    SELECT COUNT(*) FROM system_role WHERE deleted = 0;
-- 3) 部门：期望 1（100 根"山东国康"）
--    SELECT COUNT(*) FROM system_dept WHERE deleted = 0;
-- 4) 租户：期望 1（1 号）——套餐期望 0
--    SELECT COUNT(*) FROM system_tenant WHERE deleted = 0;
--    SELECT COUNT(*) FROM system_tenant_package WHERE deleted = 0;
-- 5) 站内信：期望 0
--    SELECT COUNT(*) FROM system_notify_message;
-- 6) infra_config：期望 6（id 2/7/8/9/10/13——init-password 与 register-enabled
--    均属生产基线登记对象，T8 清单处置）
--    SELECT COUNT(*) FROM infra_config WHERE deleted = 0;
-- 7) 字典：dict_type 期望 23 / dict_data 期望 104
--    SELECT COUNT(*) FROM system_dict_type;
--    SELECT COUNT(*) FROM system_dict_data;
-- 8) 关联表：user_role 期望 2（admin→super_admin/common——种子含 role 1+2 两绑定）；
--    user_post 期望 0（原保留 2 行随 post 演示岗位第五批删除——悬空防线）；role_menu 期望 815（种子 879−64 悬空——
--    T2 移交的 64 条上游悬空 role_menu 被第④步兜底清除；其中 role 1=226/role 2=589）
--    SELECT COUNT(*) FROM system_user_role;
--    SELECT COUNT(*) FROM system_user_post;
--    SELECT COUNT(*) FROM system_role_menu;
-- 9) 伴生残留：job 期望 3（25/26/27）；oauth2/sms id 集合期望 0；
--    pay 树 38 id 在 system_menu/role_menu 期望 0
--    SELECT COUNT(*) FROM infra_job;
--    SELECT COUNT(*) FROM system_oauth2_client WHERE id IN (40,41,42);
--    SELECT COUNT(*) FROM system_sms_template WHERE id IN (2,3,6,7,12,9,10,11,17);
--    SELECT COUNT(*) FROM system_menu WHERE id IN (114,118,...922);
--    SELECT COUNT(*) FROM system_role_menu WHERE menu_id IN (114,...,922);
-- 10) 文件配置：期望 0
--    SELECT COUNT(*) FROM infra_file_config;
-- 10b) 第五批演示内容表全期望 0：sms_channel/notice/mail_account/mail_template/
--    social_client/post/user_post
--    SELECT COUNT(*) FROM system_sms_channel; SELECT COUNT(*) FROM system_notice;
--    SELECT COUNT(*) FROM system_mail_account; SELECT COUNT(*) FROM system_mail_template;
--    SELECT COUNT(*) FROM system_social_client; SELECT COUNT(*) FROM system_post;
--    SELECT COUNT(*) FROM system_user_post;
-- 11) oauth2 令牌：期望 0
--    SELECT COUNT(*) FROM system_oauth2_access_token;
-- 12) 悬空 role_menu（join 断言）：期望 0
--    SELECT COUNT(*) FROM system_role_menu rm
--      LEFT JOIN system_menu m ON rm.menu_id = m.id WHERE m.id IS NULL;
-- 13) SC-003 复核（种子重建语境）：重灌 ruoyi-vue-pro.sql 后跑本脚本，
--    上述 1-12 全过即"种子重建不复活"实证
-- 14) QRTZ（T7 补丁①）：job_details/triggers/cron_triggers 各期望 3
--    （accessLog/errorLog/jobLogClean——handler 实存同 infra_job 白名单）；
--    fired_triggers 期望 0
--    SELECT COUNT(*) FROM QRTZ_JOB_DETAILS;
--    SELECT COUNT(*) FROM QRTZ_TRIGGERS;
--    SELECT COUNT(*) FROM QRTZ_CRON_TRIGGERS;
--    SELECT COUNT(*) FROM QRTZ_FIRED_TRIGGERS;
-- 15) 审计日志（T7 补丁②）：四表全期望 0
--    SELECT COUNT(*) FROM system_login_log; SELECT COUNT(*) FROM system_operate_log;
--    SELECT COUNT(*) FROM infra_api_access_log; SELECT COUNT(*) FROM infra_api_error_log;
-- 16) admin 行修正核（T7 补丁③）：dept_id=100/post_ids NULL/nickname='系统管理员'
--    /email NULL/mobile NULL
--    SELECT id, username, dept_id, post_ids, nickname, email, mobile
--      FROM system_users WHERE id = 1;
-- 16b) 部门 100 核（T7 补丁③b）：name='山东国康'/phone NULL/email NULL
--    SELECT id, name, phone, email FROM system_dept WHERE id = 100;
-- 17) Redis 键（T7 补丁⑤，执行后另走 redis-cli）：期望 0
--    KEYS *（FLUSHDB 后空库）
-- 18) QRTZ 悬空 join 断言（同 12 模式）：期望 0
--    SELECT COUNT(*) FROM QRTZ_TRIGGERS t
--      LEFT JOIN QRTZ_JOB_DETAILS j ON t.JOB_NAME = j.JOB_NAME
--      WHERE j.JOB_NAME IS NULL;

