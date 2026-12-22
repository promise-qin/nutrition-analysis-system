# 轻量计划：部门 leaderUserId 清空语义修复（拍板 B）

> 日期：2026-12-22；轨道：plans/ 轻量（非 SDD——局部改动、口径明确）；来源：memory/pending-rules.md 待办 #9（2026-12-17 PR #81 P2-1 登记，用户 2026-12-22 拍板 B：后端补清空语义）。

## 问题

dept 编辑弹窗清空「负责人」静默不生效：前端 Select allowClear → `undefined` → JSON 键省略 → 后端 null → MyBatis-Plus `updateById` 默认 `FieldStrategy.NOT_NULL` 过滤 null → `SET` 子句不含 `leader_user_id`。phone/email 退格得空串可清（NOT_NULL 只判 null）——三字段行为不一致是 Long 字段无法产生空串的类型不对称假象。

## 调研结论（2026-12-22，网络+GitHub 充分调研）

- **REST 语义成熟规范**（RFC 7386 JSON Merge Patch）：null=清空、缺失=不变——全量表单 PUT 的用户直觉语义即「null=清空」；实现却是 null=忽略，语义与实现不一致是病根
- **ORM 机制**（MyBatis-Plus 3.5.18.1，本仓版本）：字段级 `@TableField(updateStrategy = FieldStrategy.ALWAYS)` 是社区共识首选；全局 `update-strategy: ignored` 公认事故高发点；`IGNORED` 已废弃推荐 `ALWAYS`
- **上游先例**：芋道上游 `DictDataDO.cssClass` 正是字段级 ALWAYS（本仓 vendored 版 `DictDataDO.java:60` 同款，属上游代码）——上游在需要清空的字段上就用此模式
- **上游处置**：dept 负责人清空是上游已知 issue 且作者搁置两次（Gitee I5TDYL 2022「null 的更新很麻烦」；GitHub #990 2025-10「先暂时忽略哈，用途不大」）——上游不修，本修复属 vendored 本地补丁，走 T17 isPathValid 同款流程（UPSTREAM.md 登记+advisory watch 对照点）

## 方案（采纳：字段级注解）

`DeptDO.leaderUserId`（`server/yudao-module-system/.../dept/DeptDO.java:50`）加 `@TableField(updateStrategy = FieldStrategy.ALWAYS)` + import（DictDataDO 同款形态）。

否决：UpdateWrapper.set(null)（diff 更大、上游同类场景选注解式）；全局 update-strategy（事故高发）；@JsonSetter/空串约定（需动 DTO+前端，跨 001 边界）。phone/email 不动——空串通道已可清（用户可感知行为已正常），没坏不修。

## 语义影响面

- null 从「忽略」→「清空」；现有唯一调用方=001 dept-form 全量提交（null 必然来自用户清空），行为无破坏
- Java 注解不进 OpenAPI schema——契约黄金文件零 diff（免 regen）；非破坏性变更不需 ADR
- 语义记载落 001 归档件偏差清单 + dept-form.tsx 注释更新

## 步骤（复现先行）

1. ~~落盘本计划~~ ✅（本文件）
2. pending-rules #9 追加拍板 B 记录
3. **复现测试**（红）：`server/yudao-server/src/test/java/cn/iocoder/yudao/server/DeptLeaderClearTest.java` 新建——`@SpringBootTest`+local profile（compose 双容器前置）+`@Transactional` 回滚+租户上下文前置；调 `deptService.updateDept`（leaderUserId=null）断言 DB 为 null → 注解未加时必红
4. **实施**（绿）：DeptDO 加注解 → 测试转绿
5. 全量验证：`mvn test -Dtest=DeptLeaderClearTest,OpenApiSpecTest -Dsurefire.failIfNoSpecifiedTests=false` + `mvn spotless:check checkstyle:check`
6. UPSTREAM.md 登记一行补丁；dept-form.tsx 注释改写
7. 独立 PR（全流程复审+核记）→ 合并后回填 001 偏差清单 + pending-rules #9 销项

## 验收标准

- DeptLeaderClearTest 红绿两态实录（先失败证明测试在测真问题，后通过证明修复）
- OpenApiSpecTest 绿（契约零 diff）
- spotless/checkstyle 绿（白名单外不改不红）
- UPSTREAM.md 补丁行落盘；001 偏差清单回填；#9 销项

## 降级预案

集成测试遇租户/缓存基建障碍（@CacheEvict 需 Redis 事务外交互等）→ 降级为接口级红绿实录（起后端 48080+curl PUT null+DB 查证，000 T7/T14 同款），**如实登记降级理由**，不静默降级。
