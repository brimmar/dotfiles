#!/usr/bin/env bash
# Carries what a Pop!_OS Refresh Install deletes: everything outside /home.
#
#   ./migrate.sh save [dir]   before the install. With a dir on another disk, also backs up /home there.
#   ./migrate.sh restore      after `braseh apply` (install.sh runs it)
set -euo pipefail

store=$HOME/pop-migration
volumes=/var/lib/docker/volumes

say() { printf '\n==> %s\n' "$*"; }

# pack <name> <path relative to />...  Skips paths that do not exist, then reads the archive back.
pack() {
  local name=$1 path found=()
  shift
  for path in "$@"; do
    if sudo test -e "/$path"; then found+=("$path"); fi
  done
  if [ ${#found[@]} -eq 0 ]; then
    say "$name: nothing to save"
    return
  fi
  say "$name: ${found[*]}"
  sudo tar --zstd --acls --xattrs --numeric-owner -cf "$store/$name.tar.zst.partial" -C / "${found[@]}"
  sudo tar --zstd -tf "$store/$name.tar.zst.partial" >/dev/null
  sudo mv "$store/$name.tar.zst.partial" "$store/$name.tar.zst"
}

unpack() { sudo tar --zstd --acls --xattrs --numeric-owner -xpf "$store/$1.tar.zst" -C "${2:-/}"; }

stop_docker() { sudo systemctl stop docker.socket docker.service; }
start_docker() { sudo systemctl start docker.service; }

save() {
  mkdir -p "$store"
  chmod 700 "$store"

  # Databases are only consistent on disk while their containers are stopped.
  say "Stopping Docker while its volumes are copied"
  stop_docker
  trap start_docker EXIT
  local need free
  need=$(sudo du -s --block-size=1 "$volumes" | cut -f1)
  free=$(df --output=avail --block-size=1 "$store" | tail -1)
  if [ "$need" -gt "$free" ]; then
    echo "Docker volumes need up to $((need / 1000000000)) GB and $store has $((free / 1000000000)) GB free." >&2
    exit 1
  fi
  pack docker-volumes "${volumes#/}"
  trap - EXIT
  start_docker

  pack tailscale var/lib/tailscale
  pack etc etc/hosts etc/NetworkManager/system-connections usr/local/share/ca-certificates
  # Windows boots from files on this disk. Refresh keeps them, Clean Install erases them.
  pack windows-boot boot/efi/EFI/Microsoft

  apt-mark showmanual >"$store/apt-manual.txt"
  date >"$store/saved-at"

  if [ $# -gt 0 ]; then
    sudo cp -r "$store" "$1/"
    say "Backing up $HOME to $1"
    local base
    base=$(basename "$HOME")
    # tar exits 1 when a file changed while it was read, which a live home always does.
    tar --zstd --one-file-system --exclude="$base/pop-migration" --exclude="$base/.cache" \
      --exclude="$base/.local/share/Trash" \
      -cf "$1/home-$base.tar.zst.partial" -C "$(dirname "$HOME")" "$base" || [ $? -eq 1 ]
    mv "$1/home-$base.tar.zst.partial" "$1/home-$base.tar.zst"
  fi

  say "Saved"
  sudo ls -lh "$store" ${1:+"$1"}
}

restore() {
  if [ ! -f "$store/saved-at" ]; then
    echo "No finished save in $store." >&2
    exit 1
  fi
  if [ -f "$store/restored-at" ]; then
    say "Already restored on $(cat "$store/restored-at"). Delete $store/restored-at to run it again."
    return
  fi

  if [ -f "$store/etc.tar.zst" ]; then
    say "Hosts, certificates and Wi-Fi networks"
    local tmp
    tmp=$(mktemp -d)
    unpack etc "$tmp"
    # Adds only the lines the new file lacks, so the installer's own entries stay.
    { grep -vxFf /etc/hosts "$tmp/etc/hosts" || true; } | { grep -E '^[0-9a-f]' || true; } | sudo tee -a /etc/hosts
    if [ -d "$tmp/usr/local/share/ca-certificates" ]; then
      sudo cp -r "$tmp/usr/local/share/ca-certificates/." /usr/local/share/ca-certificates/
      sudo update-ca-certificates
    fi
    if sudo test -d "$tmp/etc/NetworkManager/system-connections"; then
      sudo cp -rp --update=none "$tmp/etc/NetworkManager/system-connections/." /etc/NetworkManager/system-connections/
      sudo systemctl reload NetworkManager
    fi
    sudo rm -rf "$tmp"
  fi

  if [ -f "$store/tailscale.tar.zst" ]; then
    say "Tailscale identity"
    sudo systemctl stop tailscaled
    unpack tailscale
    sudo systemctl start tailscaled
  fi

  if [ -f "$store/docker-volumes.tar.zst" ]; then
    say "Docker volumes"
    stop_docker
    # metadata.db lists the volumes, so the folder only works whole. Keep the new one aside.
    if sudo test -d "$volumes"; then sudo mv "$volumes" "$volumes.before-restore-$(date +%s)"; fi
    unpack docker-volumes
    start_docker
    sudo docker volume ls
  fi

  if [ -f "$store/windows-boot.tar.zst" ] && ! sudo test -d /boot/efi/EFI/Microsoft; then
    say "Windows boot files"
    # FAT has no owners or ACLs, so this one skips them.
    sudo tar --zstd --no-same-owner -xf "$store/windows-boot.tar.zst" -C /
  fi

  date >"$store/restored-at"
  say "Restored. Once everything works, delete $store."
}

case ${1:-} in
  save) shift; save "$@" ;;
  restore) restore ;;
  *) sed -n '2,6s/^# \{0,1\}//p' "$0"; exit 1 ;;
esac
