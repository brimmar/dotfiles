import { type ResourceHandle, script } from 'braseh';

export interface AiToolsRoleProps {
  vp?: ResourceHandle;
  curl?: ResourceHandle;
}

export function aiToolsRole(props: AiToolsRoleProps = {}) {
  // Claude Code
  const claude = script('curl -fsSL https://claude.ai/install.sh | bash', {
    unless: 'test -x ~/.local/bin/claude',
    dependsOn: props.curl ? [props.curl] : [],
  });

  // Antigravity CLI (agy)
  const agyCli = script('curl -fsSL https://antigravity.google/cli/install.sh | bash', {
    unless: 'command -v agy >/dev/null 2>&1 || test -f ~/.local/bin/agy',
    dependsOn: props.curl ? [props.curl] : [],
  });

  // OpenAI Codex via Vite+
  const codex = script(
    'PATH="$HOME/.local/share/vite-plus/bin:$HOME/.vite-plus/bin:$PATH" vp install -g @openai/codex',
    {
      unless:
        'command -v codex >/dev/null 2>&1 || test -f ~/.local/share/vite-plus/bin/codex || test -f ~/.vite-plus/bin/codex',
      dependsOn: props.vp ? [props.vp] : [],
    },
  );

  // Cloudflare CLI via Vite+
  const cf = script(
    'PATH="$HOME/.local/share/vite-plus/bin:$HOME/.vite-plus/bin:$PATH" vp install -g cf',
    {
      unless: 'test -e ~/.local/share/vite-plus/bin/cf || test -e ~/.vite-plus/bin/cf',
      dependsOn: [codex],
    },
  );

  // Resend CLI
  const resend = script('curl -fsSL https://resend.com/install.sh | bash', {
    unless: 'test -x ~/.resend/bin/resend',
    dependsOn: props.curl ? [props.curl] : [],
  });

  // Opencode
  const opencode = script('curl -fsSL https://opencode.ai/install | bash', {
    unless: 'command -v opencode >/dev/null 2>&1 || test -f ~/.opencode/bin/opencode',
    dependsOn: props.curl ? [props.curl] : [],
  });

  // Grok CLI
  const grok = script('curl -fsSL https://x.ai/cli/install.sh | bash', {
    unless:
      'command -v grok >/dev/null 2>&1 || test -f ~/.local/bin/grok || test -f ~/.grok/bin/grok',
    dependsOn: props.curl ? [props.curl] : [],
  });

  return { claude, agyCli, codex, cf, resend, opencode, grok };
}
