import React, { useState } from 'react';
import { apiTriggerScenario, apiResetSimulation } from '../../services/api';
import { Play, RotateCcw, AlertTriangle, ShieldAlert, Cpu, Sparkles, CheckCircle } from 'lucide-react';

interface SimulationBarProps {
  onScenarioTriggered?: () => void;
}

export const SimulationBar: React.FC<SimulationBarProps> = ({ onScenarioTriggered }) => {
  const [triggering, setTriggering] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const scenarios = [
    {
      id: 'EXAM_AI_CHEATING',
      label: 'Exam AI Cheating',
      desc: 'Simulate student on LAB-PC-12 querying ChatGPT during active exam',
      icon: <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
    },
    {
      id: 'SSH_BRUTE_FORCE',
      label: 'SSH Brute-Force',
      desc: 'Simulate 18 failed password attempts on Domain Controller',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
    },
    {
      id: 'DATA_EXFILTRATION',
      label: 'Data Exfiltration Spike',
      desc: 'Simulate 3.84 GB midnight outbound egress from workstation',
      icon: <Cpu className="w-3.5 h-3.5 text-rose-400" />
    },
    {
      id: 'PORT_SCAN_RECON',
      label: 'Subnet Port Recon',
      desc: 'Simulate SYN sweep across 45 ports by unregistered node',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-purple-400" />
    }
  ];

  const handleTrigger = async (scenarioId: string) => {
    try {
      setTriggering(scenarioId);
      setMessage(null);
      const res = await apiTriggerScenario(scenarioId);
      setMessage({
        text: res.message || `Scenario ${scenarioId} triggered successfully`,
        type: 'success'
      });
      if (onScenarioTriggered) {
        onScenarioTriggered();
      }
    } catch (err: any) {
      setMessage({
        text: err.message || 'Failed to trigger scenario',
        type: 'error'
      });
    } finally {
      setTriggering(null);
    }
  };

  const handleReset = async () => {
    try {
      setTriggering('RESET');
      setMessage(null);
      await apiResetSimulation();
      setMessage({
        text: 'Platform telemetry database restored to clean baseline state.',
        type: 'info'
      });
      if (onScenarioTriggered) {
        onScenarioTriggered();
      }
    } catch (err: any) {
      setMessage({
        text: err.message || 'Failed to reset database',
        type: 'error'
      });
    } finally {
      setTriggering(null);
    }
  };

  return (
    <div className="bg-gradient-to-r from-gray-950 via-gray-900 to-gray-950 border-b border-gray-800 px-6 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Banner label */}
        <div className="flex items-center space-x-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
          </span>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-cyan-300">
            Laboratory Telemetry & Scenario Controller:
          </span>
          <span className="text-[10px] bg-cyan-950 text-cyan-400 border border-cyan-800 px-1.5 py-0.5 rounded font-mono">
            SIMULATION MODE
          </span>
        </div>

        {/* Action Triggers */}
        <div className="flex flex-wrap items-center gap-2">
          {scenarios.map((s) => (
            <button
              key={s.id}
              onClick={() => handleTrigger(s.id)}
              disabled={triggering !== null}
              title={s.desc}
              className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 border border-gray-700 text-xs font-mono text-gray-200 transition disabled:opacity-50"
            >
              {triggering === s.id ? (
                <span className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
              ) : (
                s.icon
              )}
              <span>{s.label}</span>
            </button>
          ))}

          <button
            onClick={handleReset}
            disabled={triggering !== null}
            title="Reset platform demo baseline data"
            className="flex items-center space-x-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-mono text-gray-400 hover:text-gray-200 transition disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Status banner */}
      {message && (
        <div className={`mt-2 py-1 px-3 rounded text-xs font-mono flex items-center justify-between ${
          message.type === 'success' ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800' :
          message.type === 'error' ? 'bg-red-950/80 text-red-300 border border-red-800' :
          'bg-cyan-950/80 text-cyan-300 border border-cyan-800'
        }`}>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-white ml-2">×</button>
        </div>
      )}
    </div>
  );
};

