import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import {
  Smartphone,
  Monitor,
  ShieldAlert,
  Trash2,
  ArrowLeft,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import { Button } from '@chatsphere/ui';
import { RootState } from '../store';
import { clearCredentials } from '../store/slices/authSlice';

interface DeviceSession {
  id: string;
  userAgent: string;
  ipAddress: string;
  lastActiveAt: string;
  createdAt: string;
}

const Sessions: React.FC = () => {
  const { accessToken } = useSelector((state: RootState) => state.auth);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (!accessToken) {
      navigate('/login');
    }
  }, [accessToken, navigate]);

  const config = {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  };

  const { data: sessions, isLoading } = useQuery<DeviceSession[]>({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data } = await axios.get('/api/v1/auth/sessions', config);
      return data.data;
    },
    enabled: !!accessToken,
  });

  const revokeMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      await axios.delete(`/api/v1/auth/sessions/${sessionId}`, config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await axios.post('/api/v1/auth/logout', {}, config);
    },
    onSuccess: () => {
      dispatch(clearCredentials());
      navigate('/login');
    },
  });

  const handleRevoke = (id: string) => {
    if (
      window.confirm(
        'Are you sure you want to terminate this session? The device will be logged out.',
      )
    ) {
      revokeMutation.mutate(id);
    }
  };

  const getDeviceIcon = (ua: string) => {
    const uaLower = ua.toLowerCase();
    if (uaLower.includes('mobi') || uaLower.includes('android') || uaLower.includes('iphone')) {
      return <Smartphone className="h-6 w-6 text-indigo-400" />;
    }
    return <Monitor className="h-6 w-6 text-violet-400" />;
  };

  const parseUA = (ua: string) => {
    if (ua.includes('Chrome')) return 'Google Chrome';
    if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Apple Safari';
    if (ua.includes('Firefox')) return 'Mozilla Firefox';
    if (ua.includes('Edge')) return 'Microsoft Edge';
    return 'Web Device';
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-500/10 blur-[120px] animate-pulse-slow"></div>

      <div className="max-w-4xl w-full mx-auto px-6 py-12 relative z-10 flex-grow flex flex-col">
        <header className="flex justify-between items-center border-b border-slate-800 pb-6 mb-8">
          <div className="flex items-center space-x-4">
            <Link
              to="/"
              className="p-2 border border-slate-800 bg-slate-900/40 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Security & Device Sessions
              </h1>
              <p className="text-xs text-slate-400">
                Active device instances logged into your ChatSphere account
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Button
              variant="secondary"
              onClick={() => logoutMutation.mutate()}
              className="flex items-center space-x-2 text-xs border border-slate-800 hover:bg-slate-800 px-3 py-1.5"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </Button>
          </div>
        </header>

        {isLoading && (
          <div className="flex-grow flex flex-col items-center justify-center py-20">
            <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin" />
            <p className="text-sm text-slate-400 mt-2">Loading active sessions...</p>
          </div>
        )}

        {sessions && (
          <div className="space-y-6">
            <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-6 backdrop-blur-xl space-y-4">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-md font-semibold">Active Sessions Monitor</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    If you notice any unfamiliar activity or devices, you can revoke them instantly
                    to lock them out of your account.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="bg-slate-900/20 border border-slate-800/40 rounded-xl p-5 flex items-center justify-between hover:border-slate-800 transition"
                >
                  <div className="flex items-center space-x-4">
                    <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl">
                      {getDeviceIcon(session.userAgent)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-200 flex items-center gap-2">
                        {parseUA(session.userAgent)}
                        {session.ipAddress === '::1' || session.ipAddress === '127.0.0.1' ? (
                          <span className="text-[10px] bg-indigo-500/15 text-indigo-400 px-1.5 py-0.5 rounded font-mono">
                            Current Device
                          </span>
                        ) : null}
                      </h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400 mt-1 font-mono">
                        <span>IP: {session.ipAddress}</span>
                        <span>•</span>
                        <span>Logged in: {new Date(session.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>
                          Last active: {new Date(session.lastActiveAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="danger"
                    onClick={() => handleRevoke(session.id)}
                    className="p-2 rounded-lg bg-red-600/10 text-red-500 border border-red-500/10 hover:bg-red-600 hover:text-white transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              {sessions.length === 0 && (
                <div className="text-center py-10 text-slate-500 text-sm">
                  No active sessions found.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="text-center py-6 border-t border-slate-900 text-xs text-slate-500 bg-slate-950/80 backdrop-blur">
        &copy; {new Date().getFullYear()} ChatSphere Security Nodes.
      </footer>
    </div>
  );
};

export default Sessions;
