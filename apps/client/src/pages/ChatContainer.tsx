import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Send,
  User as UserIcon,
  Settings,
  Smile,
  Edit2,
  Trash2,
  Reply,
  ArrowLeft,
  Search,
  Check,
  CheckCheck,
  Users,
  Info,
  Paperclip,
  Loader2,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import CreateGroupModal from '../components/CreateGroupModal';
import GroupInfoPanel from '../components/GroupInfoPanel';
import SearchMessagesPanel from '../components/SearchMessagesPanel';
import { Button } from '@chatsphere/ui';
import { RootState } from '../store';
import {
  setChats,
  setActiveChatId,
  setMessages,
  addMessage,
  updateMessage,
  Message,
  User as ChatUser,
  MessageReaction,
} from '../store/slices/chatSlice';
import { socketService } from '../services/socket.service';

const ChatContainer: React.FC = () => {
  const { user, accessToken } = useSelector((state: RootState) => state.auth);
  const { chats, messages, activeChatId, typingStatus, onlineUsers } = useSelector(
    (state: RootState) => state.chat,
  );
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [inputText, setInputText] = useState('');
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [replyMessageId, setReplyMessageId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showSearchPanel, setShowSearchPanel] = useState(false);
  const [showArchivedOnly, setShowArchivedOnly] = useState(false);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Connect socket on mount
  useEffect(() => {
    if (!accessToken) {
      navigate('/login');
      return;
    }

    socketService.connect(accessToken);

    // Fetch user chats list
    const fetchChats = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${accessToken}` } };
        const { data } = await axios.get('/api/v1/chats', config);
        dispatch(setChats(data.data));
      } catch (err) {
        console.error('Error fetching chats', err);
      }
    };

    fetchChats();

    return () => {
      socketService.disconnect();
    };
  }, [accessToken, navigate, dispatch]);

  // Handle active chat selection and join socket room
  useEffect(() => {
    if (!activeChatId || !accessToken) return;

    socketService.joinChat(activeChatId);

    const fetchMessages = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${accessToken}` } };
        const { data } = await axios.get(`/api/v1/chats/${activeChatId}/messages`, config);
        dispatch(setMessages({ chatId: activeChatId, messages: data.data.reverse() }));

        // Mark incoming messages as read
        if (data.data.length > 0) {
          const lastMsg = data.data[data.data.length - 1];
          if (lastMsg.senderId !== user?.id) {
            socketService.emitMessageRead(activeChatId, lastMsg.id);
          }
        }
      } catch (err) {
        console.error('Error fetching messages', err);
      }
    };

    fetchMessages();

    return () => {
      socketService.leaveChat(activeChatId);
    };
  }, [activeChatId, accessToken, dispatch, user?.id]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeChatId]);

  const activeChat = chats.find((c) => c.id === activeChatId);
  const activeCompanion = activeChat?.users.find((u) => u.id !== user?.id);
  const activeChatMessages = activeChatId ? messages[activeChatId] || [] : [];
  const currentTypingUsers = activeChatId ? typingStatus[activeChatId] || [] : [];

  const filteredChats = chats.filter((c) => {
    const isArchived = c.archivedByUserIds?.includes(user?.id || '') || false;
    return showArchivedOnly ? isArchived : !isArchived;
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);

    if (!activeChatId || !user) return;

    // Emit typing status
    socketService.emitTyping(activeChatId, user.profile?.displayName || user.email);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketService.emitStopTyping(activeChatId);
    }, 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !accessToken || !activeChatId) return;

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      let type = 'file';
      if (file.type.startsWith('image/')) {
        type = 'image';
      } else if (file.type.startsWith('video/')) {
        type = 'video';
      } else if (file.type.startsWith('audio/')) {
        type = 'voice';
      }

      const config = {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent: any) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        },
      };

      const { data } = await axios.post('/api/v1/chats/messages/upload', formData, config);
      const { fileUrl, fileName, fileSize } = data.data;

      const sendConfig = { headers: { Authorization: `Bearer ${accessToken}` } };
      await axios.post(
        '/api/v1/chats/messages',
        {
          chatId: activeChatId,
          content: fileName,
          type,
          fileUrl,
          fileName,
          fileSize,
          ...(replyMessageId && { parentId: replyMessageId }),
        },
        sendConfig,
      );

      setReplyMessageId(null);
    } catch (err) {
      console.error('File upload failed', err);
      alert('Upload failed: file size bounds breached or invalid type.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleToggleArchive = async (chatId: string, isCurrentlyArchived: boolean) => {
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const endpoint = isCurrentlyArchived
        ? `/api/v1/chats/${chatId}/unarchive`
        : `/api/v1/chats/${chatId}/archive`;
      const { data } = await axios.post(endpoint, {}, config);
      dispatch(setChats(chats.map((c) => (c.id === data.data.id ? { ...c, ...data.data } : c))));
      if (activeChatId === chatId) {
        dispatch(setActiveChatId(null));
      }
    } catch (err) {
      console.error('Failed to toggle archive', err);
    }
  };

  const handleJumpToMessage = (messageId: string) => {
    setHighlightedMessageId(messageId);
    setShowSearchPanel(false);
    setTimeout(() => {
      const element = document.getElementById(`msg-${messageId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
    setTimeout(() => {
      setHighlightedMessageId(null);
    }, 3000);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChatId) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const body = {
        chatId: activeChatId,
        content: inputText,
        type: 'text',
        ...(replyMessageId && { parentId: replyMessageId }),
      };

      const { data } = await axios.post('/api/v1/chats/messages', body, config);
      const message = data.data;

      // Add to Redux and emit to socket
      dispatch(addMessage({ chatId: activeChatId, message }));
      socketService.emitSendMessage(message);

      setInputText('');
      setReplyMessageId(null);
      socketService.emitStopTyping(activeChatId);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditMessage = async (messageId: string) => {
    if (!editText.trim() || !activeChatId) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.put(
        `/api/v1/chats/messages/${messageId}`,
        { content: editText },
        config,
      );
      dispatch(updateMessage({ chatId: activeChatId, message: data.data }));
      setEditingMessageId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!activeChatId || !window.confirm('Delete message for everyone?')) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.delete(`/api/v1/chats/messages/${messageId}`, config);
      dispatch(updateMessage({ chatId: activeChatId, message: data.data }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleReaction = async (messageId: string, emoji: string) => {
    if (!activeChatId) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      await axios.post(`/api/v1/chats/messages/${messageId}/react`, { reaction: emoji }, config);

      // Simple fetch updates chat room messages directly for reaction sync
      const { data } = await axios.get(`/api/v1/chats/${activeChatId}/messages`, config);
      dispatch(setMessages({ chatId: activeChatId, messages: data.data.reverse() }));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.get(`/api/v1/users/search?q=${searchQuery}`, config);
      setSearchResults(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const startPrivateChat = async (targetUserId: string) => {
    try {
      const config = { headers: { Authorization: `Bearer ${accessToken}` } };
      const { data } = await axios.post('/api/v1/chats', { targetUserId }, config);
      const chat = data.data;

      dispatch(setChats([chat, ...chats.filter((c) => c.id !== chat.id)]));
      dispatch(setActiveChatId(chat.id));
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        alert(err.response?.data?.message || 'Could not start chat');
      } else {
        alert('Could not start chat');
      }
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden relative">
      <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] rounded-full bg-indigo-500/5 blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] rounded-full bg-violet-500/5 blur-[120px]"></div>

      {/* Sidebar List */}
      <aside
        className={`w-full md:w-80 flex-shrink-0 border-r border-slate-900 bg-slate-950/40 backdrop-blur-xl flex flex-col z-10 ${activeChatId ? 'hidden md:flex' : 'flex'}`}
      >
        <header className="p-4 border-b border-slate-900 flex justify-between items-center bg-slate-950/80">
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center font-bold text-sm text-white">
              CS
            </div>
            <span className="font-bold text-sm bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              ChatSphere
            </span>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setShowGroupModal(true)}
              className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition"
              title="Create Group"
            >
              <Users className="h-4.5 w-4.5" />
            </button>
            <button
              onClick={() => setShowArchivedOnly(!showArchivedOnly)}
              className={`p-1.5 rounded-lg transition ${
                showArchivedOnly
                  ? 'bg-indigo-500/10 text-indigo-400'
                  : 'text-slate-400 hover:text-white'
              }`}
              title={showArchivedOnly ? 'Go to Active Chats' : 'Go to Archived Chats'}
            >
              <Archive className="h-4 w-4" />
            </button>
            <Link
              to="/profile-settings"
              className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>

        {/* User Lookup */}
        <div className="p-3 border-b border-slate-900">
          <form onSubmit={handleSearchUsers} className="flex space-x-1.5">
            <div className="relative flex-grow">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-600" />
              <input
                type="text"
                placeholder="Search people..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-900 rounded-lg py-1.5 pl-8 pr-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <Button type="submit" className="px-3 py-1 text-[10px]">
              Search
            </Button>
          </form>

          {searchResults.length > 0 && (
            <div className="mt-2 bg-slate-950 border border-slate-900 rounded-lg p-2 space-y-2 max-h-40 overflow-y-auto">
              {searchResults.map((u) => (
                <div
                  key={u.id}
                  className="flex justify-between items-center p-1.5 hover:bg-slate-900/50 rounded-md"
                >
                  <span className="text-xs font-medium text-slate-200">
                    {u.profile?.displayName || u.email}
                  </span>
                  <button
                    onClick={() => startPrivateChat(u.id)}
                    className="text-[10px] text-indigo-400 font-semibold hover:text-indigo-300"
                  >
                    Chat
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chat List */}
        <div className="flex-grow overflow-y-auto p-2 space-y-1 animate-in fade-in duration-300">
          {showArchivedOnly && filteredChats.length === 0 && (
            <div className="text-center py-8 text-xs text-slate-550 text-slate-500">
              No archived conversations
            </div>
          )}
          {filteredChats.map((c) => {
            const companion = c.users.find((u) => u.id !== user?.id);
            const isOnline = companion ? onlineUsers.includes(companion.id) : false;
            const lastMsg = c.messages[0];

            return (
              <div
                key={c.id}
                onClick={() => dispatch(setActiveChatId(c.id))}
                className={`flex items-center space-x-3 p-3 rounded-xl cursor-pointer transition group relative ${
                  c.id === activeChatId
                    ? 'bg-indigo-500/10 border border-indigo-500/20 text-white'
                    : 'hover:bg-slate-900/40 text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <div className="relative">
                  <div className="h-10 w-10 rounded-full overflow-hidden bg-slate-900 flex items-center justify-center text-slate-400 text-xs font-bold">
                    {c.isGroup ? (
                      c.avatarUrl ? (
                        <img src={c.avatarUrl} className="h-full w-full object-cover" />
                      ) : (
                        c.name?.substring(0, 2).toUpperCase()
                      )
                    ) : companion?.profile?.avatarUrl ? (
                      <img
                        src={companion.profile.avatarUrl}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserIcon className="h-5 w-5" />
                    )}
                  </div>
                  {!c.isGroup && isOnline && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-slate-950"></span>
                  )}
                </div>
                <div className="flex-grow min-w-0">
                  <div className="flex justify-between items-baseline">
                    <h4 className="font-semibold text-xs text-slate-200 truncate pr-6">
                      {c.isGroup
                        ? c.name
                        : companion?.profile?.displayName || companion?.email || 'Anonymous'}
                    </h4>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleArchive(c.id, showArchivedOnly);
                      }}
                      className="absolute right-3 top-3 p-1 bg-slate-950/60 hover:bg-slate-900 border border-slate-900 rounded text-slate-400 hover:text-white transition opacity-0 group-hover:opacity-100 z-10"
                      title={showArchivedOnly ? 'Unarchive' : 'Archive'}
                    >
                      {showArchivedOnly ? (
                        <ArchiveRestore className="h-3 w-3" />
                      ) : (
                        <Archive className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 truncate mt-0.5">
                    {lastMsg
                      ? lastMsg.isDeleted
                        ? 'Message deleted'
                        : lastMsg.content
                      : 'No messages'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Room View */}
      <main
        className={`flex-grow flex flex-col z-10 ${activeChatId ? 'flex' : 'hidden md:flex items-center justify-center text-slate-500 text-sm'}`}
      >
        {activeChatId && activeChat ? (
          <>
            {/* Header */}
            <header className="p-4 border-b border-slate-900 bg-slate-950/80 backdrop-blur-md flex items-center space-x-4">
              <button
                onClick={() => dispatch(setActiveChatId(null))}
                className="p-1 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white md:hidden transition"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="relative">
                <div className="h-10 w-10 rounded-full overflow-hidden bg-slate-900 flex items-center justify-center text-slate-400 text-xs font-bold">
                  {activeChat.isGroup ? (
                    activeChat.avatarUrl ? (
                      <img src={activeChat.avatarUrl} className="h-full w-full object-cover" />
                    ) : (
                      activeChat.name?.substring(0, 2).toUpperCase()
                    )
                  ) : activeCompanion?.profile?.avatarUrl ? (
                    <img
                      src={activeCompanion.profile.avatarUrl}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserIcon className="h-6 w-6" />
                  )}
                </div>
                {!activeChat.isGroup &&
                  activeCompanion &&
                  onlineUsers.includes(activeCompanion.id) && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-slate-950"></span>
                  )}
              </div>
              <div className="flex-grow">
                <h3 className="font-bold text-sm text-slate-200">
                  {activeChat.isGroup
                    ? activeChat.name
                    : activeCompanion?.profile?.displayName ||
                      activeCompanion?.email ||
                      'Conversation'}
                </h3>
                <p className="text-[10px] text-slate-500">
                  {activeChat.isGroup
                    ? `${activeChat.users.length} members`
                    : activeCompanion && onlineUsers.includes(activeCompanion.id)
                      ? 'Online'
                      : 'Offline'}
                </p>
              </div>

              {activeChat.isGroup && (
                <button
                  onClick={() => {
                    setShowInfoPanel(!showInfoPanel);
                    setShowSearchPanel(false);
                  }}
                  className={`p-2 rounded-lg transition ${
                    showInfoPanel
                      ? 'bg-indigo-500/10 text-indigo-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title="Group Info"
                >
                  <Info className="h-5 w-5" />
                </button>
              )}

              <button
                onClick={() => {
                  setShowSearchPanel(!showSearchPanel);
                  setShowInfoPanel(false);
                }}
                className={`p-2 rounded-lg transition ${
                  showSearchPanel
                    ? 'bg-indigo-500/10 text-indigo-400'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Search Messages"
              >
                <Search className="h-5 w-5" />
              </button>
            </header>

            {/* Chat Room History */}
            <div className="flex-grow overflow-y-auto p-4 space-y-4">
              {activeChatMessages.map((msg: Message) => {
                const isMine = msg.senderId === user?.id;
                const showCheckmarks = isMine && msg.status;

                return (
                  <div
                    key={msg.id}
                    id={`msg-${msg.id}`}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`relative max-w-md p-3.5 rounded-2xl text-xs space-y-1 transition-all duration-500 ${
                        highlightedMessageId === msg.id
                          ? 'bg-amber-600 ring-4 ring-amber-450 ring-amber-400/20 text-white rounded-2xl scale-[1.02]'
                          : isMine
                            ? 'bg-indigo-600 text-white rounded-tr-none'
                            : 'bg-slate-900 text-slate-200 rounded-tl-none border border-slate-800/40'
                      }`}
                    >
                      {msg.parent && (
                        <div className="bg-black/20 p-2 rounded-lg text-[10px] mb-1.5 border-l-2 border-indigo-400 italic">
                          Replying to: {msg.parent.content}
                        </div>
                      )}

                      {editingMessageId === msg.id ? (
                        <div className="flex flex-col gap-2">
                          <input
                            type="text"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-xs rounded p-1.5 text-white"
                          />
                          <div className="flex justify-end space-x-1">
                            <button
                              onClick={() => handleEditMessage(msg.id)}
                              className="text-[10px] text-indigo-400 font-bold px-1.5 py-0.5"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingMessageId(null)}
                              className="text-[10px] text-slate-400 px-1.5 py-0.5"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {!msg.isDeleted && msg.fileUrl && msg.type === 'image' && (
                            <div className="mt-1 rounded-xl overflow-hidden max-w-xs border border-slate-950 shadow-md">
                              <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={msg.fileUrl}
                                  alt={msg.fileName || 'Attachment'}
                                  className="max-h-56 w-full object-cover hover:scale-[1.02] transition duration-200"
                                />
                              </a>
                            </div>
                          )}

                          {!msg.isDeleted && msg.fileUrl && msg.type === 'video' && (
                            <div className="mt-1 rounded-xl overflow-hidden max-w-xs border border-slate-950 shadow-md">
                              <video
                                src={msg.fileUrl}
                                controls
                                className="max-h-56 w-full object-cover"
                              />
                            </div>
                          )}

                          {!msg.isDeleted && msg.fileUrl && msg.type === 'voice' && (
                            <div className="mt-1 rounded-xl border border-slate-950 p-2 bg-slate-950/40">
                              <audio src={msg.fileUrl} controls className="w-56 h-8 text-[10px]" />
                            </div>
                          )}

                          {!msg.isDeleted && msg.fileUrl && msg.type === 'file' && (
                            <div className="mt-1 rounded-xl border border-slate-950 p-2.5 bg-slate-950/40 flex items-center justify-between space-x-3 max-w-xs">
                              <div className="flex items-center space-x-2 min-w-0">
                                <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                                  <Paperclip className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0">
                                  <p
                                    className="text-[11px] font-semibold text-slate-200 truncate"
                                    title={msg.fileName}
                                  >
                                    {msg.fileName}
                                  </p>
                                  <p className="text-[9px] text-slate-500">
                                    {msg.fileSize
                                      ? `${(msg.fileSize / 1024 / 1024).toFixed(2)} MB`
                                      : 'Unknown size'}
                                  </p>
                                </div>
                              </div>
                              <a
                                href={msg.fileUrl}
                                download={msg.fileName}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold shrink-0"
                              >
                                Get
                              </a>
                            </div>
                          )}

                          {(!msg.fileUrl || msg.content !== msg.fileName) && <p>{msg.content}</p>}
                        </div>
                      )}

                      <div className="flex justify-between items-center text-[9px] text-slate-400/80 gap-3 pt-0.5">
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <div className="flex items-center space-x-1">
                          {showCheckmarks &&
                            (msg.status === 'read' ? (
                              <CheckCheck className="h-3 w-3 text-sky-400" />
                            ) : msg.status === 'delivered' ? (
                              <CheckCheck className="h-3 w-3 text-slate-400" />
                            ) : (
                              <Check className="h-3 w-3 text-slate-400" />
                            ))}

                          {!msg.isDeleted && isMine && (
                            <button
                              onClick={() => {
                                setEditingMessageId(msg.id);
                                setEditText(msg.content);
                              }}
                              className="hover:text-white transition"
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                          )}
                          {!msg.isDeleted && isMine && (
                            <button
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="hover:text-red-400 transition"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                          {!msg.isDeleted && (
                            <button
                              onClick={() => setReplyMessageId(msg.id)}
                              className="hover:text-white transition"
                            >
                              <Reply className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Reactions Panel */}
                    <div className="flex items-center space-x-1.5 mt-1">
                      <button
                        onClick={() => handleToggleReaction(msg.id, '👍')}
                        className="text-[10px] hover:scale-125 transition"
                      >
                        👍
                      </button>
                      <button
                        onClick={() => handleToggleReaction(msg.id, '❤️')}
                        className="text-[10px] hover:scale-125 transition"
                      >
                        ❤️
                      </button>
                      <button
                        onClick={() => handleToggleReaction(msg.id, '😂')}
                        className="text-[10px] hover:scale-125 transition"
                      >
                        😂
                      </button>

                      {msg.reactions?.map((r: MessageReaction) => (
                        <span
                          key={r.id}
                          className="text-[10px] bg-slate-900 border border-slate-800 rounded-full px-1.5 py-0.5"
                        >
                          {r.reaction}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}

              {currentTypingUsers.map((t) => (
                <div key={t.userId} className="text-[10px] text-slate-500 italic animate-pulse">
                  {t.displayName} is typing...
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {activeChat.isGroup &&
            activeChat.settings?.adminsOnly &&
            !activeChat.adminIds?.includes(user?.id || '') ? (
              <div className="p-4 border-t border-slate-900 bg-slate-950/80 text-center text-xs text-slate-500 font-medium">
                🔒 Only administrators can send messages to this group.
              </div>
            ) : (
              <form
                onSubmit={handleSendMessage}
                className="p-4 border-t border-slate-900 bg-slate-950/80 backdrop-blur-md"
              >
                {replyMessageId && (
                  <div className="flex justify-between items-center bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2 text-xs mb-2">
                    <span className="italic text-slate-300">Replying to message...</span>
                    <button
                      onClick={() => setReplyMessageId(null)}
                      className="text-slate-500 hover:text-white text-[10px]"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {uploading && (
                  <div className="w-full bg-slate-905 h-1.5 rounded-full overflow-hidden mb-2 bg-slate-900">
                    <div
                      className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                )}

                <div className="flex space-x-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                    accept="image/*,video/*,audio/*,.pdf,.zip,.txt,.doc,.docx"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-50 transition shrink-0"
                    title="Attach File"
                  >
                    {uploading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                    ) : (
                      <Paperclip className="h-4 w-4" />
                    )}
                  </button>
                  <input
                    type="text"
                    placeholder="Type a message..."
                    value={inputText}
                    onChange={handleInputChange}
                    className="flex-grow bg-slate-950 border border-slate-850 rounded-xl py-2.5 px-4 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
                  />
                  <Button
                    type="submit"
                    className="p-2.5 rounded-xl shrink-0 flex items-center justify-center bg-indigo-600 hover:bg-indigo-500"
                  >
                    <Send className="h-4 w-4 text-white" />
                  </Button>
                </div>
              </form>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <Smile className="h-12 w-12 text-slate-700 mb-2" />
            <p className="text-xs">
              Select a contact from the sidebar or search users to start chatting.
            </p>
          </div>
        )}
      </main>

      {/* Group Details Drawer */}
      {showInfoPanel && activeChatId && activeChat && activeChat.isGroup && (
        <GroupInfoPanel
          accessToken={accessToken || ''}
          chat={activeChat}
          currentUserId={user?.id || ''}
          onClose={() => setShowInfoPanel(false)}
          onUpdate={(updatedChat) => {
            dispatch(
              setChats(chats.map((c) => (c.id === updatedChat.id ? { ...c, ...updatedChat } : c))),
            );
          }}
          onLeave={() => {
            dispatch(setChats(chats.filter((c) => c.id !== activeChatId)));
            dispatch(setActiveChatId(null));
            setShowInfoPanel(false);
          }}
        />
      )}

      {/* Message Search Drawer */}
      {showSearchPanel && activeChatId && (
        <SearchMessagesPanel
          accessToken={accessToken || ''}
          chatId={activeChatId}
          onClose={() => setShowSearchPanel(false)}
          onJumpToMessage={handleJumpToMessage}
        />
      )}

      {/* Group Creation Dialog */}
      {showGroupModal && (
        <CreateGroupModal
          accessToken={accessToken || ''}
          onClose={() => setShowGroupModal(false)}
          onSuccess={(newGroup) => {
            dispatch(setChats([newGroup, ...chats]));
            dispatch(setActiveChatId(newGroup.id));
          }}
        />
      )}
    </div>
  );
};

export default ChatContainer;
