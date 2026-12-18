#!/usr/bin/env bash
# Nightly backup of the database and projects (installed as /etc/cron.daily/reactive-backup). Keeps 14 days.
set -euo pipefail
mkdir -p /var/backups/reactive
sqlite3 /srv/reactive/data/reactive.sqlite ".backup /var/backups/reactive/db-$(date +%F).sqlite"
tar -czf /var/backups/reactive/jobs-$(date +%F).tgz -C /srv/reactive/data jobs
find /var/backups/reactive -type f -mtime +14 -delete
