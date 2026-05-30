import React, { useEffect, useState, useRef } from "react";

interface LogMessage {
  device_id: string;
  timestamp: string;
  log_level: string;
  message_text: string;
  battery_level?: number;
  memory_used?: number;
  network_status?: string;
}

const LEVEL_COLORS: Record<string, string> = {
  error: "text-red-400",
  warning: "text-yellow-400",
  info: "text-green-400",
};

const IncidentTerminal: React.FC = () => {
  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [autoScroll, setAutoScroll] = useState(true);
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wsUrl =
      typeof window !== "undefined"
        ? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`
        : "ws://localhost:8000/ws";

    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("WebSocket connected");
      // Send ping to keep connection alive
      const pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send("ping");
        }
      }, 30000);
      return () => clearInterval(pingInterval);
    };

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as LogMessage;
        setLogs((prev) => [...prev, data].slice(-500));
      } catch (err) {
        console.error("Failed to parse log:", err);
      }
    };

    ws.onerror = (e) => {
      console.error("WebSocket error:", e);
    };

    ws.onclose = () => {
      console.log("WebSocket closed, reconnecting...");
      setTimeout(() => window.location.reload(), 3000);
    };

    return () => ws.close();
  }, []);

  useEffect(() => {
    if (autoScroll && terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = logs.filter((log) => {
    if (filter === "all") return true;
    return log.log_level.toLowerCase() === filter;
  });

  const errorCount = logs.filter(
    (l) => l.log_level.toLowerCase() === "error"
  ).length;
  const warningCount = logs.filter(
    (l) => l.log_level.toLowerCase() === "warning"
  ).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header with filter controls */}
      <div className="bg-gray-900 rounded-lg p-3 mb-2">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-semibold text-gray-300">
            Live Log Stream
          </h2>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-red-400">
              {errorCount} errors
            </span>
            <span className="text-yellow-400">
              {warningCount} warnings
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-gray-800 text-gray-300 text-xs px-2 py-1 rounded border border-gray-700"
          >
            <option value="all">All Logs</option>
            <option value="error">Errors Only</option>
            <option value="warning">Warnings Only</option>
            <option value="info">Info Only</option>
          </select>
          <label className="flex items-center gap-1 text-xs text-gray-400">
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
              className="w-3 h-3"
            />
            Auto-scroll
          </label>
          <button
            onClick={() => setLogs([])}
            className="ml-auto text-xs text-gray-500 hover:text-gray-300"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Terminal */}
      <div
        ref={terminalRef}
        className="flex-1 bg-gray-950 rounded-lg p-3 overflow-y-auto font-mono text-xs"
        style={{ minHeight: "200px" }}
      >
        {filteredLogs.length === 0 ? (
          <div className="text-gray-500">Waiting for telemetry data...</div>
        ) : (
          filteredLogs.map((log, i) => (
            <div
              key={i}
              className={`py-0.5 ${LEVEL_COLORS[log.log_level.toLowerCase()] || "text-gray-300"}`}
            >
              <span className="text-gray-500">
                [{new Date(log.timestamp).toLocaleTimeString()}]
              </span>{" "}
              <span className="text-blue-400 font-medium">{log.device_id}</span>{" "}
              <span
                className={`uppercase text-[10px] font-bold px-1 rounded ${
                  log.log_level.toLowerCase() === "error"
                    ? "bg-red-900 text-red-300"
                    : log.log_level.toLowerCase() === "warning"
                    ? "bg-yellow-900 text-yellow-300"
                    : "bg-green-900 text-green-300"
                }`}
              >
                {log.log_level}
              </span>
              : {log.message_text || "Normal operation"}
              {log.battery_level !== undefined && (
                <span className="text-gray-500 ml-2">
                  bat:{log.battery_level.toFixed(0)}%
                </span>
              )}
              {log.memory_used !== undefined && (
                <span className="text-gray-500 ml-2">
                  mem:{log.memory_used.toFixed(0)}MB
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default IncidentTerminal;