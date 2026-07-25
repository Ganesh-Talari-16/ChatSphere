import { io, Socket } from 'socket.io-client';
import { store } from '../store';
import {
  addMessage,
  setTyping,
  clearTyping,
  setUserOnline,
  setUserOffline,
  updateMessage,
} from '../store/slices/chatSlice';

class SocketService {
  public socket: Socket | null = null;

  connect(accessToken: string) {
    if (this.socket?.connected) return;

    this.socket = io('http://localhost:5000', {
      auth: { token: accessToken },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('🔌 Connected to ChatSphere real-time gateway');
    });

    this.socket.on('user-online', (data: { userId: string }) => {
      store.dispatch(setUserOnline(data.userId));
    });

    this.socket.on('user-offline', (data: { userId: string }) => {
      store.dispatch(setUserOffline(data.userId));
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.socket.on('receive-message', (message: any) => {
      store.dispatch(addMessage({ chatId: message.chatId, message }));
    });

    this.socket.on('typing', (data: { chatId: string; userId: string; displayName: string }) => {
      store.dispatch(setTyping(data));
    });

    this.socket.on('stop-typing', (data: { chatId: string; userId: string }) => {
      store.dispatch(clearTyping(data));
    });

    this.socket.on(
      'message-read',
      (data: { chatId: string; messageId: string; userId: string }) => {
        const activeMessages = store.getState().chat.messages[data.chatId] || [];
        const msg = activeMessages.find((m) => m.id === data.messageId);
        if (msg) {
          const updatedMsg = { ...msg, status: 'read' };
          store.dispatch(updateMessage({ chatId: data.chatId, message: updatedMsg }));
        }
      },
    );

    this.socket.on('disconnect', () => {
      console.log('🔌 Disconnected from ChatSphere real-time gateway');
    });
  }

  joinChat(chatId: string) {
    this.socket?.emit('join-chat', chatId);
  }

  leaveChat(chatId: string) {
    this.socket?.emit('leave-chat', chatId);
  }

  emitTyping(chatId: string, displayName: string) {
    this.socket?.emit('typing', { chatId, displayName });
  }

  emitStopTyping(chatId: string) {
    this.socket?.emit('stop-typing', { chatId });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  emitSendMessage(message: any) {
    this.socket?.emit('send-message', { message });
  }

  emitMessageRead(chatId: string, messageId: string) {
    this.socket?.emit('message-read', { chatId, messageId });
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
  }
}

export const socketService = new SocketService();
