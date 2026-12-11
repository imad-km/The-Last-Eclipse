#!/usr/bin/env bash
# ALEXANDER server setup for a Ubuntu / Debian VPS.
# Run it from this folder as root:   sudo bash setup.sh
# It installs Node.js (if missing), the "ws" package, opens port 9898,
# and makes the server start by itself (also after a reboot).
set -e
cd "$(dirname "$0")"
DIR="$(pwd)"
PORT="${PORT:-9898}"

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  echo "== installing Node.js 20"
  apt-get update -y
  apt-get install -y curl ca-certificates
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi
echo "== node $(node -v)"

echo "== installing the server packages"
npm install --omit=dev

if command -v ufw >/dev/null 2>&1; then
  echo "== opening port $PORT in the firewall (ufw)"
  ufw allow "$PORT"/tcp || true
fi

echo "== making the service"
cat > /etc/systemd/system/alexander.service <<UNIT
[Unit]
Description=Alexander multiplayer server
After=network.target

[Service]
WorkingDirectory=$DIR
ExecStart=$(command -v node) $DIR/server.js
Environment=PORT=$PORT
Restart=always
RestartSec=2
User=root

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable alexander
systemctl restart alexander
sleep 1
systemctl --no-pager status alexander | head -n 12 || true
echo
echo "== done. Check it:  curl http://127.0.0.1:$PORT/health"
echo "   Then open  http://<your-vps-ip>:$PORT/  in a browser."
echo "   Logs:      journalctl -u alexander -f"
