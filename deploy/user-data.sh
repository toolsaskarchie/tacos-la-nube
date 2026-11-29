#!/bin/bash
# EC2 user data for the World 1 server (Amazon Linux 2023).
# Installs Node.js, fetches the app and runs it as a systemd service on port 80.
# APP_URL points at a release tarball of this repository (set by the golden path).
# ORDER_MODE comes from Parameter Store on every start (Level 3: whatsapp, Level 4: online).
set -euxo pipefail
APP_URL="${APP_URL:-https://github.com/toolsaskarchie/tacos-la-nube/archive/refs/tags/v1.3.0.tar.gz}"
ORDER_MODE_PARAM="${ORDER_MODE_PARAM:-/tacos-la-nube/order-mode}"
ORDER_MODE_DEFAULT="${ORDER_MODE_DEFAULT:-whatsapp}"

dnf install -y nodejs
id taqueria >/dev/null 2>&1 || useradd --system --home /opt/taqueria taqueria
mkdir -p /opt/taqueria/app /var/lib/taqueria
curl -fsSL "$APP_URL" | tar -xz -C /opt/taqueria/app --strip-components=1
chown -R taqueria:taqueria /opt/taqueria /var/lib/taqueria

# Reads ORDER_MODE from Parameter Store before each start; falls back to the default if the parameter is missing.
cat > /opt/taqueria/load-config.sh <<SCRIPT
#!/bin/bash
TOKEN=\$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
REGION=\$(curl -s -H "X-aws-ec2-metadata-token: \$TOKEN" http://169.254.169.254/latest/meta-data/placement/region)
MODE=\$(aws ssm get-parameter --region "\$REGION" --name "$ORDER_MODE_PARAM" --query Parameter.Value --output text 2>/dev/null || echo "$ORDER_MODE_DEFAULT")
mkdir -p /run/taqueria
echo "ORDER_MODE=\$MODE" > /run/taqueria/env
SCRIPT
chmod 755 /opt/taqueria/load-config.sh

cat > /etc/systemd/system/taqueria.service <<'UNIT'
[Unit]
Description=Tacos La Nube
After=network-online.target

[Service]
User=taqueria
WorkingDirectory=/opt/taqueria/app
Environment=PORT=80
Environment=DATA_DIR=/var/lib/taqueria
ExecStartPre=+/opt/taqueria/load-config.sh
EnvironmentFile=-/run/taqueria/env
# Port 80 without running as root.
AmbientCapabilities=CAP_NET_BIND_SERVICE
ExecStart=/usr/bin/node src/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT

systemctl daemon-reload
systemctl enable --now taqueria
