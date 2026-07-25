import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface Profile {
  displayName: string;
  avatarUrl: string | null;
  onlineStatus: string;
  lastSeen: string;
}

export interface User {
  id: string;
  email: string;
  profile: Profile | null;
}

export interface MessageReaction {
  id: string;
  userId: string;
  reaction: string;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  type: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  status: string;
  isEdited: boolean;
  isDeleted: boolean;
  parentId: string | null;
  parent?: Message | null;
  reactions: MessageReaction[];
  createdAt: string;
  sender: User;
}

export interface Chat {
  id: string;
  isGroup: boolean;
  name: string | null;
  description?: string | null;
  avatarUrl?: string | null;
  adminIds?: string[];
  archivedByUserIds?: string[];
  settings?: { adminsOnly: boolean } | null;
  userIds: string[];
  users: User[];
  messages: Message[];
  updatedAt: string;
}

interface ChatState {
  chats: Chat[];
  messages: Record<string, Message[]>;
  activeChatId: string | null;
  typingStatus: Record<string, { userId: string; displayName: string }[]>;
  onlineUsers: string[];
}

const initialState: ChatState = {
  chats: [],
  messages: {},
  activeChatId: null,
  typingStatus: {},
  onlineUsers: [],
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setChats(state, action: PayloadAction<Chat[]>) {
      state.chats = action.payload;
    },
    addChat(state, action: PayloadAction<Chat>) {
      const exists = state.chats.find((c) => c.id === action.payload.id);
      if (!exists) {
        state.chats.unshift(action.payload);
      }
    },
    setActiveChatId(state, action: PayloadAction<string | null>) {
      state.activeChatId = action.payload;
    },
    setMessages(state, action: PayloadAction<{ chatId: string; messages: Message[] }>) {
      state.messages[action.payload.chatId] = action.payload.messages;
    },
    addMessage(state, action: PayloadAction<{ chatId: string; message: Message }>) {
      const { chatId, message } = action.payload;
      if (!state.messages[chatId]) {
        state.messages[chatId] = [];
      }
      // Avoid duplicate push
      const exists = state.messages[chatId].find((m) => m.id === message.id);
      if (!exists) {
        state.messages[chatId].push(message);
      }

      // Float chat thread to top of sidebar list
      const chatIndex = state.chats.findIndex((c) => c.id === chatId);
      if (chatIndex !== -1) {
        const chat = state.chats[chatIndex];
        chat.messages = [message];
        state.chats.splice(chatIndex, 1);
        state.chats.unshift(chat);
      }
    },
    updateMessage(state, action: PayloadAction<{ chatId: string; message: Message }>) {
      const { chatId, message } = action.payload;
      if (state.messages[chatId]) {
        const idx = state.messages[chatId].findIndex((m) => m.id === message.id);
        if (idx !== -1) {
          state.messages[chatId][idx] = message;
        }
      }
    },
    setTyping(
      state,
      action: PayloadAction<{ chatId: string; userId: string; displayName: string }>,
    ) {
      const { chatId, userId, displayName } = action.payload;
      if (!state.typingStatus[chatId]) {
        state.typingStatus[chatId] = [];
      }
      const exists = state.typingStatus[chatId].find((t) => t.userId === userId);
      if (!exists) {
        state.typingStatus[chatId].push({ userId, displayName });
      }
    },
    clearTyping(state, action: PayloadAction<{ chatId: string; userId: string }>) {
      const { chatId, userId } = action.payload;
      if (state.typingStatus[chatId]) {
        state.typingStatus[chatId] = state.typingStatus[chatId].filter((t) => t.userId !== userId);
      }
    },
    setUserOnline(state, action: PayloadAction<string>) {
      if (!state.onlineUsers.includes(action.payload)) {
        state.onlineUsers.push(action.payload);
      }
    },
    setUserOffline(state, action: PayloadAction<string>) {
      state.onlineUsers = state.onlineUsers.filter((id) => id !== action.payload);
    },
  },
});

export const {
  setChats,
  addChat,
  setActiveChatId,
  setMessages,
  addMessage,
  updateMessage,
  setTyping,
  clearTyping,
  setUserOnline,
  setUserOffline,
} = chatSlice.actions;

export default chatSlice.reducer;
