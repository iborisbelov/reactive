#!/usr/bin/env bash
# Ship the current commit to the VPS: rsync source, install, build, restart services.
# Usage: deploy/deploy.sh   (needs ~/.ssh/reactive_vps authorised for root@HOST)
set -euo pipefail
HOST=${HOST:-31.220.58.88}
SSH="ssh -i $HOME/.ssh/reactive_vps root@$HOST"
cd "$(dirname "$0")/.."
rsync -az --delete -e "ssh -i $HOME/.ssh/reactive_vps" \
  --exclude node_modules --exclude .next --exclude data --exclude '.env*' --exclude .git \
  ./ root@$HOST:/srv/reactive/
$SSH 'cd /srv/reactive && chown -R reactive:reactive /srv/reactive && sudo -u reactive env PATH=/opt/node22/bin:/usr/bin:/bin npm ci --no-audit --no-fund && sudo -u reactive env PATH=/opt/node22/bin:/usr/bin:/bin npm run build && systemctl restart reactive-web reactive-worker && systemctl --no-pager --lines=0 status reactive-web reactive-worker'
