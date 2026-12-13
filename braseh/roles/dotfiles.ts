import { dir, git, link, script } from 'braseh';

export interface DotfilesRoleProps {
  repoUrl?: string;
  dotfilesPath?: string;
}

export function dotfilesRole(props: DotfilesRoleProps = {}) {
  const repoUrl = props.repoUrl ?? 'https://github.com/brimmar/dotfiles.git';
  const basePath = props.dotfilesPath ?? '~/dotfiles';

  // Clone dotfiles repo if not already cloned. No force/sparse/depth: force ran
  // `git reset --hard` on every apply, wiping uncommitted work in this very repo.
  // On an existing clone braseh only runs `git pull`.
  const repo = git(repoUrl, { dest: basePath });

  // Clone Oh My Bash
  const ohMyBash = git('https://github.com/ohmybash/oh-my-bash.git', {
    dest: '~/.oh-my-bash',
    depth: 1,
    branch: 'master',
    force: true,
  });

  const configDir = dir('~/.config');

  const binFiles = [
    'timer',
    'braseh-vault-decrypt',
    'brave-mcp',
    'nitro-audio-cycle',
  ];

  const binLinks = binFiles.map((name) =>
    // force: a kept /home can hold an older plain copy here, and link() refuses to replace one.
    link(`~/.local/bin/${name}`, `${basePath}/dotfiles/bin/${name}`, {
      force: true,
      dependsOn: [repo],
    }),
  );

  const links = [
    link('~/.config/nvim', `${basePath}/dotfiles/nvim/.config/nvim`, {
      dependsOn: [repo, configDir],
    }),
    link('~/.gitconfig', `${basePath}/dotfiles/gitconfig/.gitconfig`, {
      dependsOn: [repo],
    }),
    link('~/.config/alacritty', `${basePath}/dotfiles/alacritty/.config/alacritty`, {
      dependsOn: [repo, configDir],
    }),
    // force: a fresh install already has a real ~/.bashrc from /etc/skel.
    link('~/.bashrc', `${basePath}/dotfiles/oh-my-bash/.bashrc`, {
      force: true,
      dependsOn: [repo, ohMyBash],
    }),
    link('~/.config/zellij', `${basePath}/dotfiles/zellij/.config/zellij`, {
      dependsOn: [repo, configDir],
    }),
    // custom/themes overrides the built-in theme, and unlike themes/ it is not a file
    // oh-my-bash tracks, so its forced checkout does not undo the link on every apply.
    link(
      '~/.oh-my-bash/custom/themes/sexy/sexy.theme.sh',
      `${basePath}/dotfiles/oh-my-bash/.oh-my-bash/themes/sexy/sexy.theme.sh`,
      {
        dependsOn: [repo, ohMyBash],
      },
    ),
    link(
      '~/.oh-my-bash/custom/aliases/ytdl.aliases.sh',
      `${basePath}/dotfiles/oh-my-bash/.oh-my-bash/custom/aliases/ytdl.aliases.sh`,
      {
        force: true,
        dependsOn: [repo, ohMyBash],
      },
    ),
    link('~/.claude/statusline.sh', `${basePath}/dotfiles/claude/statusline.sh`, {
      force: true,
      dependsOn: [repo],
    }),
    ...binLinks,
  ];

  // Coding agents rewrite their own settings, which replaces a symlink with a plain file and
  // makes the next apply fail on it. Copy these once. After that the agent owns them.
  const agentFiles = {
    '~/.gemini/config': 'gemini/config',
    '~/.gemini/settings.json': 'gemini/settings.json',
    '~/.gemini/antigravity-cli/settings.json': 'gemini/antigravity-cli/settings.json',
    '~/.gemini/antigravity-cli/trusted_hooks.json': 'gemini/antigravity-cli/trusted_hooks.json',
    '~/.gemini/antigravity-cli/skills': 'gemini/antigravity-cli/skills',
    '~/.gemini/antigravity-cli/mcp': 'gemini/antigravity-cli/mcp',
    '~/.codex/config.toml': 'codex/config.toml',
    '~/.codex/skills': 'codex/skills',
    '~/.codex/prompts': 'codex/prompts',
    '~/.grok/config.toml': 'grok/config.toml',
    '~/.grok/skills': 'grok/skills',
    '~/.grokbot/settings.json': 'grokbot/settings.json',
    '~/.claude/settings.json': 'claude/settings.json',
    '~/.config/opencode/opencode.json': 'opencode/opencode.json',
    '~/.config/opencode/commands': 'opencode/commands',
  };
  const agentConfigs = Object.entries(agentFiles).map(([target, source]) =>
    script(
      `mkdir -p "$(dirname ${target})" && cp -r ${basePath}/dotfiles/${source} ${target}`,
      { unless: `test -e ${target}`, dependsOn: [repo] },
    ),
  );

  return { repo, configDir, links, agentConfigs };
}
