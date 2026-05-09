#!/usr/bin/env bash
# Upgrade system-wide Node.js to 20 LTS via the NodeSource repo.
# Pop OS / Ubuntu / Debian. Run with sudo.
#
#   sudo bash scripts/upgrade-system-deps.sh
#
# Why: the starter kit requires Node 20+ but the system has v14. Per-shell
# nvm switching works, but cron / services / ad-hoc shells will still see v14
# until the system package is upgraded.

set -euo pipefail

if [[ $EUID -ne 0 ]]; then
  echo "Run with sudo: sudo bash $0" >&2
  exit 1
fi

echo "==> Current system node: $(node --version 2>/dev/null || echo 'not installed')"
echo

echo "==> Removing legacy node packages (if installed)"
apt-get remove -y nodejs libnode-dev libnode72 libnode108 npm 2>/dev/null || true
apt-get autoremove -y 2>/dev/null || true

echo "==> Adding NodeSource Node 20 LTS repo"
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -

echo "==> Installing Node 20 LTS + bundled npm"
apt-get install -y nodejs

echo
echo "==> Done. New versions:"
node --version
npm --version

cat <<'NOTE'

System Node is now v20+. The project's dev loop also works with
nvm-managed Node (which is already installed at ~/.nvm/versions/node/v20.16.0)
so you can keep using `nvm use 20` in shells if you prefer per-user pinning.

uv is already installed per-user at ~/.local/bin/uv (via the official curl
installer) and doesn't need a sudo upgrade — it auto-updates with `uv
self update`.

The remaining blocker (separate from this script):
  GHCR is denying the pull of ghcr.io/copilotkit/intelligence/composite:0.1.0.
  That's a registry auth issue, not a system-deps issue. Two paths:
    1. Run `npx @copilotkit/cli@latest init` from the starter kit dir
       — the CLI handles the GHCR auth flow + sets up the license token.
    2. Or: docker login ghcr.io -u <gh-username> -p <PAT_with_read:packages>
NOTE
