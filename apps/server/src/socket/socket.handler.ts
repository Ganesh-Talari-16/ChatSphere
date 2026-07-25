import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { TokenPayload } from '../services/auth.service.js';
import { userManagementRepository } from '../repositories/user-management.repository.js';
import { chatRepository } from '../repositories/chat.repository.js';
import { logger } from '../utils/logger.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  email?: string;
}

export const activeConnections = new Map<string, Set<string>>();

export const initSocketHandler = (io: Server) => {
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];

      if (!token) {
        return next(new Error('Authentication token missing'));
      }

      const cleanToken = token.startsWith('Bearer ') ? token.slice(7) : token;
      const decoded = jwt.verify(cleanToken, env.JWT_SECRET) as TokenPayload;

      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid credentials token'));
    }
  });

  io.on('connection', async (socket: AuthenticatedSocket) => {
    const userId = socket.userId;
    if (!userId) return;

    logger.info(`🔌 Socket connected: User ${userId} (${socket.id})`);

    if (!activeConnections.has(userId)) {
      activeConnections.set(userId, new Set());
    }
    activeConnections.get(userId)!.add(socket.id);

    await userManagementRepository.updatePresence(userId, 'online');
    io.emit('user-online', { userId });

    socket.join(`user_${userId}`);

    socket.on('join-chat', (chatId: string) => {
      socket.join(`chat_${chatId}`);
      logger.info(`💬 Socket ${socket.id} joined chat: ${chatId}`);
    });

    socket.on('leave-chat', (chatId: string) => {
      socket.leave(`chat_${chatId}`);
      logger.info(`💬 Socket ${socket.id} left chat: ${chatId}`);
    });

    socket.on('typing', (data: { chatId: string; displayName: string }) => {
      socket.to(`chat_${data.chatId}`).emit('typing', {
        chatId: data.chatId,
        userId,
        displayName: data.displayName,
      });
    });

    socket.on('stop-typing', (data: { chatId: string }) => {
      socket.to(`chat_${data.chatId}`).emit('stop-typing', {
        chatId: data.chatId,
        userId,
      });
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    socket.on('send-message', (data: { message: any }) => {
      socket.to(`chat_${data.message.chatId}`).emit('receive-message', data.message);
    });

    socket.on('message-read', async (data: { chatId: string; messageId: string }) => {
      await chatRepository.updateMessageStatuses(data.chatId, userId, 'read');
      socket.to(`chat_${data.chatId}`).emit('message-read', {
        chatId: data.chatId,
        messageId: data.messageId,
        userId,
      });
    });

    socket.on('disconnect', async () => {
      logger.info(`🔌 Socket disconnected: User ${userId} (${socket.id})`);

      const connections = activeConnections.get(userId);
      if (connections) {
        connections.delete(socket.id);
        if (connections.size === 0) {
          activeConnections.delete(userId);
          await userManagementRepository.updatePresence(userId, 'offline');
          io.emit('user-offline', { userId });
        }
      }
    });
  });
};
