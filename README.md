# dockview

> Lightweight Docker homelab dashboard — real-time container monitoring without Portainer's footprint.

**Live demo:** `docker run -d --name dockview -p 3000:3000 -v /var/run/docker.sock:/var/run/docker.sock ...` (full instructions below)
**Stack:** TypeScript · Express 5 · Socket.io · `dockerode` (Docker socket client) · vanilla JS frontend (no framework)
**Status:** Active

## What's interesting technically

Talks to the Docker daemon via `/var/run/docker.sock` directly using `dockerode` — no shelling out to `docker ps`, no parsing CLI output. The socket is *the API*, and treating it that way makes the dashboard's container start/stop/inspect operations identical to what the Docker CLI itself does, just over HTTP. Real-time updates ride on Socket.io subscriptions to Docker's event stream, so you see container state changes the instant they happen, not on a polling interval.

A single-page web dashboard for managing Docker containers. See what's running, start and stop containers, monitor system resources -- all from a clean, dark-themed interface with live updates.

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=flat-square&logo=docker&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socketdotio&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

<!-- TODO: Add screenshot of the dashboard -->

---

## Features

- **Container management** -- Start, stop, and restart containers from the browser
- **Real-time updates** -- Container state and system metrics refresh automatically via WebSockets
- **System monitoring** -- CPU usage, memory, and disk displayed with progress bars
- **Container logs** -- View the last 100 lines of any container's output
- **Zero configuration** -- Connects to the local Docker daemon automatically
- **No build step** -- Frontend is plain HTML/CSS/JS served statically
- **Docker Compose ready** -- One command to deploy

---

## Quick Start

### With Docker Compose (recommended)

```bash
git clone https://github.com/RogerSquare/dockview.git
cd dockview
docker compose up -d
```

Open [http://localhost:3200](http://localhost:3200).

### Without Docker

```bash
git clone https://github.com/RogerSquare/dockview.git
cd dockview
npm install
npm run dev
```

Requires Docker to be running on the host.

---

## Architecture

```
Browser  <-->  Express + Socket.IO  <-->  Docker Engine API
                    |
                    +-->  systeminformation (CPU, RAM, disk)
```

- **Backend**: Express 5 server with REST endpoints for container actions and a Socket.IO layer for live updates
- **Frontend**: Single HTML page with inline CSS/JS, connects to Socket.IO for real-time data
- **Docker**: Uses dockerode to communicate with the Docker daemon via socket (Unix) or named pipe (Windows)
- **System metrics**: Collected via systeminformation every 10 seconds

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/containers` | List all containers |
| `GET` | `/api/containers/:id` | Inspect a container |
| `POST` | `/api/containers/:id/start` | Start a container |
| `POST` | `/api/containers/:id/stop` | Stop a container |
| `POST` | `/api/containers/:id/restart` | Restart a container |
| `GET` | `/api/containers/:id/logs` | Get last 100 log lines |
| `GET` | `/api/system` | System resource info |

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Server | Express 5, Socket.IO 4.8 |
| Language | TypeScript 5 (strict) |
| Docker SDK | dockerode |
| System metrics | systeminformation |
| Frontend | Vanilla HTML/CSS/JS |
| Deployment | Docker, Docker Compose |

---

## Development

```bash
npm install
npm run dev      # Start with hot reload
npm run build    # Compile TypeScript
npm run lint     # Type check
npm test         # Run tests
```

---

## License

MIT
