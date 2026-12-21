#!/bin/bash
# Instala o Escritório de Agentes VEX num servidor Ubuntu 24.04 (VPS), como root.
# Pode rodar de novo sem estragar nada (cada passo confere se já foi feito).
# Chaves dos agentes: se existir /root/vex-segredos/segredos.env, ele é movido para
# /home/vex/.vex-agentes/segredos.env (fora do git). Este arquivo NÃO contém chave nenhuma.
export DEBIAN_FRONTEND=noninteractive
passo() { echo "=== $(date '+%H:%M:%S') $1"; }

passo 'fuso horário e memória de reserva (swap 2 GB)'
timedatectl set-timezone America/Sao_Paulo || true
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile \
    && echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

passo 'atualizações do sistema'
apt-get update -y && apt-get upgrade -y
apt-get install -y git curl ca-certificates unattended-upgrades

passo 'Node.js 22'
if ! command -v node >/dev/null || ! node -v | grep -q '^v22'; then
  curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource.sh && bash /tmp/nodesource.sh
  apt-get install -y nodejs
fi

passo 'Claude Code'
command -v claude >/dev/null || npm install -g @anthropic-ai/claude-code

passo 'Tailscale (túnel privado; o dono liga depois com: tailscale up)'
if ! command -v tailscale >/dev/null; then
  curl -fsSL https://tailscale.com/install.sh -o /tmp/tailscale.sh && sh /tmp/tailscale.sh \
    || echo 'Tailscale não instalou (não trava a instalação)'
fi

passo 'usuário vex e o Escritório'
id vex >/dev/null 2>&1 || useradd -m -s /bin/bash vex
if [ ! -d /home/vex/escritorio/.git ]; then
  sudo -u vex git clone https://github.com/sistemavex/Escritorio-de-agentes.git /home/vex/escritorio
else
  sudo -u vex git -C /home/vex/escritorio pull --ff-only || true
fi

passo 'chaves dos agentes'
mkdir -p /home/vex/.vex-agentes
if [ -f /root/vex-segredos/segredos.env ]; then
  mv /root/vex-segredos/segredos.env /home/vex/.vex-agentes/segredos.env
  rmdir /root/vex-segredos 2>/dev/null || true
fi
touch /home/vex/.vex-agentes/segredos.env
chown -R vex:vex /home/vex/.vex-agentes
chmod 700 /home/vex/.vex-agentes && chmod 600 /home/vex/.vex-agentes/segredos.env

passo 'serviço que liga o Escritório sozinho (e religa se cair)'
cat > /etc/systemd/system/escritorio.service <<'FIM'
[Unit]
Description=Escritorio de Agentes VEX
After=network-online.target
Wants=network-online.target

[Service]
User=vex
WorkingDirectory=/home/vex/escritorio
Environment=HOME=/home/vex
Environment=PATH=/usr/local/bin:/usr/bin:/bin
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
FIM
systemctl daemon-reload
systemctl enable escritorio
systemctl restart escritorio

passo 'limpeza'
rm -f /post_install
passo 'PRONTO'
node -v
claude --version || true
systemctl is-active escritorio
