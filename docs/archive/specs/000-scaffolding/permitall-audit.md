# @PermitAll 全仓清单化核对（000-scaffolding T16 审计产出）

> 任务：`specs/000-scaffolding/tasks.md` T16（plan.md 风险 1「@PermitAll 滥用是芋道漏洞集中模式」的审计落地）。
> 性质：纯审计文档，零代码改动（vendored 快照零触碰——行号在本审计时点稳定）。

## 审计口径

- **范围命令**：`grep -rn "@PermitAll" server/ --include="*.java"`，2026-12-14 实测 **31 处命中**（10 个 controller 的 28 处方法级真注解 + 安全框架 `YudaoWebSecurityConfigurerAdapter` 内 3 处机制注释行）。本清单 31 条全列，与命令输出逐条对应（verify 字面校验）。
- **配置层补充事实**：`yudao.security.permit-all_urls`（application.yaml:338-339，Spring relaxed binding 下与 `permit-all-urls` 键等价）另有 1 条 `/admin-api/mp/open/**`——mp 模块已禁用（DefaultController 落 501），属配置层死规则，不在本清单 31 条内（命令只扫注解）；此处登记备查，mp 模块永不启用则无需处理。
- **上游版本**：v2026.11 快照（锚 SHA 9be291b8，见 `server/UPSTREAM.md`）。
- **URL 前缀机制**：`WebProperties`（`yudao-spring-boot-starter-web`）按包名 Ant 规则给 controller 加前缀——`**.controller.admin.**`→`/admin-api`、`**.controller.app.**`→`/app-api`；`yudao-server` 的 `DefaultController` 不匹配任何规则 → 根路径无前缀。
- **注解生效机制**（核实自 `YudaoWebSecurityConfigurerAdapter.getPermitAllUrlsFromAnnotations`，:159-219）：启动时扫描全部 HandlerMethod 的方法级/类级 `@PermitAll` → 按 HTTP 方法注册到 Spring Security `requestMatchers(...).permitAll()`；兜底规则 `anyRequest().authenticated()`。

## 判定依据基线（成熟规范锚点）

- **Jakarta EE 官方语义**（`jakarta.annotation.security.PermitAll`，Common Annotations 1.0 起）：方法 "unchecked"、所有安全角色可调用——注解是授权例外不是业务审批，每处使用须入台账逐一判定。
- **OWASP API Security Top 10 2023**：API1 BOLA（匿名+对象 ID 默认高危）、API2 Broken Authentication（登录/发码/重置类端点是认证攻击面，须补偿控制：限流/验证码/防枚举/锁定）、API4 Unrestricted Resource Consumption（匿名发送类须频控）。
- **OWASP ASVS 4.0.3 V2.2.1**（反自动化：单账户失败尝试 ≤100 次/小时）；**ASVS 5.0 V6.3.8**（不得通过错误信息泄露账户存在性）。
- **OWASP Top 10 A01:2021/2025**：除公开资源外默认拒绝；匿名例外必须显式声明、显式评审。
- **行业通行**：登录/注册/验证码/OAuth2 token/三方回调等必须匿名的端点，匿名只是必要条件，配套补偿控制（频控、验签、防重放、防枚举）才是安全基线。

## 判定清单（31 条）

判定档位：**合理**（匿名属协议/业务必需且具备补偿控制）/ **需关注**（低危，登记补偿措施或取舍理由）/ **需处理**（登记处理方案与时点，不在 T16 实施）/ **非端点·不适用**（机制注释行）。

### A. AuthController —— `/admin-api/system/auth/*`（11 处）

| # | 位置（文件:行） | 端点 | 判定 | 事实依据（已核源码） |
|---|---|---|---|---|
| 1 | AuthController.java:69 | POST /login | 合理 | 登录语义必须匿名；service 层校验图形验证码（AdminAuthServiceImpl:104 `validateCaptcha`，开关 `yudao.captcha.enable` 类默认 true——注意 local profile 设 false 便于测试，生产须显式开） |
| 2 | AuthController.java:76 | POST /logout | 合理 | token 判空才调 service（:81），无 token 仅返回 true，无滥用面 |
| 3 | AuthController.java:88 | POST /refresh-token | 合理 | refreshToken 本身即凭证（service 校验令牌有效性），匿名属协议语义 |
| 4 | AuthController.java:123 | POST /register | **需关注** | 注册开关 `system.user.register-enabled` 读库判定（AdminUserServiceImpl:136），sql 种子默认 **'true'**（server/sql/mysql/ruoyi-vue-pro.sql:211）→ **管理后台匿名注册默认开启**；有图形验证码校验（AdminAuthServiceImpl:297）+租户账号配额约束（tenant.accountCount，:140-145）。B 端内部管理系统按 OWASP 不应公开注册——上线前关开关（infra_config 表改值）或加管理员审核 |
| 5 | AuthController.java:132 | POST /sms-login | 合理 | service 消耗短信验证码（useSmsCode 原子认领 SmsCodeServiceImpl:96-105，防并发重用）。补偿事项：登录限流默认关闭（:134 注释明示 + 芋道 issue #851）——启用短信登录时须评估打开 |
| 6 | AuthController.java:141 | POST /send-sms-code | 合理 | 三层频控实锤：手机号 60s 间隔+10 条/天（application.yaml:414-417 `send-frequency: 1m`/`send-maximum-quantity-per-day: 10`）+IP 20/天+10/小时（SmsCodeProperties:34,41）。补偿事项：非重置场景不校验图形验证码（AdminAuthServiceImpl:138——仅 RESET_PASSWORD scene 校验 captcha），公开部署时评估全场景强制 captcha |
| 7 | AuthController.java:149 | POST /reset-password | 合理 | 短信码+手机号双因子；验证码 5 次错误作废（SmsCodeProperties validateMaximumQuantity=5）。补偿事项：新密码 min 4 位（AuthResetPasswordReqVO:21）——弱密码下限，切片 1 涉及账号体系时与芋道默认密码策略一并评估 |
| 8 | AuthController.java:159 | GET /social-auth-redirect | 合理 | 仅生成三方授权跳转 URL（socialClientService.getAuthorizeUrl），无敏感返回 |
| 9 | AuthController.java:172 | POST /social-login | 合理 | 三方 code 换登录，三方平台侧已鉴权（:173 注释明示适合已绑定用户） |
| 10 | AuthController.java:181 | POST /create-qrcode | 合理 | qrcodeId+secret 双 UUID（IdUtil.simpleUUID ×2，AdminAuthQrcodeServiceImpl:31-32），SHA-256 入 Redis（:33）；@ApiAccessLog 请求/响应全关（:182）不泄敏 |
| 11 | AuthController.java:196 | POST /qrcode-login | 合理 | 轮询需 qrcodeId+secret 双因子（pollAuthQrcode 校验 SHA-256(secret)，AdminAuthQrcodeServiceImpl:45） |

### B. SmsCallbackController —— `/admin-api/system/sms/callback/*`（4 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 12 | SmsCallbackController.java:27 | POST /aliyun | **需处理**（时点：短信功能投入实际使用前——渠道数据已存在，见依据） | 四渠道 `parseSmsReceiveStatus` 均纯 JSON/参数解析、**零验签零来源校验**（AliyunSmsClient:75-89、TencentSmsClient:114-127、HuaweiSmsClient:134-144、QiniuSmsClient:111-121）→ 伪造回调可污染 sms_log 报送状态字段。OWASP 回调基线=验签+时间戳防重放+来源白名单。**渠道实态（复核修正）**：本地库 `system_sms_channel` 实有 3 行种子渠道（ALIYUN/DEBUG_DING_TALK/TENCENT，status=0 启用态，sql:9805-9807）；且回调解析链**不查渠道表**——`SmsClientFactoryImpl` 构造器按 `SmsChannelEnum` 全枚举注册 channelCodeClients（:39-49，与 DB 无关），`receiveSmsStatus(channelCode)` 直链可达。**真实近零暴露来自：后端仅本地开发态运行（非常驻部署、无公网暴露），非"无渠道配置"**——原稿"零渠道配置"归因失实（复审 P1-1 修正）。当前缓解事实：种子渠道的 api_key/secret 均为上游演示值不可用、sms_log 无真实业务数据，污染无实害面 |
| 13 | SmsCallbackController.java:37 | POST /tencent | 同 #12（TencentSmsClient:114 纯 JSON 解析零验签） | |
| 14 | SmsCallbackController.java:48 | POST /huawei | 同 #12（HuaweiSmsClient:134 参数解析零验签） | |
| 15 | SmsCallbackController.java:57 | POST /qiniu | 同 #12（QiniuSmsClient:111 纯 JSON 解析零验签） | |

### C. OAuth2OpenController —— `/admin-api/system/oauth2/*`（3 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 16 | OAuth2OpenController.java:86 | POST /token | 合理 | handler 内 Basic 客户端凭证鉴权（obtainBasicAuthorization+validOAuthClientFromCache，:120-122）——**非真匿名**，OAuth2 标准 token endpoint 语义；@ApiAccessLog 已 sanitize 敏感字段（:87） |
| 17 | OAuth2OpenController.java:147 | DELETE /token | 合理 | 同上 Basic 客户端凭证鉴权（:153-155） |
| 18 | OAuth2OpenController.java:165 | POST /check-token | 合理 | 同上 Basic 客户端凭证鉴权（:171-173） |

### D. TenantController —— `/admin-api/system/tenant/*`（3 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 19 | TenantController.java:45 | GET /get-id-by-name | **需关注**（枚举面） | 按名查租户 ID，返回 id 或 null（:49-51）——**租户存在性可枚举**。属登录前租户选择必需功能（登录界面需先解析租户）；响应统一 200+CommonResult 无状态码差异（无 4xx 泄露）。多租户 SaaS 通行取舍（对齐 ASVS V6.3.8 属已知的必要泄露），登记知悉 |
| 20 | TenantController.java:55 | GET /simple-list | **需关注**（枚举面） | 匿名返回**全部启用租户** id+name 清单（:58-61）——公开域名部署时租户名单对任意匿名者可见。多租户 B 端需登录页租户下拉属功能必需；登记：部署评估项（若公开暴露域名，评估改为认证后获取或按域名路由） |
| 21 | TenantController.java:65 | GET /get-by-website | 合理 | 域名反查租户，仅返回 id+name 两字段（:69-75，TenantRespVO 手工构造仅 set id/name），字段最小化 |

### E. CaptchaController —— `/admin-api/system/captcha/*`（2 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 22 | CaptchaController.java:29 | POST /get | 合理 | anji-captcha 滑块获取，登录前置。补偿事项：aj.captcha `req-frequency-limit-enable: false`（application.yaml:113）——匿名可高频刷验证码挑战图（Redis cache-type），资源耗尽风险低（anji 库默认配置），登记知悉 |
| 23 | CaptchaController.java:39 | POST /check | 合理 | 校验滑块答案；失败 5 次锁定（req-get-lock-limit: 5，application.yaml:114） |

### F. FileController —— `/admin-api/infra/file/*`（1 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 24 | FileController.java:104 | GET /{configId}/get/** | **需处理**（时点：切片 1 首个业务文件暴露前——plan.md 风险 1 已定调） | **芋道 issue #1188 已知未加固项**：@PermitAll+@TenantIgnore（:103-105），handler 零 token 校验（:122 `getFileStream(configId, path)` 直接按 configId+path 取流返回）。plan.md:106 原文定调：「头像可接受、健康报告附件不可接受——成熟修法=鉴权门禁或短时效预签名 URL，挂切片 1 首个业务暴露前」。**T16 登记判定，加固不在本任务内**（任务定义原文即挂切片 1） |

### G. DefaultController —— 根路径（yudao-server，1 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 25 | DefaultController.java:125 | ALL /test | **需处理**（时点：上线部署前删除或收紧） | 芋道测试端点：打印请求 query/header/body 全量入日志（:126-133 `log.info` 三连）。包名 `cn.iocoder.yudao.server.controller` 不匹配 admin/app Ant 规则（WebProperties:21,24）→ **完整路径为根路径 /test 无前缀**。匿名+日志回显请求体（可能含用户自提交的敏感字段）。挂上线部署清单：部署前删除该端点或加权限 |

### H. App 公共数据 —— `/app-api/system/*`（3 处）

| # | 位置 | 端点 | 判定 | 事实依据 |
|---|---|---|---|---|
| 26 | AppDictDataController.java:36 | GET /app-api/system/dict-data/type | **需关注**（枚举面） | 匿名按 type 枚举启用字典项，返回 id/label/value/dictType 四字段（AppDictDataRespVO 已核，字段最小化——无 remark 等内部字段）。风险=**全系统字典结构（类型名/选项集）对匿名可见且跨租户全局共享**。租户语义（复核修正）：请求校验层须带 tenant-id header（TenantSecurityWebFilter:87——/app-api/** 非 ignoreUrls），**但 DB 查询不做租户隔离**——`DictDataDO` 类级 `@TenantIgnore`（DictDataDO.java:19）+ 表 DDL 无 tenant_id 列（ruoyi-vue-pro.sql:528-544），`TenantDatabaseInterceptor` 检查 EntityType 注解后跳过该表（原稿"按租户隔离执行"方向写反——复审 P1-2 修正：字典为全局共享表，任意 tenant-id 可查全量字典）。多租户 B 端（医院/机构）若有租户定制字典，此端点为跨租户可见面——切片 0 数据建模时评估字典租户化需求 |
| 27 | AppAreaController.java:29 | GET /app-api/system/area/tree | 合理 | 中国行政区划静态内存树（AreaUtils.getArea 中国节点 children），纯公共数据无敏感面 |
| 28 | AppTenantController.java:34 | GET /app-api/system/tenant/get-by-website | 合理 | 同 #21 逻辑（域名反查+状态过滤+仅返回 id+name，AppTenantRespVO 已核仅两字段），app 端登录前租户解析必需 |

### I. 安全框架机制注释（3 处，非端点）

| # | 位置 | 内容 | 判定 |
|---|---|---|---|
| 29 | YudaoWebSecurityConfigurerAdapter.java:125 | `// 获得 @PermitAll 带来的 URL 列表，免登录` | 非端点·不适用（实现机制注释行） |
| 30 | 同文件:133 | `// 1.2 设置 @PermitAll 无需认证` | 非端点·不适用 |
| 31 | 同文件:165 | `// 获得有 @PermitAll 注解的接口` | 非端点·不适用 |

## 判定汇总（逐条清点）

| 档位 | 数量 | 条目 |
|---|---|---|
| 合理 | 18 | #1,2,3,5,6,7,8,9,10,11,16,17,18,21,22,23,27,28 |
| 需关注（低危·登记补偿/取舍） | 4 | #4（register 默认开）, #19（租户存在性枚举）, #20（租户名单枚举）, #26（字典结构枚举） |
| 需处理（登记方案与时点） | 6 | #12-15（SMS 回调验签，挂短信功能实际投入前——渠道种子数据已存在，触发点=短信功能真实使用时）, #24（文件下载加固，挂切片 1——#1188）, #25（/test 端点删除，挂上线部署） |
| 非端点·不适用 | 3 | #29,30,31（机制注释行） |
| **合计** | **31** | = grep 命中数 ✓ |

## 需处理项挂时点清单（登记，不在 T16 实施）

1. **FileController.getFileContent 加固**（#24/#1188）——鉴权门禁或短时效预签名 URL；触发：切片 1 首个业务文件暴露前（健康报告附件场景不可匿名可达）。已登记 `memory/pending-rules.md`。
2. **SMS 回调验签**（#12-15）——四渠道 parseSmsReceiveStatus 加验签+防重放；触发：短信功能实际投入使用前（**渠道种子数据已存在**——本地库 3 行启用态[演示凭据不可用]，回调解析链与 DB 无关恒可达；当前近零暴露来自本地开发态非常驻运行，而非"零渠道配置"——复审 P1-1 修正）。
3. **/test 端点处置**（#25）——删除或加权限；触发：上线部署前（部署清单项）。

另两处不构成任务的知悉项：register 开关生产关断（#4，部署配置项）、租户/字典枚举面（#19/#20/#26，公开域名部署时评估）。

## 结论

芋道 vendored 快照的 @PermitAll 使用面 **28 个真实匿名端点中 18 个判定合理**（登录/验证码/OAuth2/公共数据族均具备协议语义或补偿控制），4 个低危枚举面属多租户 B 端的功能性取舍（已登记部署评估项；#26 字典表为跨租户全局共享，切片 0 评估租户化），6 个需处理项全部已挂明确触发时点（其中 #24 是 plan 风险 1 已知项，与上游 issue #1188 处置口径一致）。**无立即处置项**——当前后端仅本地开发态运行（非常驻、无公网暴露）、种子渠道凭据为演示值不可用、无业务文件/真实短信数据，全部需处理项实际暴露面近零；审计结论支持「先记录、按触发点处置」策略，与 plan.md 风险 1 的既定节奏一致。

> 结论已记 `memory/decisions.md` 2026-12-14 行；处理项登记 `memory/pending-rules.md` 任务待办区。
