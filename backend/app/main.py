import os
from datetime import datetime, timezone
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from .models import MetricIn, MetricResponse, DiagnosticRequest, DiagnosticResponse
from .database import async_session, DeviceMetric, engine, Base
from .agent import handle_error
from .rag_engine import query_rag

app = FastAPI(title="TelemetryPulse-AI", version="1.0.0")

# WebSocket connection management
connected_clients: set[WebSocket] = set()


@app.on_event("startup")
async def startup():
    """Initialize database tables on startup."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


@app.post("/ingest", response_model=MetricResponse)
async def ingest_metric(metric: MetricIn):
    """
    Ingest device telemetry payload.
    Triggers diagnostic agent if log_level is 'error'.
    Broadcasts to all connected WebSocket clients.
    """
    async with async_session() as session:
        db_metric = DeviceMetric(
            device_id=metric.device_id,
            timestamp=metric.timestamp or datetime.now(timezone.utc),
            battery_level=metric.battery_level,
            memory_used=metric.memory_used,
            network_status=metric.network_status,
            log_level=metric.log_level,
            message_text=metric.message_text,
        )
        session.add(db_metric)
        await session.commit()

    # Broadcast to WebSocket clients
    payload = metric.dict()
    await broadcast(payload)

    # Process errors with agentic diagnostic
    if metric.log_level.lower() in ("error", "warning"):
        try:
            report = await handle_error(metric)
            return MetricResponse(
                status="error_processed",
                device_id=metric.device_id,
                message=f"Diagnostic report generated for {metric.log_level} event",
                report=report,
            )
        except Exception as e:
            return MetricResponse(
                status="partial_error",
                device_id=metric.device_id,
                message=f"Error processing: {str(e)}",
            )

    return MetricResponse(
        status="ok",
        device_id=metric.device_id,
        message="Metric ingested successfully",
    )


@app.get("/api/metrics/summary")
async def get_metrics_summary(
    device_id: str | None = None,
    minutes: int = 30,
):
    """
    Get aggregated fleet metrics over a time window.
    Useful for dashboard charts and health scores.
    """
    async with async_session() as session:
        time_filter = datetime.now(timezone.utc).replace(
            minute=0, second=0, microsecond=0
        )
        from datetime import timedelta

        time_filter = datetime.now(timezone.utc) - timedelta(minutes=minutes)

        query = select(
            func.time_bucket(
                text("interval '1 minute'"), DeviceMetric.timestamp
            ).label("bucket"),
            func.avg(DeviceMetric.battery_level).label("avg_battery"),
            func.avg(DeviceMetric.memory_used).label("avg_memory"),
            func.count(DeviceMetric.device_id).label("device_count"),
            func.count(
                func.nullif(
                    func.lower(DeviceMetric.log_level).in_(["error", "warning"]), False
                )
            ).label("error_count"),
        ).where(DeviceMetric.timestamp >= time_filter)

        if device_id:
            query = query.where(DeviceMetric.device_id == device_id)

        query = query.group_by("bucket").order_by("bucket")

        result = await session.execute(query)
        rows = result.all()

        data = [
            {
                "timestamp": row.bucket.isoformat() if row.bucket else None,
                "avg_battery": round(float(row.avg_battery or 0), 2),
                "avg_memory": round(float(row.avg_memory or 0), 2),
                "device_count": row.device_count or 0,
                "error_count": row.error_count or 0,
            }
            for row in rows
        ]

        return {"data": data, "count": len(data)}


@app.get("/api/metrics/devices")
async def get_device_list(limit: int = 100):
    """Get list of unique devices with latest status."""
    async with async_session() as session:
        query = (
            select(
                DeviceMetric.device_id,
                func.max(DeviceMetric.timestamp).label("last_seen"),
                func.avg(DeviceMetric.battery_level).label("avg_battery"),
                func.avg(DeviceMetric.memory_used).label("avg_memory"),
                func.max(DeviceMetric.log_level).label("max_log_level"),
            )
            .group_by(DeviceMetric.device_id)
            .order_by(func.max(DeviceMetric.timestamp).desc())
            .limit(limit)
        )
        result = await session.execute(query)
        rows = result.all()

        return {
            "devices": [
                {
                    "device_id": row.device_id,
                    "last_seen": row.last_seen.isoformat() if row.last_seen else None,
                    "avg_battery": round(float(row.avg_battery or 0), 2),
                    "avg_memory": round(float(row.avg_memory or 0), 2),
                    "status": row.max_log_level or "unknown",
                }
                for row in rows
            ]
        }


@app.post("/api/diagnose", response_model=DiagnosticResponse)
async def diagnose_error(request: DiagnosticRequest):
    """
    Query the diagnostic agent for a specific error.
    Returns root-cause analysis and remediation scripts.
    """
    metric = MetricIn(
        device_id=request.device_id,
        timestamp=datetime.now(timezone.utc),
        battery_level=request.battery_level,
        memory_used=request.memory_used,
        network_status=request.network_status,
        log_level=request.log_level,
        message_text=request.error_message,
    )

    try:
        report = await handle_error(metric)
        return DiagnosticResponse(report=report, status="success")
    except Exception as e:
        return DiagnosticResponse(
            report=f"Diagnostic failed: {str(e)}",
            status="error",
        )


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "TelemetryPulse-AI"}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    """
    WebSocket endpoint for real-time log streaming.
    Clients receive all incoming telemetry events.
    """
    await ws.accept()
    connected_clients.add(ws)
    try:
        while True:
            # Keep connection alive, receive any client messages
            try:
                data = await ws.receive_text()
                # Echo back for ping/pong
                if data == "ping":
                    await ws.send_text("pong")
            except WebSocketDisconnect:
                break
    except Exception:
        pass
    finally:
        connected_clients.discard(ws)


async def broadcast(message: dict):
    """
    Broadcast message to all connected WebSocket clients.
    Remove dead connections automatically.
    """
    dead_connections = []
    for client in connected_clients:
        try:
            await client.send_json(message)
        except Exception:
            dead_connections.append(client)

    for dead in dead_connections:
        connected_clients.discard(dead)


@app.on_event("shutdown")
async def shutdown():
    """Cleanup on shutdown."""
    for client in connected_clients:
        try:
            await client.close()
        except Exception:
            pass
    connected_clients.clear()