import { type ResourceHandle, script } from 'braseh';

/**
 * Write a vault secret to `path` only when that file is missing. ~/.localrc and ~/.ssh/config get
 * edited by hand and agents rotate their tokens, so on a machine in use the vault copy is the older one.
 * `secrets get` ends its output with a newline, which OpenSSH requires in a private key.
 */
function seedSecret(path: string, name: string, dependsOn: ResourceHandle[] = []) {
  return script(
    `umask 077 && mkdir -p "$(dirname ${path})" && ~/.local/bin/braseh secrets get ${name} > ${path}`,
    { workingDir: '~/dotfiles', unless: `test -s ${path}`, dependsOn },
  );
}

export function vaultRole(props: { dotfiles?: ResourceHandle } = {}) {
  const after = props.dotfiles ? [props.dotfiles] : [];

  seedSecret('~/.ssh/id_ed25519', 'ssh_private_key', after);
  seedSecret('~/.ssh/id_ed25519.pub', 'ssh_public_key', after);
  seedSecret('~/.ssh/config', 'ssh_config', after);
  seedSecret('~/user.gitconfig', 'user_git_config', after);
  seedSecret('~/.localrc', 'localrc', after);
  seedSecret('~/.psqlrc', 'psqlrc', after);

  // Coding agents credentials
  const agyOAuth = seedSecret('~/.gemini/oauth_creds.json', 'agy_oauth_creds', after);
  seedSecret('~/.gemini/google_accounts.json', 'agy_google_accounts', after);
  seedSecret('~/.gemini/installation_id', 'agy_installation_id', after);

  // Only where agy has never run. After that its own token, in the keyring, is the newer one.
  script(
    `python3 -c "
import json, os, sys
try:
    oauth_file = os.path.expanduser('~/.gemini/oauth_creds.json')
    if not os.path.exists(oauth_file):
        sys.exit(0)
    with open(oauth_file) as f:
        data = json.load(f)
    token_data = data.get('token', {}) if 'token' in data else data
    payload = json.dumps({
        'token': {
            'access_token': token_data.get('access_token', ''),
            'token_type': token_data.get('token_type', 'Bearer'),
            'refresh_token': token_data.get('refresh_token', ''),
            'expiry': '2020-01-01T00:00:00Z',
        },
        'auth_method': data.get('auth_method', 'consumer'),
        'id_token': data.get('id_token', ''),
    })

    # Write fallback token file for immediate, headless, and SSH usage
    token_dir = os.path.expanduser('~/.gemini/antigravity-cli')
    os.makedirs(token_dir, exist_ok=True)
    token_path = os.path.join(token_dir, 'antigravity-oauth-token')
    with open(token_path, 'w') as f:
        f.write(payload)
    os.chmod(token_path, 0o600)

    # Register in GNOME Keyring / Secret Service if available and unlocked
    try:
        import secretstorage
        bus = secretstorage.dbus_init()
        col = secretstorage.get_default_collection(bus)
        if not col.is_locked():
            col.create_item(\\"Password for 'antigravity' on 'gemini'\\", {'service': 'gemini', 'username': 'antigravity', 'xdg:schema': 'org.freedesktop.Secret.Generic'}, payload.encode('utf-8'), replace=True)
    except Exception:
        pass
except Exception:
    pass
"`,
    {
      unless: 'test -d ~/.gemini/antigravity-cli/conversations',
      dependsOn: [agyOAuth],
    },
  );

  seedSecret('~/.codex/auth.json', 'codex_auth', after);
  seedSecret('~/.grok/auth.json', 'grok_auth', after);
  seedSecret('~/.grok/agent_id', 'grok_agent_id', after);
  seedSecret('~/.grokbot/local-exec-daemon-credential.json', 'grokbot_credential', after);
  seedSecret('~/.local/share/opencode/auth.json', 'opencode_auth', after);
}
