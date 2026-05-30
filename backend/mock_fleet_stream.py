import os
import asyncio
import random
import httpx
from datetime import datetime, timezone

API_URL = os.getenv("API_URL", "http://127.0.0.1:8000/ingest")
NUM_DEVICES = 1000

async def generate_metric(device_id: str):
    metric = {
        "device_id": device_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "battery_level": round(random.uniform(0, 100), 2),
        "memory_used": round(random.uniform(0, 4096), 2),
        "network_status": random.choice(["online", "offline", "degraded"]),
        "log_level": random.choices(["info", "warning", "error"], weights=[70, 20, 10])[0],
        "message_text": None,
    }
    if metric["log_level"] == "error":
        metric["message_text"] = random.choice([
            "OutOfMemoryException: JVM heap exhausted",
            "NetworkTimeout: failed to reach server",
            "DiskFullError: cannot write logs",
        ])
    else:
        metric["message_text"] = "Normal operation"
    return metric

async def post_metric(client: httpx.AsyncClient, metric: dict):
    try:
        await client.post(API_URL, json=metric, timeout=5.0)
    except Exception as e:
        print(f"Failed to post for {metric['device_id']}: {e}")

async def simulate():
    async with httpx.AsyncClient() as client:
        while True:
            tasks = []
            for i in range(NUM_DEVICES):
                device_id = f"device-{i}"
                metric = await generate_metric(device_id)
                tasks.append(post_metric(client, metric))
            await asyncio.gather(*tasks)
            await asyncio.sleep(2)

if __name__ == "__main__":
    asyncio.run(simulate())
