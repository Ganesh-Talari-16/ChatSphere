import React, { useState } from 'react';
import axios from 'axios';
import { X, Search, FileText } from 'lucide-react';
import { Message } from '../store/slices/chatSlice';

interface SearchMessagesPanelProps {
  accessToken: string;
  chatId: string;
  onClose: () => void;
  onJumpToMessage: (messageId: string) => void;
}

const SearchMessagesPanel: React.FC<SearchMessagesPanelProps> = ({
  accessToken,
  chatId,
  onClose,
  onJumpToMessage,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [msgType, setMsgType] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      let url = `/api/v1/chats/search/messages?q=${query}&chatId=${chatId}`;
      if (msgType) {
        url += `&type=${msgType}`;
      }

      const { data } = await axios.get(url, config);
      setResults(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="w-80 flex-shrink-0 border-l border-slate-900 bg-slate-950/40 backdrop-blur-xl flex flex-col z-10">
      <header className="p-4 border-b border-slate-900 flex justify-between items-center bg-slate-950/80">
        <h2 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">
          <Search className="h-4 w-4 text-indigo-400" />
          Search Messages
        </h2>
        <button
          onClick={onClose}
          className="p-1 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-grow overflow-y-auto p-4 space-y-4">
        <form onSubmit={handleSearch} className="space-y-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-650 text-slate-500" />
            <input
              type="text"
              placeholder="Search chat history..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-900 rounded-lg py-2 pl-9 pr-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div className="flex items-center space-x-2">
            <label className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold shrink-0">
              Filter Type:
            </label>
            <select
              value={msgType}
              onChange={(e) => setMsgType(e.target.value)}
              className="flex-grow bg-slate-950 border border-slate-900 rounded-lg py-1 px-2 text-[10px] text-slate-350 focus:outline-none"
            >
              <option value="">All message types</option>
              <option value="text">Text only</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="voice">Audio/Voice</option>
              <option value="file">Files/Docs</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        <div className="space-y-2.5 pt-2">
          {results.length > 0 ? (
            <>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">
                Results ({results.length})
              </p>
              <div className="space-y-2">
                {results.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => onJumpToMessage(m.id)}
                    className="p-3 bg-slate-900/40 hover:bg-slate-900 border border-slate-900/60 hover:border-slate-800 rounded-xl cursor-pointer transition text-left space-y-1.5"
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-slate-350">
                        {m.sender.profile?.displayName || m.sender.email}
                      </span>
                      <span className="text-slate-500">
                        {new Date(m.createdAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2">
                      {m.isDeleted ? 'Message was deleted' : m.content}
                    </p>
                    {m.fileUrl && (
                      <div className="flex items-center space-x-1.5 text-[9px] text-indigo-400 bg-indigo-500/5 px-2 py-1 rounded-md max-w-max border border-indigo-500/10">
                        <FileText className="h-3 w-3" />
                        <span className="truncate max-w-[120px] font-medium">{m.fileName}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            query.trim() &&
            !loading && (
              <div className="text-center py-6 text-slate-500 text-xs">
                No matching messages found.
              </div>
            )
          )}
        </div>
      </div>
    </aside>
  );
};

export default SearchMessagesPanel;
