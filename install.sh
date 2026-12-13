#!/usr/bin/env bash
# Sets up a new Pop!_OS 26.04. Safe to run again: it continues after a failed download.
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.local/bin:$PATH"

sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get -y full-upgrade

# The apply replaces ~/.bashrc with a link into this repo.
if [ -f ~/.bashrc ] && [ ! -L ~/.bashrc ]; then cp ~/.bashrc ~/.bashrc.before-braseh; fi

command -v braseh >/dev/null || curl -fsSL https://raw.githubusercontent.com/brimmar/braseh/main/scripts/install.sh | bash
braseh prepare
# A dropped download stops braseh partway. The next run continues from there.
for try in 1 2 3; do
  if braseh apply --yes; then break; fi
  if [ "$try" = 3 ]; then exit 1; fi
done

if [ -f ~/pop-migration/saved-at ]; then ./migrate.sh restore; fi

printf '\nDone. Reboot to load the new settings.\n'
