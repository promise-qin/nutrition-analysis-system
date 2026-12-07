## 变更

<!-- 改了什么、为什么（一句话说清动机；细节让 diff 说话） -->

## 验证

<!-- 跑了哪些命令，结果如何。没跑的如实写"未跑"+原因，不暗示已验证 -->

## 自审

- [ ] 已读全部删除行（`git diff origin/main...HEAD -U0 | grep -E '^-[^-]'`）——被删的错误处理/校验是静默行为变更
- [ ] 新增的 `skip|disable|block|exclude|TODO` 均可追溯到任务
- [ ] 规则/配置文件改动（`CODEBUDDY.md` `.codebuddy/`）已单列说明
- [ ] `node checks/run_all.js` 全绿

## 风险与回滚

<!-- 已知风险 / 刻意未做的部分 / 回滚方式（squash 合入 = revert 本 commit） -->
