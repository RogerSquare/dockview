import si from 'systeminformation';

export interface SystemInfo {
  cpu: {
    usage: number;
    cores: number;
    model: string;
  };
  memory: {
    total: string;
    used: string;
    free: string;
    percent: number;
  };
  disk: {
    total: string;
    used: string;
    free: string;
    percent: number;
  };
  os: {
    platform: string;
    distro: string;
    release: string;
  };
}

function formatBytes(bytes: number): string {
  const gb = bytes / (1024 * 1024 * 1024);
  return `${gb.toFixed(2)} GB`;
}

export async function getSystemInfo(): Promise<SystemInfo> {
  const [cpuLoad, cpuInfo, mem, disk, osInfo] = await Promise.all([
    si.currentLoad(),
    si.cpu(),
    si.mem(),
    si.fsSize(),
    si.osInfo(),
  ]);

  const primaryDisk = disk[0] ?? { size: 0, used: 0, available: 0, use: 0 };

  return {
    cpu: {
      usage: Math.round(cpuLoad.currentLoad * 100) / 100,
      cores: cpuInfo.cores,
      model: `${cpuInfo.manufacturer} ${cpuInfo.brand}`,
    },
    memory: {
      total: formatBytes(mem.total),
      used: formatBytes(mem.used),
      free: formatBytes(mem.free),
      percent: Math.round((mem.used / mem.total) * 10000) / 100,
    },
    disk: {
      total: formatBytes(primaryDisk.size),
      used: formatBytes(primaryDisk.used),
      free: formatBytes(primaryDisk.available),
      percent: Math.round(primaryDisk.use * 100) / 100,
    },
    os: {
      platform: osInfo.platform,
      distro: osInfo.distro,
      release: osInfo.release,
    },
  };
}
