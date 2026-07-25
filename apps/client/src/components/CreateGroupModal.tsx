import React, { useState } from 'react';
import axios from 'axios';
import { X, Search, ShieldAlert } from 'lucide-react';
import { Button } from '@chatsphere/ui';
import { User as ChatUser, Chat } from '../store/slices/chatSlice';

interface CreateGroupModalProps {
  accessToken: string;
  onClose: () => void;
  onSuccess: (newGroup: Chat) => void;
}

const CreateGroupModal: React.FC<CreateGroupModalProps> = ({ accessToken, onClose, onSuccess }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<ChatUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const addMember = (userToAdd: ChatUser) => {
    if (selectedMembers.find((m) => m.id === userToAdd.id)) return;
    setSelectedMembers([...selectedMembers, userToAdd]);
  };

  const removeMember = (userId: string) => {
    setSelectedMembers(selectedMembers.filter((m) => m.id !== userId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const memberIds = selectedMembers.map((m) => m.id);
      const { data } = await axios.post(
        '/api/v1/chats/groups',
        { name, description, memberIds },
        config,
      );
      onSuccess(data.data);
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || 'Failed to create group');
      } else {
        setError('Failed to create group');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg flex flex-col max-h-[90vh] shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <header className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
          <div>
            <h2 className="text-md font-bold text-slate-100">Create New Group</h2>
            <p className="text-xs text-slate-500 mt-0.5">Define metadata and select member lists</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="flex items-center space-x-2 bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-xs text-red-400">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Group Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Project Developers"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 rounded-lg py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Description
              </label>
              <textarea
                placeholder="What is this group about?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-950 border border-slate-855 rounded-lg py-2 px-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition h-16 resize-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-850/60 pt-4 space-y-4">
            <h3 className="text-xs font-semibold text-slate-350">Add Participants</h3>

            <div className="flex space-x-2">
              <div className="relative flex-grow">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-600" />
                <input
                  type="text"
                  placeholder="Lookup name or email..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg py-2 pl-9 pr-3 text-xs text-slate-200 focus:outline-none"
                />
              </div>
              <button
                onClick={handleSearch}
                type="button"
                className="bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs px-4 py-2 rounded-lg font-medium transition"
              >
                Search
              </button>
            </div>

            {searchResults.length > 0 && (
              <div className="bg-slate-950 border border-slate-850 rounded-lg p-2 max-h-32 overflow-y-auto space-y-1">
                {searchResults.map((u) => (
                  <div
                    key={u.id}
                    className="flex justify-between items-center p-1.5 hover:bg-slate-900 rounded-md"
                  >
                    <span className="text-xs font-medium text-slate-300">
                      {u.profile?.displayName || u.email}
                    </span>
                    <button
                      onClick={() => addMember(u)}
                      type="button"
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold"
                    >
                      Add
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Selected Members Chips */}
            {selectedMembers.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-[9px] font-semibold text-slate-500 uppercase">
                  Selected Members ({selectedMembers.length})
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center space-x-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-full px-2.5 py-1 text-[10px]"
                    >
                      <span>{m.profile?.displayName || m.email}</span>
                      <button
                        onClick={() => removeMember(m.id)}
                        type="button"
                        className="text-indigo-400 hover:text-white transition"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </form>

        <footer className="p-4 border-t border-slate-800 flex justify-end space-x-3 bg-slate-950/20">
          <Button variant="secondary" onClick={onClose} className="text-xs px-4 py-2">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !name.trim()}
            className="text-xs px-4 py-2 bg-indigo-600 hover:bg-indigo-500"
          >
            {loading ? 'Creating...' : 'Create Group'}
          </Button>
        </footer>
      </div>
    </div>
  );
};

export default CreateGroupModal;
