import React, { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

interface MetricPoint {
  timestamp: string;
  avg_battery: number;
  avg_memory: number;
  device_count: number;
  error_count: number;
}

interface FleetHealth {
  total_devices: number;
  online: number;
  offline: number;
  degraded: number;
  error_rate: number;
}

const OverviewMetrics: React.FC = () => {
  const [data, setData] = useState<MetricPoint[]>([]);
  const [fleetHealth, setFleetHealth] = useState<FleetHealth>({
    total_devices: 0,
    online: 0,
    offline: 0,
    degraded: 0,
    error_rate: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const resp = await fetch("/api/metrics/summary?minutes=30");
        if (resp.ok) {
          const json = await resp.json();
          setData(json.data || []);
        }

        const deviceResp = await fetch("/api/metrics/devices?limit=1000");
        if (deviceResp.ok) {
          const deviceData = await deviceResp.json();
          const devices = deviceData.devices || [];
          setFleetHealth({
            total_devices: devices.length,
            online: devices.filter(
              (d: { status: string }) => d.status === "info"
            ).length,
            offline: devices.filter(
              (d: { status: string }) => d.status === "unknown"
            ).length,
            degraded: devices.filter(
              (d: { status: string }) => d.status === "warning"
            ).length,
            error_rate:
              devices.filter((d: { status: string }) => d.status === "error")
                .length / Math.max(devices.length, 1),
          });
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const healthScore = Math.max(
    0,
    Math.min(100, 100 - fleetHealth.error_rate * 10)
  );

  return (
    <div className="flex flex-col h-full">
      {/* Fleet Health Header */}
      <div className="bg-white rounded-lg shadow p-4 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            Fleet Telemetry
          </h2>
          <div className="flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full ${
                healthScore > 80
                  ? "bg-green-500"
                  : healthScore > 50
                  ? "bg-yellow-500"
                  : "bg-red-500"
              }`}
            />
            <span className="font-medium">{healthScore.toFixed(0)}%</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {fleetHealth.total_devices}
            </div>
            <div className="text-xs text-gray-500">Total Devices</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-600">
              {fleetHealth.online}
            </div>
            <div className="text-xs text-gray-500">Online</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-yellow-600">
              {fleetHealth.degraded}
            </div>
            <div className="text-xs text-gray-500">Degraded</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600">
              {(fleetHealth.error_rate * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">Error Rate</div>
          </div>
        </div>
      </div>

      {/* Battery Level Chart */}
      <div className="bg-white rounded-lg shadow p-4 mb-4 flex-1">
        <h3 className="text-sm font-medium text-gray-700 mb-2">
          Battery Level (%)
        </h3>
        <ResponsiveContainer width="100%" height={150}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="batteryGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ff7300" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ff7300" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="timestamp"
              tickFormatter={(t) =>
                new Date(t).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              }
              tick={{ fontSize: 10 }}
            />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Tooltip
              labelFormatter={(t) => new Date(t).toLocaleString()}
              contentStyle={{
                fontSize: 12,
                backgroundColor: "#fff",
                border: "1px solid #e5e7eb",
              }}
            />
            <Area
              type="monotone"
              dataKey="avg_battery"
              stroke="#ff7300"
              fill="url(#batteryGradient)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Memory Usage Chart */}
      <div className="bg-white rounded-lg shadow p-4 flex-1">
        <h3 className="text-sm font-medium text-gray-700 mb-2">
          Memory Usage (MB)
        </h3>
        <ResponsiveContainer width="100%" height={150}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="timestamp"
              tickFormatter={(t) =>
                new Date(t).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              }
              tick={{ fontSize: 10 }}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              labelFormatter={(t) => new Date(t).toLocaleString()}
              contentStyle={{
                fontSize: 12,
                backgroundColor: "#fff",
                border: "1px solid #e5e7eb",
              }}
            />
            <Line
              type="monotone"
              dataKey="avg_memory"
              stroke="#387908"
              strokeWidth={2}
              dot={false}
              name="Avg Memory"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default OverviewMetrics;