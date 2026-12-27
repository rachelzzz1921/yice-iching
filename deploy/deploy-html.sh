#!/usr/bin/env bash
# 把本地单文件 易测.html 发布到 http://47.237.68.213/
# 用法：SERVER_IP=47.237.68.213 ./deploy/deploy-html.sh

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CODE_ROOT="$ROOT"
HTML_SRC="${HTML_SRC:-$CODE_ROOT/../易测.html}"
if [[ ! -f "$HTML_SRC" ]]; then
  HTML_SRC="$CODE_ROOT/iching-oracle/public/yice.html"
fi
if [[ ! -f "$HTML_SRC" ]]; then
  echo "找不到 易测.html，请先在 iching-oracle 执行: npm run build:html" >&2
  exit 1
fi

SERVER_IP="${SERVER_IP:-47.237.68.213}"
SSH_USER="${SSH_USER:-admin}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_ed25519}"
APP_DIR="${APP_DIR:-/opt/iching}"
WWW_DIR="${WWW_DIR:-$APP_DIR/www}"
SSH_OPTS=(-o StrictHostKeyChecking=accept-new -o IdentitiesOnly=yes -o ConnectTimeout=20 -o ServerAliveInterval=15 -o ServerAliveCountMax=4 -o AddressFamily=inet -i "$SSH_KEY")
REMOTE="${SSH_USER}@${SERVER_IP}"

echo "==> 发布 $(basename "$HTML_SRC") → http://${SERVER_IP}/"
echo "==> 目标 ${REMOTE}:${WWW_DIR}/index.html"

ssh "${SSH_OPTS[@]}" "$REMOTE" "sudo mkdir -p ${WWW_DIR} && sudo chown -R ${SSH_USER}:${SSH_USER} ${WWW_DIR}"
scp "${SSH_OPTS[@]}" "$HTML_SRC" "${REMOTE}:${WWW_DIR}/index.html.tmp"
ssh "${SSH_OPTS[@]}" "$REMOTE" "mv ${WWW_DIR}/index.html.tmp ${WWW_DIR}/index.html && chmod 644 ${WWW_DIR}/index.html"

scp "${SSH_OPTS[@]}" \
  "$CODE_ROOT/deploy/nginx-shared.conf" \
  "$CODE_ROOT/deploy/nginx-sync.sh" \
  "${REMOTE}:${APP_DIR}/deploy/"
ssh "${SSH_OPTS[@]}" "$REMOTE" "chmod +x ${APP_DIR}/deploy/nginx-sync.sh && cd ${APP_DIR} && sudo ./deploy/nginx-sync.sh"

echo "==> 验收"
curl -4 -sS -o /tmp/yice-live.html -w "http://%{url_effective}  %{http_code}  %{size_download}B\n" --max-time 20 "http://${SERVER_IP}/"
rg -n "<title>|开始问卜|海外顶级|深入追问" /tmp/yice-live.html | head
echo "打开 http://${SERVER_IP}/"
