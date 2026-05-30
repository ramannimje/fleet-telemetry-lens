import React from "react";
import OverviewMetrics from "./components/OverviewMetrics";
import IncidentTerminal from "./components/IncidentTerminal";
import ResolutionHub from "./components/ResolutionHub";
import AIChat from "./components/AIChat";

const App: React.FC = () => {
  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-lg">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📡</span>
            </div>
            <div>
              <h1 className="text-xl font-bold">TelemetryPulse-AI</h1>
              <p className="text-blue-200 text-xs">Enterprise Fleet Diagnostics</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              <span className="text-sm">Live</span>
            </div>
            <div className="text-sm text-blue-200">
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Grid Layout */}
      <main className="flex-1 grid grid-cols-12 gap-2 p-2 overflow-hidden">
        {/* Left Column - Overview Metrics */}
        <section className="col-span-3 overflow-y-auto">
          <OverviewMetrics />
        </section>

        {/* Middle Column - Incident Terminal */}
        <section className="col-span-5 overflow-hidden">
          <div className="h-full flex flex-col">
            <IncidentTerminal />
          </div>
        </section>

        {/* Right Column - Resolution & Chat */}
        <section className="col-span-4 flex flex-col gap-2 overflow-hidden">
          <div className="flex-1 overflow-hidden">
            <ResolutionHub />
          </div>
          <div className="h-80 overflow-hidden">
            <AIChat />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-gray-400 text-xs px-6 py-2 flex items-center justify-between">
        <span>TelemetryPulse-AI v1.0 | EMM/MDM Diagnostics Engine</span>
        <span>Powered by LlamaIndex + FastAPI + React</span>
      </footer>
    </div>
  );
};

export default App;