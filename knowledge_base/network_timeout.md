# Runbook: NetworkTimeout Error

## Symptoms
- Device reports `NetworkTimeout` in telemetry logs
- Certificate handshake failures in enterprise WiFi
- Intermittent connectivity to MDM server
- Failed sync attempts with backend services

## Root Causes

### 1. Certificate Issues
- SSL/TLS certificate expired
- Certificate chain incomplete
- Server certificate not trusted by device
- Client certificate expired (mutual TLS)

### 2. Network Configuration
- Proxy settings misconfigured
- VPN tunnel drops
- Firewall blocking required ports
- DNS resolution failures

### 3. MDM Server Issues
- Server overload causing timeouts
- Backend service unavailable
- API rate limiting triggered
- Maintenance window

### 4. Device Network Stack
- Network interface disabled
- Airplane mode enabled
- SIM/eSIM connection issues (mobile devices)
- WiFi driver bugs

## Diagnostic Procedure

### Step 1: Identify Timeout Pattern
```sql
SELECT
  device_id,
  count(*) AS timeout_count,
  avg(battery_level) AS avg_battery,
  network_status
FROM device_metrics
WHERE message_text LIKE '%NetworkTimeout%'
  AND timestamp > NOW() - INTERVAL '1 hour'
GROUP BY device_id, network_status
ORDER BY timeout_count DESC;
```

### Step 2: Check Network Status Distribution
```sql
SELECT
  network_status,
  count(*) AS device_count
FROM device_metrics
WHERE timestamp > NOW() - INTERVAL '15 minutes'
GROUP BY network_status;
```

### Step 3: Analyze Certificate Expiry
```bash
# Check certificate validity
echo | openssl s_client -connect mdm.company.com:443 -servername mdm.company.com 2>/dev/null | openssl x509 -noout -dates

# Verify device trust store
adb shell cat /etc/security/cacerts/*.pem | head -20
```

## Remediation Scripts

### WiFi Profile Reset
```bash
#!/bin/bash
# TelemetryPulse-AI Network Recovery Script

DEVICE_ID=$1
echo "Resetting network configuration for: $DEVICE_ID"

# Step 1: Clear WiFi profiles
adb shell cmd wifi list networks
adb shell svc wifi disable
adb shell rm /data/misc/wifi/*.conf
adb shell svc wifi enable

# Step 2: Reset network settings (requires user confirmation)
adb shell am broadcast -a com.telemetry.ACTION_RESET_NETWORK

# Step 3: Re-enroll device to MDM
adb shell am start -n com.fleet.mdm/.EnrollmentActivity
```

### MDM Certificate Update Payload
```json
{
  "action": "update_certificates",
  "device_id": "TARGET_DEVICE",
  "certificates": {
    "ca_cert": "BASE64_ENCODED_CA_CERT",
    "client_cert": "BASE64_ENCODED_CLIENT_CERT",
    "private_key": "BASE64_ENCODED_PRIVATE_KEY"
  },
  "server_url": "https://mdm.company.com/api/v1"
}
```

### Proxy Configuration Update
```json
{
  "action": "update_proxy",
  "device_id": "TARGET_DEVICE",
  "proxy": {
    "host": "proxy.company.com",
    "port": 8080,
    "auth_type": "ntlm",
    "bypass_list": ["*.company.com", "localhost"]
  }
}
```

### Network Diagnostics Script (run on device)
```bash
#!/bin/bash
# Network Diagnostic Report

echo "=== Network Diagnostic Report ==="
echo "Timestamp: $(date)"
echo ""
echo "--- WiFi Status ---"
adb shell dumpsys wifi | grep -E "current network|Supplicant"

echo ""
echo "--- Connectivity Test ---"
adb shell ping -c 3 8.8.8.8
adb shell ping -c 3 mdm.company.com

echo ""
echo "--- DNS Resolution ---"
adb shell getprop net.dns1
adb shell getprop net.dns2
adb shell nslookup mdm.company.com

echo ""
echo "--- Certificate Status ---"
adb shell cat /etc/security/cacerts/_ca_cert.0 2>/dev/null | openssl x509 -noout -dates || echo "Certificate not found"
```

## Prevention Measures

1. **Certificate Lifecycle Management**
   - Auto-renew certificates 30 days before expiry
   - Push updates via MDM configuration profile
   - Monitor certificate expiry via TelemetryPulse alerts

2. **Network Health Monitoring**
   - Alert when network_status = "degraded" > 5 minutes
   - Alert when timeout_count > 10/hour/device
   - Track SSL handshake failure rate

3. **Redundant Connectivity**
   - Configure backup MDM server
   - Enable offline caching mode
   - Implement exponential backoff retry

## Related Errors
- `SSLSocketException: Connection reset`
- `CertificateExpiredException`
- `CertificateChainNotFoundException`
- `ConnectException: Connection timed out`