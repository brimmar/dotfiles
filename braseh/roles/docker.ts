import { readFileSync } from 'node:fs';
import { aptRepository, file, group, pkg, script, service, user } from 'braseh';

/** Ubuntu codename of this machine (resolute on Pop!_OS 26.04), so apt repos match the release. */
export function ubuntuCodename(): string {
  const osRelease = readFileSync('/etc/os-release', 'utf8');
  const value =
    osRelease.match(/^UBUNTU_CODENAME=(.*)$/m)?.[1] ?? osRelease.match(/^VERSION_CODENAME=(.*)$/m)?.[1];
  return value?.replace(/^"|"$/g, '') ?? 'noble';
}

export interface DockerRoleProps {
  user?: string;
  distroCodename?: string;
}

export function dockerRole(props: DockerRoleProps = {}) {
  const targetUser = props.user ?? process.env.USER ?? 'brimmar';
  const codename = props.distroCodename ?? ubuntuCodename();

  const repo = aptRepository('docker', {
    uri: 'https://download.docker.com/linux/ubuntu',
    distribution: codename,
    components: ['stable'],
    key: 'https://download.docker.com/linux/ubuntu/gpg',
  });

  // Rotates container logs. Docker's default driver lets them grow without limit.
  const daemon = file('/etc/docker/daemon.json', {
    content: '{ "log-driver": "local" }\n',
    mode: 0o644,
    become: true,
  });

  const dockerPkg = pkg('docker-ce', { dependsOn: [repo, daemon] });
  const dockerGroup = group('docker');

  const dockerUser = user(targetUser, {
    groups: ['docker'],
    dependsOn: [dockerGroup],
  });

  const dockerService = service('docker', {
    state: 'started',
    enabled: true,
    dependsOn: [dockerPkg],
  });

  // Local mail catcher for the dev stacks: SMTP on 1025, inbox on http://localhost:8025
  const mailpit = script(
    'docker run -d --name mailpit --restart unless-stopped -p 1025:1025 -p 8025:8025 axllent/mailpit',
    { unless: 'docker inspect mailpit', become: true, dependsOn: [dockerService] },
  );

  return { repo, dockerPkg, dockerGroup, dockerUser, dockerService, mailpit };
}
