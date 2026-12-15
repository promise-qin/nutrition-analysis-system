## 变更

<!-- 改了什么、为什么（一句话说清动机；细节让 diff 说话） -->

## 验证

<!-- 跑了哪些命令，结果如何。没跑的如实写"未跑"+原因，不暗示已验证 -->

## 自审

- [ ] 已读全部删除行（`git diff origin/main...HEAD -U0 | grep -E '^-[^-]'`）——被删的错误处理/校验是静默行为变更
- [ ] 新增的 `skip|disable|block|exclude|TODO` 均可追溯到任务
- [ ] 规则/配置文件改动（`CODEBUDDY.md` `.codebuddy/`）已单列说明
- [ ] 结构性表述变更（C 系列/任务计数/清单）已全仓 grep 引用核对——历史登记白名单（CHANGELOG/specs/memory 流水）外零残留（2026-12-15 立项：C 系列表述三次同型漂移根治配套；C12 会拦活文档，本条管登记豁免面）
- [ ] `node checks/run_all.js` 全绿

## 合并前事实性复审（coding-discipline 第 11 条，2026-12-12 立规）

- [ ] 独立证伪复审已做（Explore 代理逐句证伪 + 主线程亲验 P1 发现），核记已落 `specs/<NNN>/review-records/PR-<N>.md`；或轻量 PR 标注"简化复审"
- [ ] P1 级发现已修复并重新验证（无 P1 或修复闭环后才可勾选）

## 风险与回滚

<!-- 已知风险 / 刻意未做的部分 / 回滚方式（squash 合入 = revert 本 commit） -->
