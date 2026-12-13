import { aptRepository, pkg, type ResourceHandle, script, service } from 'braseh';

export function desktopRole() {
  // VLC media player
  const vlc = pkg('vlc');

  // Syncthing
  const syncthingRepo = aptRepository('syncthing', {
    uri: 'https://apt.syncthing.net/',
    distribution: 'syncthing',
    components: ['stable'],
    key: 'https://syncthing.net/release-key.txt',
  });
  const syncthing = pkg('syncthing', { dependsOn: [syncthingRepo] });
  // The user unit, not syncthing@user: both at once fight over the same port and database.
  const syncthingService = service('syncthing', {
    user: true,
    state: 'started',
    enabled: true,
    dependsOn: [syncthing],
  });

  // Not aptRepository(): the package writes this same source file with this key path, and when the
  // two name different keys every apt command fails with "Conflicting values set for Signed-By".
  const grokBot = script(
    'curl -fsSL https://downloads.cursor.com/keys/anysphere.asc | gpg --dearmor --yes -o /usr/share/keyrings/grok-bot.gpg && ' +
      "printf 'Types: deb\\nURIs: https://downloads.cursor.com/aptrepo\\nSuites: grok-bot\\nComponents: main\\nSigned-By: /usr/share/keyrings/grok-bot.gpg\\n' > /etc/apt/sources.list.d/grok-bot.sources && " +
      'apt-get update && apt-get -o DPkg::Lock::Timeout=600 install -y grok-bot',
    // Retries because braseh may be running apt for another package at the same moment.
    { unless: 'dpkg -s grok-bot', become: true, dependsOn: [syncthing], retries: 5, retryDelay: 15 },
  );

  const postman = script(
    'curl -fsSL https://dl.pstmn.io/download/latest/linux64 | tar -xz --no-same-owner -C /opt && ' +
      "printf '[Desktop Entry]\\nType=Application\\nName=Postman\\nExec=/opt/Postman/Postman %%U\\nIcon=/opt/Postman/app/resources/app/assets/icon.png\\nCategories=Development;\\nMimeType=x-scheme-handler/postman;\\n' > /usr/share/applications/Postman.desktop",
    { unless: 'test -x /opt/Postman/Postman -a -f /usr/share/applications/Postman.desktop', become: true },
  );

  // Flatpaks go in the user install, which lives in /home and survives a Refresh Install.
  const flatpaks = {
    flathub: [
      'https://dl.flathub.org/repo/flathub.flatpakrepo',
      'com.discordapp.Discord',
      'com.stremio.Stremio',
      'md.obsidian.Obsidian',
      'org.telegram.desktop',
    ],
    // System76's own remote for COSMIC applets. Minimon shows CPU, RAM and disk use in the top panel.
    cosmic: [
      'https://apt.pop-os.org/cosmic/cosmic.flatpakrepo',
      'io.github.cosmic_utils.minimon-applet',
    ],
  };
  const apps: ResourceHandle[] = [];
  for (const [remote, [repoFile, ...ids]] of Object.entries(flatpaks)) {
    apps.push(
      script(
        `flatpak remote-add --user --if-not-exists ${remote} ${repoFile} && flatpak install --user -y --noninteractive --or-update ${remote} ${ids.join(' ')}`,
        {
          unless: ids.map((id) => `flatpak info --user ${id} >/dev/null 2>&1`).join(' && '),
          // One at a time: two flatpak installs racing on the same runtime fail.
          dependsOn: apps.slice(-1),
        },
      ),
    );
  }

  return { vlc, syncthingRepo, syncthing, syncthingService, grokBot, postman, apps };
}
