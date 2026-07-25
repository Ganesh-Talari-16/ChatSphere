import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import axios from 'axios';
import { LogIn, Mail, Lock, RefreshCw, AlertCircle, Github, Chrome } from 'lucide-react';
import { Button } from '@chatsphere/ui';
import { setCredentials } from '../store/slices/authSlice';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data } = await axios.post('/api/v1/auth/login', { email, password });
      dispatch(
        setCredentials({
          user: data.data.user,
          accessToken: data.data.accessToken,
        }),
      );
      navigate('/');
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? err.response.data.message
          : 'Login failed. Please verify credentials.';
      setError(msg);

      if (msg.toLowerCase().includes('verify')) {
        setTimeout(() => {
          navigate('/verify-email', { state: { email } });
        }, 1500);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    try {
      const { data } = await axios.get(`/api/v1/auth/oauth/${provider}`);
      alert(`OAuth Redirection to: ${data.redirectUrl}`);
    } catch {
      alert('OAuth initialization failed.');
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 flex items-center justify-center p-6 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-500/10 blur-[120px] animate-pulse-slow"></div>

      <div className="max-w-md w-full glass-card bg-slate-900/40 border border-slate-800/80 rounded-2xl p-8 backdrop-blur-xl relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 rounded-xl bg-indigo-500/10 items-center justify-center text-indigo-400 border border-indigo-500/15">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold">Welcome Back</h1>
          <p className="text-sm text-slate-400">Log in to enter the ChatSphere network</p>
        </div>

        {error && (
          <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
              <input
                type="email"
                required
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-400">Password</label>
              <Link to="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-500" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 flex items-center justify-center"
          >
            {loading ? <RefreshCw className="h-5 w-5 animate-spin" /> : 'Log In'}
          </Button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-slate-800"></div>
          <span className="flex-shrink mx-4 text-slate-500 text-xs uppercase tracking-wider font-semibold">
            Or continue with
          </span>
          <div className="flex-grow border-t border-slate-800"></div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Button
            variant="secondary"
            onClick={() => handleOAuth('google')}
            className="flex items-center justify-center space-x-2 text-xs border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-300 py-2.5"
          >
            <Chrome className="h-4 w-4" />
            <span>Google</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => handleOAuth('github')}
            className="flex items-center justify-center space-x-2 text-xs border border-slate-800 bg-slate-950 hover:bg-slate-900 text-slate-300 py-2.5"
          >
            <Github className="h-4 w-4" />
            <span>GitHub</span>
          </Button>
        </div>

        <div className="text-center text-xs text-slate-400 pt-2">
          New to the platform?{' '}
          <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-semibold">
            Sign Up
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
