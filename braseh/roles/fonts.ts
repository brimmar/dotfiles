import { script } from 'braseh';

export function fontsRole() {
  // The release archive, not the repository: cloning that downloads every font, several GB.
  return script(
    'mkdir -p ~/.local/share/fonts/HackNerdFont && ' +
      'curl -fsSL https://github.com/ryanoasis/nerd-fonts/releases/latest/download/Hack.tar.xz | tar -xJ -C ~/.local/share/fonts/HackNerdFont && ' +
      'fc-cache -f',
    { unless: 'fc-list | grep -qi "HackNerdFontMono-Regular"' },
  );
}
