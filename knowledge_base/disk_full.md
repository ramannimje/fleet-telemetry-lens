# Runbook: DiskFullError

## Symptoms
- Device reports `DiskFullError` in logs
- Cannot write new telemetry data
- App crashes on startup
- Update downloads fail
- Screenshot capture fails

## Root Causes

### 1. Storage Exhaustion
- Log files accumulated without rotation
- Cache directory growing unbounded
- Temp files not cleaned up
- Media files (screenshots, videos) using space

### 2. Database Issues
- SQLite WAL file growth
- Indexed data exceeding allocated space
- Transaction log accumulation
- Incomplete migration leftovers

### 3. System Partition Issues
- System reserved space depleted
- OS update staging area full
- App data partition at capacity
- External SD card full (if applicable)

### 4. Enterprise Management
- Device enrolled with insufficient storage
- MDM policy blocking storage allocation
- Encryption overhead reducing usable space

## Diagnostic Procedure

### Step 1: Identify Storage Pressure
```sql
SELECT
  device_id,
  timestamp,
  message_text,
  battery_level,
  network_status
FROM device_metrics
WHERE message_text LIKE '%DiskFull%'
   OR message_text LIKE '%no space%'
   OR message_text LIKE '%storage%'
ORDER BY timestamp DESC
LIMIT 50;
```

### Step 2: Calculate Storage Usage Trend
```sql
SELECT
  time_bucket('5 minutes', timestamp) AS bucket,
  avg(memory_used) AS avg_mem,
  count(CASE WHEN message_text LIKE '%error%' THEN 1 END) AS error_count
FROM device_metrics
WHERE device_id = 'TARGET_DEVICE'
  AND timestamp > NOW() - INTERVAL '30 minutes'
GROUP BY bucket
ORDER BY bucket DESC;
```

### Step 3: Check Device Storage
```bash
# Check available space
adb shell df -h

# Check large directories
adb shell du -sh /data/* | sort -h | tail -10

# Check log directory
adb shell du -sh /data/logs
adb shell ls -la /data/logs/ | head -20
```

## Remediation Scripts

### Emergency Storage Recovery
```bash
#!/bin/bash
# TelemetryPulse-AI Storage Recovery Script

DEVICE_ID=$1
echo "Initiating storage recovery for: $DEVICE_ID"

# Step 1: Clear old logs (keep last 7 days)
adb shell find /data/logs -name "*.log" -mtime +7 -delete

# Step 2: Clear telemetry cache
adb shell rm -rf /data/cache/telemetry/*
adb shell rm -rf /data/tmp/*

# Step 3: Compress remaining logs
adb shell for f in /data/logs/*.log; do gzip "$f" & done
wait

# Step 4: Clear screenshot cache
adb shell find /data/media -name "*.png" -mtime +1 -delete

# Step 5: Vacuum database
adb shell sqlite3 /data/data/com.fleet.telemetry/db telemetry.db "VACUUM;"

# Step 6: Report available space
echo "Available storage after cleanup:"
adb shell df -h /data
```

### MDM Storage Optimization Payload
```json
{
  "action": "optimize_storage",
  "device_id": "TARGET_DEVICE",
  "config": {
    "log_retention_days": 7,
    "max_log_size_mb": 100,
    "cache_max_mb": 50,
    "screenshot_retention_days": 1,
    "compress_logs": true,
    "enable_auto_cleanup": true
  }
}
```

### Log Rotation Configuration
```json
{
  "action": "update_log_config",
  "device_id": "TARGET_DEVICE",
  "config": {
    "telemetry": {
      "log_rotation": {
        "max_file_size_mb": 10,
        "max_files": 5,
        "compression": "gzip",
        "level": "info"
      },
      "buffer": {
        "flush_interval_seconds": 30,
        "max_buffer_entries": 1000
      }
    }
  }
}
```

### Emergency Cache Clear
```bash
#!/bin/bash
# Full cache and temp clear

adb shell pm clear com.fleet.telemetry
adb shell am force-stop com.fleet.telemetry
adb shell rm -rf /data/data/com.fleet.telemetry/cache/*
adb shell rm -rf /data/data/com.fleet.telemetry/code_cache/*
adb shell am start -n com.fleet.telemetry/.MainActivity
```

## Prevention Measures

1. **Storage Monitoring Alerts**
   - Alert when disk available < 100MB
   - Alert when log directory > 500MB
   - Alert when cache > 200MB

2. **Automated Cleanup Policies**
   - Daily cleanup of logs older than 7 days
   - Weekly compression of historical logs
   - Monthly review of storage trends

3. **Configuration Standards**
   - Minimum 500MB free space required
   - Log rotation enabled (10MB max, 5 files)
   - Cache auto-cleanup on app startup

4. **Enrollment Requirements**
   - Minimum 2GB storage for device enrollment
   - Block enrollment if storage < 5% free

## Related Errors
- `IOException: No space left on device`
- `SQLException: database or disk is full`
- `ENOSPC: no space left`
- `DownloadFailedException: insufficient storage`