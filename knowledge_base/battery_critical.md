# Runbook: BatteryCritical Alert

## Symptoms
- Device battery level dropping rapidly
- Battery temperature exceeding safe threshold (>45°C)
- Device entering power save mode unexpectedly
- Telemetry data gaps during low battery events

## Root Causes

### 1. Hardware Issues
- Battery degradation (capacity loss)
- Temperature sensor malfunction
- Power management IC failure
- Faulty charging circuit

### 2. Software Issues
- App using excessive power in background
- Wakelock not released properly
- Frequent location/GPS updates
- Screen brightness too high

### 3. Configuration Issues
- Sync interval too frequent
- WiFi kept always on
- Bluetooth scanning enabled
- Push notification overhead

### 4. Environmental Factors
- Device in direct sunlight
- Operating in extreme temperatures
- Heavy usage during charging
- Charger insufficient wattage

## Diagnostic Procedure

### Step 1: Track Battery Drain Rate
```sql
SELECT
  device_id,
  time_bucket('1 minute', timestamp) AS minute,
  avg(battery_level) AS battery_pct,
  avg(CASE WHEN message_text LIKE '%temperature%' THEN 1 ELSE 0 END) AS temp_alerts
FROM device_metrics
WHERE device_id = 'TARGET_DEVICE'
  AND timestamp > NOW() - INTERVAL '30 minutes'
GROUP BY device_id, minute
ORDER BY minute DESC;
```

### Step 2: Identify Power Consumers
```bash
# Check battery usage by app
adb shell dumpsys batterystats | grep -E "Uid|POWER|category"

# Check wake locks
adb shell dumpsys power | grep -E "Wake Lock|Partial"

# Check running services
adb shell dumpsys usagestats | tail -20
```

## Remediation Scripts

### Battery Saver Mode Activation
```json
{
  "action": "enable_battery_saver",
  "device_id": "TARGET_DEVICE",
  "config": {
    "sync_interval_minutes": 60,
    "wifi_scan_interval_seconds": 0,
    "location_accuracy": "low",
    "screen_timeout_seconds": 30,
    "animations_disabled": true,
    "background_data_disabled": true
  }
}
```

### Power Optimization Profile
```bash
#!/bin/bash
# Apply power optimization

adb shell settings put global WiFi_sleep_policy 2  # Never
adb shell settings put screen_brightness 128      # 50%
adb shell settings put screen_timeout 30000       # 30s
adb shell settings put location_mode 0           # Off
adb shell cmd power set-mode auto
```

### Telemetry Data Saver Mode
```json
{
  "action": "update_telemetry_config",
  "device_id": "TARGET_DEVICE",
  "config": {
    "batch_size": 100,
    "batch_interval_seconds": 300,
    "compress_data": true,
    "wifi_only_upload": true,
    "low_battery_threshold": 15,
    "critical_battery_threshold": 5,
    "suspend_on_critical": true
  }
}
```

## Prevention Measures

1. **Battery Monitoring**
   - Alert when battery < 20% sustained
   - Alert when battery temp > 45°C
   - Track battery health over time

2. **Device Configuration Standards**
   - Screen timeout: 30 seconds
   - Location: High accuracy only during active use
   - Sync: WiFi only by default

3. **Enrollment Checks**
   - Minimum battery 50% for initial enrollment
   - Block enrollment if battery health critical

## Related Alerts
- `BatteryLevel: critical`
- `BatteryTemperature: high`
- `PowerSaveMode: activated`
- `ChargingInterrupted`