#!/usr/bin/env bash
# github_warmup.sh —— 等待 github.com 的 git 传输链路"热"了再退出（只预热，不执行任何 git 网络操作）
#
# 为什么需要它（memory/pitfalls.md 2026-12-07 "github.com git 传输链路阵发不可用"条）：
#   沙箱出网经 CodeBuddy LiteSandbox 本地代理 → 用户系统代理 → GitHub。
#   api.github.com 经此链路稳定；github.com（git push/pull 的传输端点）阵发不可用——
#   可用性窗口阵发出现，单次通后下一请求约半数失败，冷窗口可持续 3 分钟以上。
#   不预热的盲目重试会连续失败（实测 6 次）。
#
# 为什么只预热不执行 git（coding-discipline 第 10 条）：
#   commit_gate.js 只看外层命令文本，看不见脚本内部的 git 命令——
#   若本脚本内部调 git push，等于开一条绕过"禁止 push main"门禁的通道。
#   用法：bash checks/github_warmup.sh && git push   （exit 0 后立即执行 git）
#
# "热"的信号：对 git 传输端点发无凭据请求，返回 401 即该次请求通了
#   （401 = 服务器收到了请求并要求认证；不是错误）
# 必须连续 2 次 401 才算"热"：实测（20 次连续观测）github.com 可用性是阵发的——
#   单次 401 后下一请求约半数失败（孤立成功），连续 2 次 401 后下一请求 14/14 成功。
#   冷窗口可能持续 3 分钟以上（实测 14:57→15:00），故总上限取约 6 分钟。
#
# 退出码（对齐 checks/README 约定 0/1/2，2 专用于 hook 阻断）：
#   0 = 链路已热（连续 2 次 401）；1 = 超时未热 / 非 git 仓库 / 无 origin
# 不改 http.proxy、不碰凭据、不读注册表、不写死端口（curl 自动读 HTTPS_PROXY）

set -u

MAX_TRIES=24    # 上限次数
INTERVAL=4      # 每次间隔秒数（总上限约 (8+4)*24 ≈ 5 分钟）
TIMEOUT=8       # 单次 curl 超时秒数
NEED_STREAK=2   # 需要连续多少次 401 才算热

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
streak=0

for i in $(seq 1 "$MAX_TRIES"); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time "$TIMEOUT" "$probe_url" 2>/dev/null)
  # 401 = 通（无凭据被要求认证）；200 也算通（公开仓库匿名可读）
  if [ "$code" = "401" ] || [ "$code" = "200" ]; then
    streak=$((streak + 1))
    if [ "$streak" -ge "$NEED_STREAK" ]; then
      echo "[github_warmup] 链路已热（连续 $streak 次 HTTP $code，第 $i 次探测）—— 请立即执行 git 网络操作"
      exit 0
    fi
    echo "[github_warmup] 第 $i/$MAX_TRIES 次：通（HTTP $code），连续 $streak/$NEED_STREAK，继续确认稳定..." >&2
  else
    streak=0
    echo "[github_warmup] 第 $i/$MAX_TRIES 次：未通（HTTP ${code:-000}），连续计数清零，${INTERVAL}s 后重试..." >&2
  fi
  [ "$i" -lt "$MAX_TRIES" ] && sleep "$INTERVAL"
done

echo "[github_warmup] 超时：${MAX_TRIES} 次探测内未达到连续 ${NEED_STREAK} 次通（约 $(( (TIMEOUT + INTERVAL) * MAX_TRIES ))s）。" >&2
echo "  可能原因：系统代理到 github.com 的链路当前处于不可用窗口（可持续 3 分钟以上），或 github.com 不可达。" >&2
echo "  下一步：稍等 1-3 分钟重试本脚本；或在你的终端手动执行 git 命令（本机同样会遇到）。" >&2
exit 1
