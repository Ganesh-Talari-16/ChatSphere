import React, { useState } from 'react';
import axios from 'axios';
import { Search, User, Ban, VolumeX, Volume2, ShieldAlert } from 'lucide-react';
import { Button } from '@chatsphere/ui';

interface SearchResult {
  id: string;
  email: string;
  profile: {
    displayName: string;
    avatarUrl: string | null;
  } | null;
}

interface UserSearchProps {
  accessToken: string;
}

const UserSearch: React.FC<UserSearchProps> = ({ accessToken }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [mutedUsers, setMutedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.get(`/api/v1/users/search?q=${query}`, config);
      setResults(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBlock = async (userId: string) => {
    if (window.confirm('Are you sure you want to block this user?')) {
      try {
        const config = { headers: { Authorization: `Bearer ${accessToken}` } };
        await axios.post(`/api/v1/users/block/${userId}`, {}, config);
        setResults(results.filter((r) => r.id !== userId));
        alert('User blocked successfully!');
      } catch (err) {
        if (axios.isAxiosError(err)) {
          alert(err.response?.data?.message || 'Failed to block user');
        } else {
          alert('Failed to block user');
        }
      }
    }
  };

  const toggleMute = async (userId: string) => {
    const isMuted = mutedUsers.includes(userId);
    const config = { headers: { Authorization: `Bearer ${accessToken}` } };

    try {
      if (isMuted) {
        await axios.delete(`/api/v1/users/mute/${userId}`, config);
        setMutedUsers(mutedUsers.filter((id) => id !== userId));
      } else {
        await axios.post(`/api/v1/users/mute/${userId}`, {}, config);
        setMutedUsers([...mutedUsers, userId]);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        alert(err.response?.data?.message || 'Failed to toggle mute state');
      } else {
        alert('Failed to toggle mute state');
      }
    }
  };

  return (
    <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-6 backdrop-blur-xl space-y-6">
      <div className="flex items-start space-x-3">
        <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
          <Search className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-md font-semibold text-slate-200">Search Users</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Find people on ChatSphere to interact or manage settings
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex space-x-2">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            required
            placeholder="Search by name or email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 rounded-lg py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
          />
        </div>
        <Button type="submit" disabled={loading} className="px-4 text-xs font-semibold">
          {loading ? 'Searching...' : 'Search'}
        </Button>
      </form>

      <div className="space-y-3 mt-4 max-h-60 overflow-y-auto pr-1">
        {results.map((r) => (
          <div
            key={r.id}
            className="bg-slate-950/40 border border-slate-900/60 rounded-xl p-4 flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-full bg-slate-900 overflow-hidden flex items-center justify-center text-slate-400 text-sm">
                {r.profile?.avatarUrl ? (
                  <img src={r.profile.avatarUrl} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="font-semibold text-sm text-slate-200">
                  {r.profile?.displayName || 'Anonymous User'}
                </h3>
                <p className="text-[10px] text-slate-500">{r.email}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => toggleMute(r.id)}
                className={`p-2 rounded-lg border transition ${
                  mutedUsers.includes(r.id)
                    ? 'bg-orange-500/10 text-orange-400 border-orange-500/20 hover:bg-orange-500 hover:text-white'
                    : 'bg-slate-900/50 text-slate-400 border-slate-800 hover:bg-slate-850 hover:text-white'
                }`}
                title={mutedUsers.includes(r.id) ? 'Unmute notifications' : 'Mute notifications'}
              >
                {mutedUsers.includes(r.id) ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>

              <button
                onClick={() => handleBlock(r.id)}
                className="p-2 rounded-lg bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white transition"
                title="Block User"
              >
                <Ban className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}

        {results.length === 0 && query && !loading && (
          <div className="text-center py-6 text-slate-500 text-xs flex flex-col items-center gap-1">
            <ShieldAlert className="h-6 w-6 text-slate-700 animate-pulse" />
            <span>No matching users found.</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserSearch;
