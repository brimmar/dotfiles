import { pkg, type ResourceHandle, script } from 'braseh';

export interface LanguagesRoleProps {
  curl?: ResourceHandle;
  buildEssential?: ResourceHandle;
  unzip?: ResourceHandle;
}

export function languagesRole(props: LanguagesRoleProps = {}) {
  const rustDepends = [
    ...(props.curl ? [props.curl] : []),
    ...(props.buildEssential ? [props.buildEssential] : []),
  ];

  // Rust toolchain
  const rustup = script("curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y", {
    unless: 'test -f ~/.cargo/bin/rustup',
    dependsOn: rustDepends,
  });

  // Go
  const golang = pkg('golang-go');

  // Python
  const python = pkg('python3-dev');
  pkg('python3-venv');

  // PHP 8.5 and composer from Ubuntu itself: 26.04 ships them.
  const phpPackages = [
    'php8.5-cli',
    'php8.5-common',
    'php8.5-bcmath',
    'php8.5-curl',
    'php8.5-gd',
    'php8.5-gmp',
    'php8.5-igbinary',
    'php8.5-imagick',
    'php8.5-intl',
    'php8.5-mbstring',
    'php8.5-mysql',
    'php8.5-pgsql',
    'php8.5-readline',
    'php8.5-redis',
    'php8.5-soap',
    'php8.5-sqlite3',
    'php8.5-tidy',
    'php8.5-xml',
    'php8.5-zip',
    'composer',
  ].map((name) => pkg(name));

  return { rustup, golang, python, phpPackages };
}
