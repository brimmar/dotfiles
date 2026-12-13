import { dir, file, link, type ResourceHandle, remoteFile, script, service, unarchive } from 'braseh';

export interface SystemRoleProps {
  unzip?: ResourceHandle;
}

export function systemRole(props: SystemRoleProps = {}) {
  // Ensure chrony allows stepping clock indefinitely after snapshot restores
  file('/etc/chrony/conf.d/snapshot-timesync.conf', {
    content: 'makestep 1 -1\n',
    mode: 0o644,
    become: true,
  });

  const tuning = {
    // Vite, tsserver and cargo watchers across several open repos run past the default.
    '/etc/sysctl.d/90-inotify.conf': 'fs.inotify.max_user_watches = 524288\n',
    // Sorts after Pop's default-wifi-powersave-on.conf, so this value wins.
    '/etc/NetworkManager/conf.d/wifi-powersave-off.conf': '[connection]\nwifi.powersave = 2\n',
    // Keep running with the lid closed.
    '/etc/systemd/logind.conf.d/10-lid-ignore.conf':
      '[Login]\nHandleLidSwitch=ignore\nHandleLidSwitchExternalPower=ignore\nHandleLidSwitchDocked=ignore\n',
    // Stops the pop when the sound card wakes up.
    '/etc/modprobe.d/audio_fix.conf': 'options snd-hda-intel power_save=0\n',
    '/etc/systemd/journald.conf.d/size.conf': '[Journal]\nSystemMaxUse=200M\n',
  };
  for (const [path, content] of Object.entries(tuning)) {
    file(path, { content, mode: 0o644, become: true });
  }

  // 26.04 lets only programs with an AppArmor profile create the sandbox Electron needs. Packaged
  // apps bring a profile. These two come from archives, so without this they exit at startup.
  file('/etc/apparmor.d/electron-archives', {
    content: `abi <abi/5.0>,
include <tunables/global>

profile postman /opt/Postman/app/postman flags=(unconfined) {
  userns,
  @{exec_path} mr,
}

profile antigravity @{HOME}/.local/opt/antigravity/antigravity flags=(unconfined) {
  userns,
  @{exec_path} mr,
}
`,
    mode: 0o644,
    become: true,
  });

  // wait-online held Docker, and with it the end of boot, for 6.5 s. There is no modem and no printer.
  for (const name of ['NetworkManager-wait-online', 'ModemManager', 'cups-browsed']) {
    service(name, { state: 'stopped', enabled: false });
  }

  // Stop and disable bluetooth service
  const bluetooth = service('bluetooth', {
    state: 'stopped',
    enabled: false,
  });

  // Android ADB Platform Tools
  const localBin = dir('~/.local/bin');
  const androidDir = dir('~/.local/opt/android-tools');
  const adbZip = remoteFile('~/.local/opt/android-tools/platform-tools.zip', {
    url: 'https://dl.google.com/android/repository/platform-tools-latest-linux.zip',
    dependsOn: [androidDir],
  });
  const unarchiveDepends = [adbZip, ...(props.unzip ? [props.unzip] : [])];
  const adbUnarchive = unarchive('platform-tools', {
    src: '~/.local/opt/android-tools/platform-tools.zip',
    dest: '~/.local/opt/android-tools',
    dependsOn: unarchiveDepends,
  });
  const adbLink = link('~/.local/bin/adb', '~/.local/opt/android-tools/platform-tools/adb', {
    dependsOn: [adbUnarchive, localBin],
  });

  return { bluetooth, localBin, androidDir, adbZip, adbUnarchive, adbLink };
}
