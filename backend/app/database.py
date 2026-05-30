import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy import Column, String, Float, DateTime, func

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/telemetry")

engine = create_async_engine(DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

class DeviceMetric(Base):
    __tablename__ = "device_metrics"
    device_id = Column(String, primary_key=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), primary_key=True)
    battery_level = Column(Float)
    memory_used = Column(Float)
    network_status = Column(String)
    log_level = Column(String)
    message_text = Column(String)

async def async_session() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session
