import { aptRepository, link, pkg, type ResourceHandle, script, service } from 'braseh';
import { ubuntuCodename } from './docker';

export interface CliToolsRoleProps {
  rustup?: ResourceHandle;
  buildEssential?: ResourceHandle;
  libsslDev?: ResourceHandle;
}

export function cliToolsRole(props: CliToolsRoleProps = {}) {
  // Terminal & Editor
  const alacritty = pkg('alacritty');
  const neovim = pkg('neovim');

  // Bat & symlink batcat -> bat
  const batPkg = pkg('bat');
  const batLink = link('~/.local/bin/bat', '/usr/bin/batcat', {
    dependsOn: [batPkg],
  });

  // GitHub CLI
  const ghRepo = aptRepository('github-cli', {
    uri: 'https://cli.github.com/packages',
    distribution: 'stable',
    components: ['main'],
    key: 'https://cli.github.com/packages/githubcli-archive-keyring.gpg',
  });
  const ghPkg = pkg('gh', { dependsOn: [ghRepo] });

  const cargoDepends = [
    ...(props.rustup ? [props.rustup] : []),
    ...(props.buildEssential ? [props.buildEssential] : []),
    ...(props.libsslDev ? [props.libsslDev] : []),
  ];

  const delta = pkg('git-delta');

  // Zellij terminal multiplexer
  const zellij = script('~/.cargo/bin/cargo install --locked zellij', {
    unless: 'command -v zellij >/dev/null 2>&1 || test -f ~/.cargo/bin/zellij',
    dependsOn: cargoDepends,
  });

  // eza modern replacement for ls
  const eza = pkg('eza');

  // Tailscale
  const tailscaleRepo = aptRepository('tailscale', {
    uri: 'https://pkgs.tailscale.com/stable/ubuntu',
    distribution: ubuntuCodename(),
    components: ['main'],
    key: `https://pkgs.tailscale.com/stable/ubuntu/${ubuntuCodename()}.noarmor.gpg`,
  });
  const tailscale = pkg('tailscale', { dependsOn: [tailscaleRepo] });
  service('tailscaled', { state: 'started', enabled: true, dependsOn: [tailscale] });

  // Google Cloud CLI
  const gcloudRepo = aptRepository('google-cloud-sdk', {
    uri: 'https://packages.cloud.google.com/apt',
    distribution: 'cloud-sdk',
    components: ['main'],
    key: 'https://packages.cloud.google.com/apt/doc/apt-key.gpg',
  });
  const gcloud = pkg('google-cloud-cli', { dependsOn: [gcloudRepo] });

  return { alacritty, neovim, batPkg, batLink, ghRepo, ghPkg, eza, delta, zellij, tailscale, gcloud };
}
