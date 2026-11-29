#!/bin/bash
# EC2 user data for the World 1 server (Amazon Linux 2023).
# Installs Node.js, fetches the app and runs it as a systemd service.
#   Level 3: SITE_DOMAIN empty  -> the app answers HTTP on port 80 (the WhatsApp catalog, no customer data).
#   Level 4: SITE_DOMAIN set    -> Caddy answers 80/443 with a free Let's Encrypt certificate and forwards to the app on 8080.
#            SITE_DOMAIN=<handle>.piezaporpieza.app (Archie writes its A record to the Elastic IP),
#            or SITE_DOMAIN=sslip to use <ip>.sslip.io when there's no DNS record (fallback without Archie).
# APP_URL points at a release tarball of this repository (set by the golden path).
# ORDER_MODE comes from Parameter Store on every start (Level 3: whatsapp, Level 4: online).
set -euxo pipefail
APP_URL="${APP_URL:-https://github.com/toolsaskarchie/tacos-la-nube/archive/refs/tags/v1.3.1.tar.gz}"
ORDER_MODE_PARAM="${ORDER_MODE_PARAM:-/tacos-la-nube/order-mode}"
ORDER_MODE_DEFAULT="${ORDER_MODE_DEFAULT:-whatsapp}"
SITE_DOMAIN="${SITE_DOMAIN:-}"
CADDY_VERSION="2.11.9"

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

if [ -n "$SITE_DOMAIN" ]; then APP_PORT=8080; else APP_PORT=80; fi

cat > /etc/systemd/system/taqueria.service <<UNIT
[Unit]
Description=Tacos La Nube
After=network-online.target

[Service]
User=taqueria
WorkingDirectory=/opt/taqueria/app
Environment=PORT=$APP_PORT
Environment=DATA_DIR=/var/lib/taqueria
ExecStartPre=+/opt/taqueria/load-config.sh
EnvironmentFile=-/run/taqueria/env
# Port 80 without running as root (Level 3).
AmbientCapabilities=CAP_NET_BIND_SERVICE
ExecStart=/usr/bin/node src/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT

if [ -n "$SITE_DOMAIN" ]; then
  # Caddy: HTTPS with a free Let's Encrypt certificate, renewed on its own; forwards to the app on 8080.
  ARCH=$(uname -m | sed 's/aarch64/arm64/; s/x86_64/amd64/')
  TGZ="caddy_${CADDY_VERSION}_linux_${ARCH}.tar.gz"
  BASE="https://github.com/caddyserver/caddy/releases/download/v${CADDY_VERSION}"
  cd /tmp && curl -fsSLO "$BASE/$TGZ" && curl -fsSL "$BASE/caddy_${CADDY_VERSION}_checksums.txt" | grep " $TGZ\$" | sha512sum -c -
  tar -xzf "$TGZ" -C /usr/local/bin caddy && chmod 755 /usr/local/bin/caddy
  id caddy >/dev/null 2>&1 || useradd --system --home /var/lib/caddy caddy
  mkdir -p /etc/caddy /var/lib/caddy && chown caddy:caddy /var/lib/caddy

  # The site's name: the A record Archie wrote, or <ip>.sslip.io (computed at each start) as the fallback.
  cat > /opt/taqueria/load-domain.sh <<SCRIPT
#!/bin/bash
DOMAIN="$SITE_DOMAIN"
if [ "\$DOMAIN" = "sslip" ]; then
  TOKEN=\$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
  IP=\$(curl -s -H "X-aws-ec2-metadata-token: \$TOKEN" http://169.254.169.254/latest/meta-data/public-ipv4)
  DOMAIN="\${IP//./-}.sslip.io"
fi
mkdir -p /run/caddy
echo "SITE_DOMAIN=\$DOMAIN" > /run/caddy/env
SCRIPT
  chmod 755 /opt/taqueria/load-domain.sh

  cat > /etc/caddy/Caddyfile <<'CADDY'
{$SITE_DOMAIN} {
	reverse_proxy localhost:8080
}
CADDY

  cat > /etc/systemd/system/caddy.service <<'UNIT'
[Unit]
Description=Caddy (HTTPS for Tacos La Nube)
After=network-online.target taqueria.service

[Service]
User=caddy
Environment=XDG_DATA_HOME=/var/lib/caddy
ExecStartPre=+/opt/taqueria/load-domain.sh
EnvironmentFile=-/run/caddy/env
ExecStart=/usr/local/bin/caddy run --config /etc/caddy/Caddyfile --adapter caddyfile
ExecReload=/usr/local/bin/caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile
AmbientCapabilities=CAP_NET_BIND_SERVICE
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT
fi

systemctl daemon-reload
systemctl enable --now taqueria
if [ -n "$SITE_DOMAIN" ]; then systemctl enable --now caddy; fi
