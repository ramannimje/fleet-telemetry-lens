# TelemetryPulse-AI

> **Enterprise Fleet Telemetry Diagnostics & Anomaly Resolution Engine**

An AI-powered observability platform for EMM/MDM environments that ingests device heartbeat payloads, performs real-time anomaly detection, and auto-generates root-cause reports with corrective scripts using agentic RAG architecture.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          TelemetryPulse-AI                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌──────────┐    ┌──────────────┐    ┌───────────────┐    ┌──────────┐  │
│  │  Fleet   │───▶│   FastAPI    │───▶│  TimescaleDB  │    │  React  │  │
│  │ Devices  │    │   Ingestion  │    │  + pgvector   │    │   SPA   │  │
│  │ (1000+)  │    │   Server     │    │               │    │         │  │
│  └──────────┘    └──────┬───────┘    └───────────────┘    └────▲────┘  │
│                        │                                     │         │
│                        ▼                                     │         │
│               ┌──────────────┐                        WebSocket        │
│               │  LlamaIndex   │◀────────────────────────────┘         │
│               │   RAG Hub    │                                       │
│               └──────┬───────┘                                       │
│                      │                                               │
│                      ▼                                               │
│               ┌──────────────┐                                        │
│               │  Agentic LLM │                                        │
│               │   Diagnostic │                                        │
│               │    Agent     │                                        │
│               └──────────────┘                                        │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Features

- **Real-time Telemetry Ingestion** - Async FastAPI endpoints processing JSON heartbeat payloads from 1000+ devices
- **Time-Series Storage** - TimescaleDB/PostgreSQL for metrics (battery, memory, network status)
- **Vector Search** - pgvector-backed RAG for enterprise OS runbooks (Android/iOS/Windows)
- **Agentic Diagnostics** - LLM-powered root-cause analysis with tool calling
- **Live Dashboard** - React + Tailwind + Recharts with WebSocket streaming
- **AI Chat Interface** - Interactive diagnostic shell for IT admins

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Ingestion** | FastAPI, Python 3.11+ |
| **Database** | PostgreSQL + TimescaleDB + pgvector |
| **RAG Engine** | LlamaIndex |
| **LLM Agent** | OpenAI GPT-4 / Claude |
| **Frontend** | React 18, TypeScript, Tailwind CSS |
| **Visualization** | Recharts |
| **Real-time** | WebSocket (native) |

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL with TimescaleDB extension
- pgvector extension enabled

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export DATABASE_URL="postgresql+asyncpg://postgres:postgres@localhost:5432/telemetry"
export PGVECTOR_URL="postgresql+asyncpg://postgres:postgres@localhost:5432/telemetry"
export OPENAI_API_KEY="sk-..."

# Run the server
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

### Simulate Fleet Traffic

```bash
cd backend
python mock_fleet_stream.py
```

This simulates 1000 devices sending heartbeat metrics every 2 seconds.

## Project Structure

```
telemetrypulse-ai/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, WebSocket endpoint, ingestion API
│   │   ├── database.py      # SQLAlchemy async config, DeviceMetric model
│   │   ├── models.py        # Pydantic schemas for validation
│   │   ├── rag_engine.py    # LlamaIndex setup, vector storage
│   │   └── agent.py         # Agentic diagnostic agent with tool calling
│   ├── knowledge_base/      # Markdown runbooks (OutOfMemory, NetworkTimeout, etc.)
│   ├── mock_fleet_stream.py # Async fleet simulator (1000 devices)
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.tsx          # Main SPA layout
│   │   ├── index.css        # Tailwind CSS
│   │   └── components/
│   │       ├── OverviewMetrics.tsx  # Recharts time-series graphs
│   │       ├── IncidentTerminal.tsx # Real-time log streaming terminal
│   │       ├── ResolutionHub.tsx    # AI diagnosis & mitigation scripts
│   │       └── AIChat.tsx           # Interactive diagnostic chat
│   ├── package.json
│   └── ...
├── UI_SCREENSHOT_BLUEPRINTS.md
└── README.md
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ingest` | Ingest device telemetry payload |
| `GET` | `/api/metrics/summary` | Get aggregate fleet metrics |
| `POST` | `/api/diagnose` | Query diagnostic agent for error |
| `WS` | `/ws` | WebSocket for real-time log streaming |

### Ingest Payload Schema

```json
{
  "device_id": "device-123",
  "timestamp": "2024-01-15T10:30:00Z",
  "battery_level": 85.5,
  "memory_used": 2048.0,
  "network_status": "online",
  "log_level": "warning",
  "message_text": "Memory pressure detected"
}
```

## Database Schema

### device_metrics (TimescaleDB hypertable)

| Column | Type | Description |
|--------|------|-------------|
| device_id | VARCHAR | Primary key - unique device identifier |
| timestamp | TIMESTAMPTZ | Primary key - time of measurement |
| battery_level | FLOAT | Battery percentage (0-100) |
| memory_used | FLOAT | Memory usage in MB |
| network_status | VARCHAR | online/offline/degraded |
| log_level | VARCHAR | info/warning/error |
| message_text | TEXT | Log message content |

## Knowledge Base

The `knowledge_base/` folder contains markdown runbooks used by the RAG engine:

- `out_of_memory.md` - JVM heap exhaustion fixes
- `network_timeout.md` - Certificate handshake & connectivity issues
- `disk_full.md` - Storage management procedures

## License

MIT License