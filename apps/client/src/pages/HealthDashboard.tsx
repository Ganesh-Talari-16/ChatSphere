import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import axios from 'axios';
import { Activity, Server, Database, Zap, RefreshCw, Cpu, HardDrive } from 'lucide-react';
import { Button } from '@chatsphere/ui';
import { HealthStatus } from '@chatsphere/types';
import { RootState } from '../store';
import UserSearch from '../components/UserSearch';

const fetchHealth = async (): Promise<HealthStatus> => {
  const { data } = await axios.get<HealthStatus>('/api/v1/health');
  return data;
};

const HealthDashboard: React.FC = () => {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const { data, error, isLoading, isFetching, refetch } = useQuery<HealthStatus>({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 5000,
  });

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    const parts = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    parts.push(`${s}s`);
    return parts.join(' ');
  };

  const formatBytes = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-500/10 blur-[120px] animate-pulse-slow"></div>

      <div className="max-w-6xl w-full mx-auto px-6 py-12 relative z-10 flex-grow flex flex-col">
        <header className="flex justify-between items-center border-b border-slate-800 pb-6 mb-8">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap className="h-5 w-5 text-white animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
                ChatSphere Status
              </h1>
              <p className="text-xs text-slate-400">Milestone 1 System Environment Verification</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {accessToken ? (
              <div className="flex items-center space-x-4">
                <Link
                  to="/profile-settings"
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition"
                >
                  Profile Settings
                </Link>
                <Link
                  to="/sessions"
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition"
                >
                  Manage Sessions
                </Link>
              </div>
            ) : (
              <Link
                to="/login"
                className="text-xs text-slate-400 hover:text-slate-200 font-semibold transition"
              >
                Log In / Register
              </Link>
            )}
            {isFetching && <RefreshCw className="h-4 w-4 text-indigo-400 animate-spin" />}
            <Button
              variant="secondary"
              onClick={() => refetch()}
              className="flex items-center space-x-2 text-xs border border-slate-700 bg-slate-900/50 hover:bg-slate-800 hover:text-white px-3 py-1.5 rounded-lg"
            >
              <span>Refresh Now</span>
            </Button>
          </div>
        </header>

        {isLoading && (
          <div className="flex-grow flex flex-col items-center justify-center py-24 space-y-4">
            <RefreshCw className="h-12 w-12 text-indigo-500 animate-spin" />
            <p className="text-slate-400 text-sm animate-pulse">Requesting system telemetry...</p>
          </div>
        )}

        {error && (
          <div className="flex-grow flex flex-col items-center justify-center py-24 max-w-md mx-auto text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 border border-red-500/20">
              <Activity className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-red-400">Telemetry Lost</h2>
            <p className="text-slate-400 text-sm">
              Unable to connect to the backend server. Make sure the server container or development
              instance is running on port 5000.
            </p>
            <Button variant="danger" onClick={() => refetch()}>
              Retry Connection
            </Button>
          </div>
        )}

        {data && (
          <div className="space-y-8 animate-fadeIn">
            <div className="glass-card bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 backdrop-blur-xl">
              <div className="flex items-center space-x-4">
                <div
                  className={`h-12 w-12 rounded-full flex items-center justify-center ${
                    data.status === 'ok'
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}
                >
                  <Server className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold flex items-center gap-2">
                    System Telemetry Status:{' '}
                    <span className={data.status === 'ok' ? 'text-emerald-400' : 'text-red-400'}>
                      {data.status.toUpperCase()}
                    </span>
                  </h2>
                  <p className="text-sm text-slate-400">
                    Host environment metrics captured at{' '}
                    {new Date(data.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-6 text-sm">
                <div>
                  <div className="text-slate-400 text-xs">Uptime</div>
                  <div className="font-mono text-indigo-400 font-semibold">
                    {formatUptime(data.uptime)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-xs">Environment</div>
                  <div className="font-semibold text-slate-200">Containerized</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900/30 border border-slate-800/50 rounded-2xl p-6 hover:border-slate-800 transition-all duration-300">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-400 border border-indigo-500/15">
                    <Cpu className="h-6 w-6" />
                  </div>
                  <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full font-mono">
                    Real-time
                  </span>
                </div>
                <h3 className="text-slate-400 text-sm font-medium">CPU Load</h3>
                <div className="text-3xl font-extrabold mt-1 font-mono">
                  {data.system.cpuUsage}%
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full mt-4 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-indigo-500 to-violet-500 h-full rounded-full transition-all duration-1000"
                    style={{ width: `${Math.max(5, data.system.cpuUsage)}%` }}
                  ></div>
                </div>
              </div>

              <div className="bg-slate-900/30 border border-slate-800/50 rounded-2xl p-6 hover:border-slate-800 transition-all duration-300">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-violet-500/10 rounded-xl text-violet-400 border border-violet-500/15">
                    <HardDrive className="h-6 w-6" />
                  </div>
                  <span className="text-xs text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full font-mono">
                    Heap memory
                  </span>
                </div>
                <h3 className="text-slate-400 text-sm font-medium">V8 Heap Alloc</h3>
                <div className="text-3xl font-extrabold mt-1 font-mono">
                  {formatBytes(data.system.memoryUsage.heapUsed)}
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Total allocated: {formatBytes(data.system.memoryUsage.heapTotal)}
                </p>
              </div>

              <div className="bg-slate-900/30 border border-slate-800/50 rounded-2xl p-6 hover:border-slate-800 transition-all duration-300">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-3 bg-pink-500/10 rounded-xl text-pink-400 border border-pink-500/15">
                    <Activity className="h-6 w-6" />
                  </div>
                  <span className="text-xs text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-full font-mono">
                    Physical RSS
                  </span>
                </div>
                <h3 className="text-slate-400 text-sm font-medium">Resident Memory</h3>
                <div className="text-3xl font-extrabold mt-1 font-mono">
                  {formatBytes(data.system.memoryUsage.rss)}
                </div>
                <p className="text-xs text-slate-400 mt-2">Overall node process memory footprint</p>
              </div>
            </div>

            <div>
              <h3 className="text-md font-semibold mb-4 text-slate-300">Monitored Services</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-900/20 border border-slate-800/40 rounded-xl p-5 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
                      <Database className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-200">MongoDB Database</h4>
                      <p className="text-xs text-slate-400">Primary Store</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-400 font-mono">
                    {data.services.database.toUpperCase()}
                  </span>
                </div>

                <div className="bg-slate-900/20 border border-slate-800/40 rounded-xl p-5 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-red-500/10 text-red-400 rounded-lg">
                      <Zap className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-200">Redis Cache</h4>
                      <p className="text-xs text-slate-400">Pub/Sub & Session</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-400 font-mono">
                    {data.services.redis.toUpperCase()}
                  </span>
                </div>

                <div className="bg-slate-900/20 border border-slate-800/40 rounded-xl p-5 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-orange-500/10 text-orange-400 rounded-lg">
                      <Activity className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-200">RabbitMQ</h4>
                      <p className="text-xs text-slate-400">Message Broker</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-400 font-mono">
                    {data.services.rabbitmq.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {accessToken && <UserSearch accessToken={accessToken} />}

            <div className="bg-slate-900/20 border border-slate-800/40 rounded-xl p-6 text-center space-y-4">
              <h4 className="text-sm text-slate-300">Shared UI Package Build Test</h4>
              <div className="flex justify-center space-x-4">
                <Button
                  variant="primary"
                  onClick={() => alert('Shared package primary button working!')}
                >
                  Test UI Button (Primary)
                </Button>
                <Button
                  variant="danger"
                  onClick={() => alert('Shared package danger button working!')}
                >
                  Test UI Button (Danger)
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="text-center py-6 border-t border-slate-900 text-xs text-slate-500 relative z-10 bg-slate-950/80 backdrop-blur">
        &copy; {new Date().getFullYear()} ChatSphere Infrastructure Network. All nodes operational.
      </footer>
    </div>
  );
};

export default HealthDashboard;
