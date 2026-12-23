# 顶栏成熟范式改造（2026-12-23）

> 轻量计划（sdd-workflow §0 双轨——局部改动/口径明确，不立 spec）。来源：用户实测后"系统内界面全面优化"讨论第二轮（顶栏专项）；成熟规范调研（vben 5 源码/ant-design-pro 官方 AvatarDropdown/antd 6 迁移文档/envydesign/zeroheight/Salt）后实施。

## 用户拍板（四项）

1. 顶栏左侧只放品牌区（渐变方标+双语名——登录页 v8 同源）；触发器不动（Sider 自带维持）；面包屑留页内（后续批次讨论）
2. 用户区改头像下拉（popupRender 身份卡+个人中心/偏好设置[not-implemented 占位]+登出 danger 尾部）
3. 顶栏 sticky 固定（Sider 同步 sticky 防脱节）+全屏按钮（原生 Fullscreen API 零新依赖）
4. 右侧独立小按钮维持（全屏/语言/主题），用户菜单最右（vben 垫底原则）

## 改动文件（5）

- `web/src/layouts/main.tsx`：品牌区+右侧组+用户菜单（popupRender/styles.root——antd 6 正确 API，dropdownRender/overlayStyle 已废弃）+sticky 双柱+全屏双态
- `web/src/locales/zh.ts`+`en.ts`：layout 组 5 新键（fullscreen/fullscreenExit/profile/preferences/userRole）
- `web/src/router/index.tsx`：/profile、/preferences 占位路由（not-implemented 同款，不进侧栏白名单）
- `web/src/theme/global.css`：.user-pill hover 态（rgba+深色通道）
- `web/src/pages/not-implemented.tsx`：Space direction→orientation（antd 6 迁移——存量债因新路由高频可达而暴露，顺手修）

## 验证实录

- 四命令：typecheck 0 错 / lint 0 error（25 存量 warn）/ build 4.56s / run_all exit 0（doc_consistency 0 warning）
- API 级：登录→get-permission-info（nickname 芯片数据）/ 三路由 200
- playwright DOM 走查（agent-browser daemon 挂起第九次→60s 止损降级 channel:chrome）：品牌区双语名 ✓ / header+sider 双 sticky ✓ / 用户 pill（首字+昵称）✓ / popupRender 身份卡+三菜单项 ✓ / 占位页跳转 ✓ / 登出回登录 ✓ / Space 警告修复后 console 与基线一致（HydrateFallback+404 为既有存量）/ 深色主题 rgb(20,20,20) 派生 ✓
- DESIGN.md Components 节补 header 条目（品牌区规格+用户菜单结构+sticky+antd 6 API 纪律）

## 后续批次（另行讨论，登记 pending-rules）

面包屑位置（页内 vs 上收）/ 页头主操作右置 / ProTable options 工具条 / 搜索区形态 / 操作列收纳——页面内布局批次。
