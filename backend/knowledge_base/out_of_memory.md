# Sample Runbook: OutOfMemoryException

## Symptoms
- Device reports `OutOfMemoryException` in logs.
- Sudden performance drop or crash.

## Causes
- Excessive Java heap usage.
- Memory leak.
- Insufficient container memory limits.

## Diagnosis
1. Check heap usage via `jstat`.
2. Look for repeated allocation patterns.
3. Verify container limits (`docker stats`).

## Remediation
```bash
# Increase container memory limit
docker update --memory 4g <container_id>
# Restart service
systemctl restart my-service
```

## Prevention
- Enable GC logging.
- Set appropriate `-Xmx`.
- Monitor heap and set alerts.
