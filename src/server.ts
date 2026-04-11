import express, { type Request, type Response, type NextFunction } from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  listContainers,
  getContainer,
  startContainer,
  stopContainer,
  restartContainer,
  getContainerLogs,
  isDockerAvailable,
} from './docker.js';
import { getSystemInfo } from './system.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: '*' },
});

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3200;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Docker availability guard
async function requireDocker(_req: Request, res: Response, next: NextFunction): Promise<void> {
  const available = await isDockerAvailable();
  if (!available) {
    res.status(503).json({
      error: 'Docker is not available',
      message: 'Cannot connect to the Docker daemon. Is Docker running?',
    });
    return;
  }
  next();
}

// Extract route param (Express 5 params can be string | string[])
function param(req: Request, name: string): string {
  const val = req.params[name];
  return Array.isArray(val) ? val[0] : val;
}

// --- API Routes ---

app.get('/api/containers', requireDocker, async (_req: Request, res: Response) => {
  try {
    const containers = await listContainers();
    res.json(containers);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to list containers', message });
  }
});

app.get('/api/containers/:id', requireDocker, async (req: Request, res: Response) => {
  try {
    const info = await getContainer(param(req, 'id'));
    res.json(info);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(404).json({ error: 'Container not found', message });
  }
});

app.post('/api/containers/:id/start', requireDocker, async (req: Request, res: Response) => {
  try {
    const id = param(req, 'id');
    await startContainer(id);
    res.json({ success: true, message: `Container ${id} started` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to start container', message });
  }
});

app.post('/api/containers/:id/stop', requireDocker, async (req: Request, res: Response) => {
  try {
    const id = param(req, 'id');
    await stopContainer(id);
    res.json({ success: true, message: `Container ${id} stopped` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to stop container', message });
  }
});

app.post('/api/containers/:id/restart', requireDocker, async (req: Request, res: Response) => {
  try {
    const id = param(req, 'id');
    await restartContainer(id);
    res.json({ success: true, message: `Container ${id} restarted` });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to restart container', message });
  }
});

app.get('/api/containers/:id/logs', requireDocker, async (req: Request, res: Response) => {
  try {
    const lines = await getContainerLogs(param(req, 'id'), 100);
    res.json({ logs: lines });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to get container logs', message });
  }
});

app.get('/api/system', async (_req: Request, res: Response) => {
  try {
    const info = await getSystemInfo();
    res.json(info);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ error: 'Failed to get system info', message });
  }
});

// --- Socket.IO ---

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Emit container updates every 5 seconds
  const containerInterval = setInterval(async () => {
    try {
      const available = await isDockerAvailable();
      if (available) {
        const containers = await listContainers();
        socket.emit('containers:update', containers);
      } else {
        socket.emit('containers:error', {
          error: 'Docker is not available',
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      socket.emit('containers:error', { error: message });
    }
  }, 5000);

  // Emit system metrics every 10 seconds
  const systemInterval = setInterval(async () => {
    try {
      const info = await getSystemInfo();
      socket.emit('system:update', info);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      socket.emit('system:error', { error: message });
    }
  }, 10000);

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    clearInterval(containerInterval);
    clearInterval(systemInterval);
  });
});

// --- Start Server ---

httpServer.listen(PORT, () => {
  console.log(`Dockview server running on http://localhost:${PORT}`);
});

export { app, httpServer };
