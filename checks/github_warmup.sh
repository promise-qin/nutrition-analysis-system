#!/usr/bin/env bash
# github_warmup.sh —— 等待 github.com 的 git 传输链路"热"了再退出（只预热，不执行任何 git 网络操作）
#
# 为什么需要它（memory/pitfalls.md 2026-12-07 "沙箱代理"条）：
#   沙箱出网经 CodeBuddy LiteSandbox 本地代理 → 用户系统代理 → GitHub。
#   api.github.com 经此链路稳定；github.com（git push/pull 的传输端点）有"冷启动"——
#   空闲后首个连接 TLS 握手都不开始就超时，预热后连续请求正常。
#   不预热的盲目重试会连续失败（实测 6 次）。
#
# 为什么只预热不执行 git（coding-discipline 第 10 条）：
#   commit_gate.js 只看外层命令文本，看不见脚本内部的 git 命令——
#   若本脚本内部调 git push，等于开一条绕过"禁止 push main"门禁的通道。
#   用法：bash checks/github_warmup.sh && git push   （exit 0 后立即执行 git）
#
# "热"的信号：对 git 传输端点发一个无凭据请求，返回 401 即链路已通
#   （401 = 服务器收到了请求并要求认证，正是我们要的"通"；不是错误）
#
# 退出码（对齐 checks/README 约定 0/1/2，2 专用于 hook 阻断）：
#   0 = 链路已热；1 = 超时未热 / 非 git 仓库 / 无 origin
# 不改 http.proxy、不碰凭据、不读注册表、不写死端口（curl 自动读 HTTPS_PROXY）

set -u

MAX_TRIES=8      # 上限次数
INTERVAL=4       # 每次间隔秒数（总上限约 (12+4)*8 ≈ 2 分钟）
TIMEOUT=12       # 单次 curl 超时秒数

url=$(git remote get-url origin 2>/dev/null)
if [ -z "$url" ]; then
  echo "[github_warmup] 无法取得 origin URL（非 git 仓库或无 origin remote）" >&2
  exit 1
fi
# 只处理 HTTPS 远程；其他形式（SSH 等）不走 HTTP 链路，无需预热
case "$url" in
  https://*) ;;
  *) echo "[github_warmup] origin 非 HTTPS（$url），无需预热" >&2; exit 0 ;;
esac

probe_url="${url%/}/info/refs?service=git-upload-pack"

for i in $(seq 1 "$MAX_TRIES"); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time "$TIMEOUT" "$probe_url" 2>/dev/null)
  # 401 = 通（无凭据被要求认证）；200 也算通（公开仓库匿名可读）
  if [ "$code" = "401" ] || [ "$code" = "200" ]; then
    echo "[github_warmup] 链路已热（第 $i 次探测，HTTP $code）—— 请立即执行 git 网络操作"
    exit 0
  fi
  echo "[github_warmup] 第 $i/$MAX_TRIES 次探测未通（HTTP ${code:-000}），${INTERVAL}s 后重试..." >&2
  [ "$i" -lt "$MAX_TRIES" ] && sleep "$INTERVAL"
done

echo "[github_warmup] 超时：${MAX_TRIES} 次探测均未通（约 $(( (TIMEOUT + INTERVAL) * MAX_TRIES ))s）。" >&2
echo "  可能原因：系统代理到 github.com 的链路冷启动窗口较长，或 github.com 当前不可达。" >&2
echo "  下一步：稍等 1-2 分钟重试本脚本；或在你的终端手动执行 git 命令（本机同样会撞冷启动）。" >&2
exit 1
