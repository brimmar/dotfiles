# braseh configuration

Declarative TypeScript system configuration for Pop!_OS / Ubuntu using [braseh](https://github.com/brimmar/braseh).

## Project Structure

```text
install.sh                # Run once on a new system: updates, installs braseh, applies, restores
migrate.sh                # Saves and restores what a Refresh Install deletes
braseh/
├── braseh.ts             # Entry point orchestrating all roles (../braseh.ts re-exports it)
└── roles/
    ├── packages.ts       # apt packages: build tools, libraries, command line tools
    ├── system.ts         # Kernel, Wi-Fi, lid, sound and log settings, unused services, adb
    ├── docker.ts         # Docker CE, log rotation, Mailpit
    ├── vp.ts             # Vite+ and Node.js LTS
    ├── uv.ts             # uv, Python, posting, yt-dlp
    ├── languages.ts      # Rust, Go, Python, PHP 8.5, Composer
    ├── cli-tools.ts      # Alacritty, Neovim, bat, eza, delta, gh, Zellij, Tailscale, gcloud
    ├── desktop.ts        # VLC, Syncthing, Grok Bot, Postman, Flatpak apps
    ├── brave.ts          # Brave and its encrypted profile
    ├── cosmic.ts         # COSMIC: theme, panel, tiling, shortcuts, keyboard, workspaces, screens
    ├── ai-tools.ts       # Claude Code, Antigravity, Codex, Opencode, Grok, Cloudflare and Resend CLIs
    ├── dotfiles.ts       # Symlinks into this repo, and first copies of the agent configs
    ├── fonts.ts          # Hack Nerd Font
    └── vault.ts          # Fills in missing SSH keys, ~/.localrc and agent logins from the vault
```

## Moving to Pop!_OS 26.04

Use **Refresh Install**. It keeps `/home`, your user, your password and the Windows boot files.
**Clean Install** erases the whole disk, and Windows stops booting because it boots from files on this disk.

### Before

1. Push or copy any repository with work that exists only on this laptop.
2. Save what the installer deletes (Docker volumes, Tailscale, hosts, certificates):
   ```bash
   cd ~/dotfiles && ./migrate.sh save
   ```
   To also back up `/home` to the Windows disk, open that disk in the file manager first, then pass its folder:
   `./migrate.sh save "/media/$USER/<disk name>"`
3. Write the **NVIDIA** ISO from <https://system76.com/pop/download/> to a USB stick, and turn Secure Boot off in the BIOS.

### Install

Boot the USB stick, pick the language and the Portuguese (Brazil) keyboard, then **Refresh Install**.

### After

Log in, finish the COSMIC welcome screens, connect to the internet, open a terminal and run:

```bash
~/dotfiles/install.sh
```

It asks for the password, takes a while, and can be run again if a download fails. Reboot when it finishes.
Then start each project's containers with `docker compose up -d`. Their images build again, their data is already there.

### On an empty machine

Copy `~/.braseh_key` from the old machine first. It unlocks the vault and the Brave profile.

```bash
sudo apt install -y git && git clone https://github.com/brimmar/dotfiles.git ~/dotfiles && ~/dotfiles/install.sh
```

## Usage

Run these from the repository root, where `braseh.ts`, `.braseh/vault` and the state file live.

### Validate configuration
```bash
braseh check
```

### Dry run
Preview all changes without executing side effects:
```bash
braseh apply --dry-run
```

### Apply configuration
```bash
braseh apply
```
