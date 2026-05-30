# Runbook: OutOfMemoryException

## Symptoms
- Device reports `OutOfMemoryException` in logs
- Process crashes or becomes unresponsive
- Telemetry data stops flowing from affected device
- Dashboard shows device offline or degraded

## Root Causes
1. **JVM Heap Exhaustion**
   - Default heap size too small for workload
   - Memory leak in long-running background processes
   - Unbounded cache growth

2. **Native Memory Pressure**
   - Direct ByteBuffer allocation
   - JNI memory leaks
   - mmap'd file regions

3. **Container/VM Resource Limits**
   - Docker/K8s memory limits misconfigured
   - cgroup memory constraints
   - Oversubscribed host memory

## Diagnostic Procedure

### Step 1: Identify Affected Devices
```sql
SELECT device_id, timestamp, memory_used, message_text
FROM device_metrics
WHERE message_text LIKE '%OutOfMemory%'
ORDER BY timestamp DESC
LIMIT 100;
```

### Step 2: Analyze Memory Trend
```sql
SELECT
  time_bucket('1 minute', timestamp) AS minute,
  avg(memory_used) AS avg_memory,
  max(memory_used) AS peak_memory
FROM device_metrics
WHERE device_id = 'TARGET_DEVICE'
  AND timestamp > NOW() - INTERVAL '10 minutes'
GROUP BY minute
ORDER BY minute DESC;
```

### Step 3: Check System Limits
```bash
# Check container limits
docker inspect TARGET_CONTAINER | jq '.[0].HostConfig.Memory'

# Check JVM settings
ps aux | grep java | grep Xmx

# Check available memory
free -m
```

## Remediation Scripts

### Emergency Memory Recovery
```bash
#!/bin/bash
# TelemetryPulse-AI Memory Recovery Script

DEVICE_ID=$1
echo "Initiating memory recovery for device: $DEVICE_ID"

# Step 1: Force garbage collection
adb shell am broadcast -a com.telemetry.ACTION_FORCE_GC

# Step 2: Clear app cache
adb shell pm clear com.fleet.telemetry

# Step 3: Restart telemetry service
adb shell am force-stop com.fleet.telemetry
adb shell am start -n com.fleet.telemetry/.MainService

# Step 4: Verify recovery
sleep 30
adb shell dumpsys meminfo | grep -E "TOTAL|free"
```

### Kubernetes Pod Restart
```yaml
# kubectl patch for memory limit increase
apiVersion: v1
kind: Pod
metadata:
  name: telemetry-pod
spec:
  containers:
  - name: telemetry
    resources:
      limits:
        memory: 4Gi  # Increased from 2Gi
      requests:
        memory: 2Gi
```

### Configuration Payload for MDM
```json
{
  "action": "update_config",
  "device_id": "TARGET_DEVICE",
  "config": {
    "telemetry": {
      "memory_limit_mb": 4096,
      "max_buffer_size_kb": 512,
      "flush_interval_ms": 5000,
      "enable_compression": true
    }
  }
}
```

## Prevention Measures

1. **Memory Monitoring Alerts**
   - Alert when memory_used > 80% sustained for 5 minutes
   - Alert when memory growth rate > 10% per minute
   - Alert when OutOfMemory exceptions exceed 5/hour

2. **Configuration Standards**
   - Minimum 2GB heap for production workloads
   - Enable G1GC for predictable latency
   - Set `-XX:+HeapDumpOnOutOfMemoryError`

3. **Capacity Planning**
   - Monitor 95th percentile memory usage
   - Scale horizontally when utilization > 70%
   - Implement circuit breakers for memory-intensive operations

## Related Errors
- `OutOfMemoryError: GC overhead limit exceeded`
- `OutOfMemoryError: unable to create new native thread`
- `OutOfMemoryError: Direct buffer memory`