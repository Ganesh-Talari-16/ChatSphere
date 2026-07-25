import React, { useState } from 'react';
import axios from 'axios';
import { X, User, Shield, ShieldAlert, LogOut, Trash2, ShieldCheck, UserPlus } from 'lucide-react';
import { Button } from '@chatsphere/ui';
import { Chat, User as ChatUser } from '../store/slices/chatSlice';

interface GroupInfoPanelProps {
  accessToken: string;
  chat: Chat;
  currentUserId: string;
  onClose: () => void;
  onUpdate: (updatedChat: Chat) => void;
  onLeave: () => void;
}

const GroupInfoPanel: React.FC<GroupInfoPanelProps> = ({
  accessToken,
  chat,
  currentUserId,
  onClose,
  onUpdate,
  onLeave,
}) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const groupAdmins = chat.adminIds || [];
  const isAdmin = groupAdmins.includes(currentUserId);
  const isAdminsOnly = chat.settings?.adminsOnly || false;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.get(`/api/v1/users/search?q=${query}`, config);
      setSearchResults(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const addMember = async (targetUserId: string) => {
    setLoading(true);
    setError(null);
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.post(
        `/api/v1/chats/groups/${chat.id}/members`,
        { memberIds: [targetUserId] },
        config,
      );
      onUpdate(data.data);
      setQuery('');
      setSearchResults([]);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to add member');
      } else {
        setError('Failed to add member');
      }
    } finally {
      setLoading(false);
    }
  };

  const removeMember = async (memberId: string) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;

    setLoading(true);
    setError(null);
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.delete(
        `/api/v1/chats/groups/${chat.id}/members/${memberId}`,
        config,
      );
      onUpdate(data.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to remove member');
      } else {
        setError('Failed to remove member');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleAdmin = async (memberId: string) => {
    setLoading(true);
    setError(null);
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.patch(
        `/api/v1/chats/groups/${chat.id}/admins/${memberId}`,
        {},
        config,
      );
      onUpdate(data.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to toggle admin role');
      } else {
        setError('Failed to toggle admin role');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePermissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.put(
        `/api/v1/chats/groups/${chat.id}`,
        { settings: { adminsOnly: !isAdminsOnly } },
        config,
      );
      onUpdate(data.data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to toggle permissions');
      } else {
        setError('Failed to toggle permissions');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      await axios.delete(`/api/v1/chats/groups/${chat.id}/members/${currentUserId}`, config);
      onLeave();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        alert(err.response?.data?.message || 'Failed to leave group');
      } else {
        alert('Failed to leave group');
      }
    }
  };

  return (
    <aside className="w-80 flex-shrink-0 border-l border-slate-900 bg-slate-950/40 backdrop-blur-xl flex flex-col z-10">
      <header className="p-4 border-b border-slate-900 flex justify-between items-center bg-slate-950/80">
        <h2 className="text-sm font-bold text-slate-100">Group Details</h2>
        <button
          onClick={onClose}
          className="p-1 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-grow overflow-y-auto p-4 space-y-6">
        {error && (
          <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-xs text-red-400">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Group Metadata */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="h-20 w-20 rounded-full bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center text-slate-400 font-bold text-lg">
            {chat.avatarUrl ? (
              <img src={chat.avatarUrl} alt="Group Avatar" className="h-full w-full object-cover" />
            ) : (
              chat.name?.substring(0, 2).toUpperCase() || 'GP'
            )}
          </div>
          <div>
            <h3 className="font-bold text-slate-200">{chat.name}</h3>
            <p className="text-[10px] text-slate-500 mt-1">
              {chat.description || 'No description provided.'}
            </p>
          </div>
        </div>

        {/* Admin settings */}
        {isAdmin && (
          <div className="bg-slate-950 border border-slate-900/60 p-4 rounded-xl space-y-3">
            <h4 className="text-xs font-semibold text-slate-350">Admin Settings</h4>
            <div className="flex justify-between items-center text-xs">
              <span>Only Admins Message</span>
              <button
                onClick={handleTogglePermissions}
                disabled={loading}
                className={`w-10 h-5 rounded-full p-0.5 transition ${isAdminsOnly ? 'bg-indigo-600' : 'bg-slate-800'}`}
              >
                <div
                  className={`h-4 w-4 rounded-full bg-white transition ${isAdminsOnly ? 'translate-x-5' : 'translate-x-0'}`}
                ></div>
              </button>
            </div>
          </div>
        )}

        {/* Add Members section for admins */}
        {isAdmin && (
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-350">Add Member</h4>
            <form onSubmit={handleSearch} className="flex space-x-1.5">
              <input
                type="text"
                placeholder="Name or email..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-grow bg-slate-950 border border-slate-900 rounded-lg py-1 px-2.5 text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="bg-slate-900 text-slate-300 text-[10px] px-3 rounded-lg border border-slate-800"
              >
                Search
              </button>
            </form>

            {searchResults.length > 0 && (
              <div className="bg-slate-950 border border-slate-900 rounded-lg p-2 max-h-32 overflow-y-auto space-y-1">
                {searchResults
                  .filter((u) => !chat.userIds.includes(u.id))
                  .map((u) => (
                    <div
                      key={u.id}
                      className="flex justify-between items-center p-1.5 hover:bg-slate-900 rounded-md"
                    >
                      <span className="text-[10px] font-medium text-slate-300">
                        {u.profile?.displayName || u.email}
                      </span>
                      <button
                        onClick={() => addMember(u.id)}
                        disabled={loading}
                        type="button"
                        className="text-[9px] text-indigo-400 font-semibold flex items-center gap-1"
                      >
                        <UserPlus className="h-3 w-3" /> Add
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Member Directory */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold text-slate-350">
            Participants ({chat.users.length})
          </h4>
          <div className="space-y-2">
            {chat.users.map((member) => {
              const memberIsAdmin = groupAdmins.includes(member.id);
              const isSelf = member.id === currentUserId;

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-2 hover:bg-slate-900/30 rounded-xl border border-transparent hover:border-slate-900/50 transition"
                >
                  <div className="flex items-center space-x-2.5">
                    <div className="h-8 w-8 rounded-full overflow-hidden bg-slate-900 flex items-center justify-center text-slate-400 text-xs">
                      {member.profile?.avatarUrl ? (
                        <img
                          src={member.profile.avatarUrl}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-200">
                          {member.profile?.displayName || 'Anonymous'}
                        </span>
                        {memberIsAdmin && (
                          <span title="Admin">
                            <Shield className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] text-slate-500">{member.email}</span>
                    </div>
                  </div>

                  {/* Actions (Only visible to admins, and they cannot manage themselves) */}
                  {isAdmin && !isSelf && (
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => toggleAdmin(member.id)}
                        disabled={loading}
                        className={`p-1.5 rounded-lg border transition ${
                          memberIsAdmin
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500 hover:text-white'
                            : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500 hover:text-white'
                        }`}
                        title={memberIsAdmin ? 'Demote admin' : 'Promote to admin'}
                      >
                        {memberIsAdmin ? (
                          <ShieldAlert className="h-3 w-3" />
                        ) : (
                          <ShieldCheck className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        onClick={() => removeMember(member.id)}
                        disabled={loading}
                        className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition"
                        title="Remove member"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <footer className="p-4 border-t border-slate-900 bg-slate-950/80">
        <Button
          onClick={handleLeaveGroup}
          className="w-full flex items-center justify-center gap-2 text-xs py-2.5 bg-red-600/10 border border-red-500/20 text-red-400 hover:bg-red-600 hover:text-white transition"
        >
          <LogOut className="h-4 w-4" />
          Leave Group
        </Button>
      </footer>
    </aside>
  );
};

export default GroupInfoPanel;
