import { pkg, type ResourceHandle } from 'braseh';

const SYSTEM_PACKAGES = [
  'build-essential',
  'libssl-dev',
  'libgtk-3-dev',
  'libgtk-4-dev',
  'libayatana-appindicator3-dev',
  'librsvg2-dev',
  'libwebkit2gtk-4.1-dev',
  'libasound2-dev',
  'libfontconfig1-dev',
  'libfreetype6-dev',
  'libxcb-xfixes0-dev',
  'libxkbcommon-x11-dev',
  'libzstd-dev',
  'cmake',
  'ninja-build',
  'protobuf-compiler',
  // Not git-all: it depends on gitweb, which installs and starts Apache on port 80.
  'git',
  'vim',
  'btop',
  'pass',
  'kdeconnect',
  'curl',
  'wget',
  'unzip',
  'unrar',
  'tar',
  'iproute2',
  'bind9-dnsutils',
  'wakeonlan',
  'smartmontools',
  'cifs-utils',
  'smbclient',
  'ripgrep',
  'fzf',
  'jq',
  'wl-clipboard',
  'libnotify-bin',
  'ffmpeg',
  'sqlite3',
  'postgresql-client',
  'tigervnc-viewer',
  'freerdp3-x11',
  'xvfb',
  'language-pack-pt',
  'pop-wallpapers',
  'python3-secretstorage',
] as const;

export type SystemPackageName = (typeof SYSTEM_PACKAGES)[number];

export function packagesRole(): Record<SystemPackageName, ResourceHandle> {
  const result = {} as Record<SystemPackageName, ResourceHandle>;
  for (const name of SYSTEM_PACKAGES) {
    result[name] = pkg(name);
  }
  return result;
}
