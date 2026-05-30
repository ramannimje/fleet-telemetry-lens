from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class MetricIn(BaseModel):
    """Input schema for telemetry ingestion."""

    device_id: str = Field(..., description="Unique device identifier")
    timestamp: Optional[datetime] = Field(
        default=None, description="Measurement timestamp"
    )
    battery_level: Optional[float] = Field(
        default=None, ge=0, le=100, description="Battery percentage"
    )
    memory_used: Optional[float] = Field(
        default=None, ge=0, description="Memory usage in MB"
    )
    network_status: Optional[str] = Field(
        default=None, description="online/offline/degraded"
    )
    log_level: str = Field(..., description="Log level: info, warning, error")
    message_text: Optional[str] = Field(
        default=None, description="Log message or error text"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "device_id": "device-123",
                "timestamp": "2024-01-15T10:30:00Z",
                "battery_level": 85.5,
                "memory_used": 2048.0,
                "network_status": "online",
                "log_level": "warning",
                "message_text": "Memory pressure detected",
            }
        }


class MetricResponse(BaseModel):
    """Response schema for ingestion endpoint."""

    status: str = Field(..., description="Processing status")
    device_id: str = Field(..., description="Device that was processed")
    message: str = Field(default="", description="Status message")
    report: Optional[str] = Field(
        default=None, description="Diagnostic report for errors"
    )


class DiagnosticRequest(BaseModel):
    """Request schema for diagnostic endpoint."""

    device_id: str = Field(..., description="Target device ID")
    log_level: str = Field(default="error", description="Log level")
    error_message: str = Field(..., description="Error message to diagnose")
    battery_level: Optional[float] = None
    memory_used: Optional[float] = None
    network_status: Optional[str] = None


class DiagnosticResponse(BaseModel):
    """Response schema for diagnostic endpoint."""

    report: str = Field(..., description="Root-cause analysis and remediation")
    status: str = Field(..., description="Processing status")