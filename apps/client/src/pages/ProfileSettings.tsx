import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, User, ShieldAlert, Image, Save, Ban, MessageSquareOff } from 'lucide-react';
import { Button } from '@chatsphere/ui';
import { RootState } from '../store';

interface BlockedUser {
  id: string;
  email: string;
  profile: {
    displayName: string;
    avatarUrl: string | null;
  } | null;
  blockedAt: string;
}

const ProfileSettings: React.FC = () => {
  const { user, accessToken } = useSelector((state: RootState) => state.auth);
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [about, setAbout] = useState('');
  const [presence, setPresence] = useState('online');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!accessToken) {
      navigate('/login');
      return;
    }

    const fetchProfileData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${accessToken}` } };
        const { data } = await axios.get('/api/v1/users/me/profile', config);
        if (data.data) {
          setDisplayName(data.data.displayName || '');
          setAbout(data.data.about || '');
          setPresence(data.data.onlineStatus || 'online');
          setAvatarUrl(data.data.avatarUrl);
        }

        const blocksResponse = await axios.get('/api/v1/users/block', config);
        setBlockedUsers(blocksResponse.data.data);
      } catch (err) {
        console.error('Error fetching profile data', err);
      }
    };

    fetchProfileData();
  }, [accessToken, navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      await axios.put('/api/v1/users/me/profile', { displayName, about }, config);
      await axios.patch('/api/v1/users/me/status', { status: presence }, config);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setMessage({ type: 'error', text: err.response?.data?.message || 'Update failed' });
      } else {
        setMessage({ type: 'error', text: 'Update failed' });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];

      const formData = new FormData();
      formData.append('avatar', file);

      setLoading(true);
      setMessage(null);

      try {
        const config = {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'multipart/form-data',
          },
        };
        const { data } = await axios.post('/api/v1/users/me/avatar', formData, config);
        setAvatarUrl(data.data.avatarUrl);
        setMessage({ type: 'success', text: 'Avatar uploaded successfully!' });
      } catch (err) {
        if (axios.isAxiosError(err)) {
          setMessage({
            type: 'error',
            text: err.response?.data?.message || 'Avatar upload failed',
          });
        } else {
          setMessage({ type: 'error', text: 'Avatar upload failed' });
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const handleUnblock = async (blockedId: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      await axios.delete(`/api/v1/users/block/${blockedId}`, config);
      setBlockedUsers(blockedUsers.filter((u) => u.id !== blockedId));
      setMessage({ type: 'success', text: 'User unblocked successfully!' });
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setMessage({ type: 'error', text: err.response?.data?.message || 'Unblock failed' });
      } else {
        setMessage({ type: 'error', text: 'Unblock failed' });
      }
    }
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
                User Management Settings
              </h1>
              <p className="text-xs text-slate-400">
                Customize your presence, bio, avatar, and blocks checklist
              </p>
            </div>
          </div>
        </header>

        {message && (
          <div
            className={`flex items-center space-x-2 border p-3 rounded-lg text-sm mb-6 ${
              message.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}
          >
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Avatar Panel */}
          <div className="bg-slate-900/25 border border-slate-800/60 rounded-2xl p-6 flex flex-col items-center justify-center space-y-4 backdrop-blur-xl text-center">
            <div className="relative group">
              <div className="h-28 w-28 rounded-full border-2 border-indigo-500/40 overflow-hidden bg-slate-950 flex items-center justify-center text-slate-400">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <User className="h-12 w-12 text-slate-600" />
                )}
              </div>
              <label className="absolute inset-0 bg-slate-950/80 rounded-full flex flex-col items-center justify-center text-xs text-indigo-400 font-semibold cursor-pointer opacity-0 group-hover:opacity-100 transition duration-200 border border-indigo-500/20">
                <Image className="h-5 w-5 mb-1" />
                <span>Upload</span>
                <input
                  type="file"
                  onChange={handleAvatarChange}
                  className="hidden"
                  accept="image/*"
                />
              </label>
            </div>
            <div>
              <h3 className="font-bold text-slate-200">{displayName || 'Anonymous User'}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
            </div>
          </div>

          {/* Form Settings Panel */}
          <div className="md:col-span-2 bg-slate-900/10 border border-slate-800/40 rounded-2xl p-6 space-y-6 backdrop-blur-xl">
            <h2 className="text-md font-semibold text-slate-200">Account Details</h2>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Display Name</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg py-2.5 px-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-400">Online Status</label>
                  <select
                    value={presence}
                    onChange={(e) => setPresence(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg py-2.5 px-4 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  >
                    <option value="online">Online</option>
                    <option value="away">Away</option>
                    <option value="dnd">Do Not Disturb</option>
                    <option value="offline">Offline / Invisible</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Bio / About</label>
                <textarea
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="Hey there! I am using ChatSphere."
                  className="w-full bg-slate-950 border border-slate-855 rounded-lg py-2.5 px-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition h-20"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2"
              >
                <Save className="h-4 w-4" />
                <span>Save Settings</span>
              </Button>
            </form>
          </div>
        </div>

        {/* Blocked Users Section */}
        <div className="bg-slate-900/10 border border-slate-800/40 rounded-2xl p-6 mt-8 backdrop-blur-xl space-y-4">
          <h2 className="text-md font-semibold text-slate-200 flex items-center gap-2">
            <Ban className="h-5 w-5 text-red-400" />
            Blocked Users
          </h2>
          <p className="text-xs text-slate-400">
            Blocked users cannot search you, view your presence status, or send direct text
            messages.
          </p>

          <div className="space-y-3 mt-4">
            {blockedUsers.map((u) => (
              <div
                key={u.id}
                className="bg-slate-950/40 border border-slate-900/80 rounded-xl p-4 flex items-center justify-between"
              >
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-full bg-slate-900 overflow-hidden flex items-center justify-center text-slate-400 text-sm">
                    {u.profile?.avatarUrl ? (
                      <img src={u.profile.avatarUrl} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm text-slate-200">
                      {u.profile?.displayName || 'Anonymous User'}
                    </h3>
                    <p className="text-[10px] text-slate-500">{u.email}</p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => handleUnblock(u.id)}
                  className="text-xs px-3 py-1 border border-slate-800 hover:bg-slate-800 text-slate-300"
                >
                  Unblock
                </Button>
              </div>
            ))}

            {blockedUsers.length === 0 && (
              <div className="text-center py-6 text-slate-500 text-xs flex flex-col items-center gap-1">
                <MessageSquareOff className="h-8 w-8 text-slate-700" />
                <span>No users blocked yet.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="text-center py-6 border-t border-slate-900 text-xs text-slate-500 bg-slate-950/80 backdrop-blur">
        &copy; {new Date().getFullYear()} ChatSphere Administration Systems.
      </footer>
    </div>
  );
};

export default ProfileSettings;
