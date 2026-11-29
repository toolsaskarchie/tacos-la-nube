#!/bin/bash
# EC2 user data for the World 1 server (Amazon Linux 2023).
# Installs Node.js, fetches the app and runs it as a systemd service on port 8080.
# APP_URL points at a release tarball of this repository (set by the golden path).
set -euxo pipefail
APP_URL="${APP_URL:-https://github.com/toolsaskarchie/tacos-la-nube/archive/refs/tags/v1.0.0.tar.gz}"

dnf install -y nodejs
id taqueria >/dev/null 2>&1 || useradd --system --home /opt/taqueria taqueria
mkdir -p /opt/taqueria/app /var/lib/taqueria
curl -fsSL "$APP_URL" | tar -xz -C /opt/taqueria/app --strip-components=1
chown -R taqueria:taqueria /opt/taqueria /var/lib/taqueria

cat > /etc/systemd/system/taqueria.service <<'UNIT'
[Unit]
Description=Tacos La Nube
After=network-online.target

[Service]
User=taqueria
WorkingDirectory=/opt/taqueria/app
Environment=PORT=8080
Environment=DATA_DIR=/var/lib/taqueria
ExecStart=/usr/bin/node src/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now taqueria
