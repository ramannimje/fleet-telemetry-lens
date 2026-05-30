import React, { useState } from "react";

interface DiagnosticResponse {
  report: string;
  status: string;
}

interface DiagnosticResult {
  device_id: string;
  error_message: string;
  report: string;
  timestamp: Date;
}

const ResolutionHub: React.FC = () => {
  const [deviceId, setDeviceId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [response, setResponse] = useState<DiagnosticResponse | null>(null);
  const [history, setHistory] = useState<DiagnosticResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleDiagnose = async () => {
    if (!deviceId || !errorMsg) {
      alert("Please enter both device ID and error message");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        device_id: deviceId,
        error_message: errorMsg,
        log_level: "error",
        battery_level: null,
        memory_used: null,
        network_status: null,
      };

      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let text = await res.text();
      let json: DiagnosticResponse;

      try {
        json = JSON.parse(text);
      } catch {
        json = { report: text, status: "unknown" };
      }

      setResponse(json);

      // Add to history
      setHistory((prev) => [
        {
          device_id,
          error_message: errorMsg,
          report: json.report,
          timestamp: new Date(),
        },
        ...prev.slice(0, 9), // Keep last 10
      ]);
    } catch (e) {
      console.error(e);
      setResponse({
        report: "Failed to connect to diagnostic service",
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const parseReport = (report: string) => {
    // Simple markdown-like parsing
    const lines = report.split("\n");
    return lines.map((line, i) => {
      if (line.startsWith("##")) {
        return (
          <h3 key={i} className="text-lg font-bold text-blue-700 mt-4 mb-2">
            {line.replace("##", "").trim()}
          </h3>
        );
      }
      if (line.startsWith("###")) {
        return (
          <h4 key={i} className="text-md font-semibold text-gray-700 mt-3 mb-1">
            {line.replace("###", "").trim()}
          </h4>
        );
      }
      if (line.startsWith("```")) {
        return (
          <pre key={i} className="bg-gray-900 text-green-400 p-3 rounded my-2 overflow-x-auto text-sm">
            {line.replace(/```\w*/, "").trim()}
          </pre>
        );
      }
      if (line.startsWith("- ")) {
        return (
          <li key={i} className="ml-4 list-disc text-gray-600">
            {line.replace("- ", "")}
          </li>
        );
      }
      if (line.trim()) {
        return (
          <p key={i} className="text-gray-700 my-1">
            {line}
          </p>
        );
      }
      return null;
    });
  };

  return (
    <div className="flex flex-col h-full">
      {/* Input Form */}
      <div className="bg-white rounded-lg shadow p-4 mb-2">
        <h2 className="text-lg font-semibold text-gray-800 mb-3">
          Diagnostic Agent
        </h2>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Device ID
            </label>
            <input
              type="text"
              placeholder="device-123"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">
              Error Message
            </label>
            <textarea
              placeholder="Enter error message to diagnose..."
              value={errorMsg}
              onChange={(e) => setErrorMsg(e.target.value)}
              rows={2}
              className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={handleDiagnose}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-2 rounded transition-colors"
          >
            {loading ? "Analyzing..." : "Get Diagnostic Report"}
          </button>
        </div>
      </div>

      {/* Response Display */}
      {response && (
        <div className="bg-white rounded-lg shadow p-4 mb-2 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-gray-700">Analysis Report</h3>
            <div className="flex gap-2">
              <button
                onClick={() => copyToClipboard(response.report)}
                className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded"
              >
                Copy
              </button>
            </div>
          </div>
          <div className="prose prose-sm max-w-none text-gray-800">
            {parseReport(response.report)}
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="bg-white rounded-lg shadow p-3 flex-shrink-0 max-h-40 overflow-y-auto">
          <h4 className="text-xs font-semibold text-gray-500 mb-2">
            Recent Queries
          </h4>
          <div className="space-y-1">
            {history.map((item, i) => (
              <button
                key={i}
                onClick={() => {
                  setDeviceId(item.device_id);
                  setErrorMsg(item.error_message);
                  setResponse({ report: item.report, status: "success" });
                }}
                className="w-full text-left text-xs p-2 rounded hover:bg-gray-100 flex items-center justify-between"
              >
                <span className="text-gray-600 truncate">
                  {item.device_id}: {item.error_message.slice(0, 30)}...
                </span>
                <span className="text-gray-400">
                  {item.timestamp.toLocaleTimeString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ResolutionHub;