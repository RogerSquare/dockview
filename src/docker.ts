import Dockerode from 'dockerode';
import { platform } from 'os';

export interface ContainerInfo {
  id: string;
  name: string;
  image: string;
  state: string;
  status: string;
  ports: Array<{
    IP: string;
    PrivatePort: number;
    PublicPort?: number;
    Type: string;
  }>;
}

const docker = new Dockerode(
  platform() === 'win32'
    ? { socketPath: '//./pipe/docker_engine' }
    : { socketPath: '/var/run/docker.sock' }
);

export async function isDockerAvailable(): Promise<boolean> {
  try {
    await docker.ping();
    return true;
  } catch {
    return false;
  }
}

export async function listContainers(): Promise<ContainerInfo[]> {
  const containers = await docker.listContainers({ all: true });

  return containers.map((c) => ({
    id: c.Id,
    name: c.Names[0]?.replace(/^\//, '') ?? 'unknown',
    image: c.Image,
    state: c.State,
    status: c.Status,
    ports: c.Ports.map((p) => ({
      IP: p.IP ?? '',
      PrivatePort: p.PrivatePort,
      PublicPort: p.PublicPort,
      Type: p.Type,
    })),
  }));
}

export async function getContainer(id: string): Promise<Dockerode.ContainerInspectInfo> {
  const container = docker.getContainer(id);
  return container.inspect();
}

export async function startContainer(id: string): Promise<void> {
  const container = docker.getContainer(id);
  await container.start();
}

export async function stopContainer(id: string): Promise<void> {
  const container = docker.getContainer(id);
  await container.stop();
}

export async function restartContainer(id: string): Promise<void> {
  const container = docker.getContainer(id);
  await container.restart();
}

export async function getContainerLogs(id: string, lines: number = 100): Promise<string[]> {
  const container = docker.getContainer(id);
  const logBuffer = await container.logs({
    stdout: true,
    stderr: true,
    tail: lines,
    follow: false,
  });

  const logString = typeof logBuffer === 'string'
    ? logBuffer
    : logBuffer.toString('utf-8');

  return logString
    .split('\n')
    .map((line) => {
      // Docker multiplexed stream: strip 8-byte header per line
      if (line.length > 8) {
        const header = line.charCodeAt(0);
        if (header === 1 || header === 2) {
          return line.slice(8);
        }
      }
      return line;
    })
    .filter((line) => line.length > 0);
}
