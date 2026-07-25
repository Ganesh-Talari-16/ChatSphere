import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { KeyRound, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';
import { Button } from '@chatsphere/ui';

const VerifyEmail: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const initialEmail = location.state?.email || '';
  const devCode = location.state?.devCode || '';
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(devCode);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const { data } = await axios.post('/api/v1/auth/verify-email', { email, code });
      setSuccess(data.message || 'Email verified successfully! Redirecting...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Verification failed. Please check the code.');
      } else {
        setError('Verification failed. Please check the code.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 flex items-center justify-center p-6 overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px] animate-pulse-slow"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-500/10 blur-[120px] animate-pulse-slow"></div>

      <div className="max-w-md w-full glass-card bg-slate-900/40 border border-slate-800/80 rounded-2xl p-8 backdrop-blur-xl relative z-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 rounded-xl bg-indigo-500/10 items-center justify-center text-indigo-400 border border-indigo-500/15">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold">Verify your Email</h1>
          <p className="text-sm text-slate-400">We have sent a 6-digit code to your inbox</p>
        </div>

        {devCode && (
          <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 p-4 rounded-xl text-xs space-y-1.5 shadow-lg backdrop-blur-md">
            <div className="font-semibold text-indigo-400 flex items-center justify-between">
              <span>⚡ Development Mode (Mock Email)</span>
              <span className="text-[10px] uppercase bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded font-mono">
                Auto-filled
              </span>
            </div>
            <div className="text-slate-300">
              Your OTP verification code is:{' '}
              <span className="font-mono font-bold text-white text-base tracking-wider bg-slate-950 px-2 py-0.5 rounded border border-indigo-500/30 select-all">
                {devCode}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-sm">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-sm">
            <CheckCircle className="h-5 w-5 shrink-0 animate-bounce" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Email Address</label>
            <input
              type="email"
              required
              placeholder="john@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2.5 px-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-400">Verification Code</label>
            <input
              type="text"
              required
              maxLength={6}
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg py-3 px-4 text-center text-xl font-bold tracking-widest text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 flex items-center justify-center"
          >
            {loading ? <RefreshCw className="h-5 w-5 animate-spin" /> : 'Verify Code'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default VerifyEmail;
