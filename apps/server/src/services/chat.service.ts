import { chatRepository } from '../repositories/chat.repository.js';
import { userManagementRepository } from '../repositories/user-management.repository.js';
import { prisma } from '../config/prisma.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '@chatsphere/utils';

export class ChatService {
  async createOrGetPrivateChat(currentUserId: string, targetUserId: string) {
    if (currentUserId === targetUserId) {
      throw new BadRequestError('You cannot chat with yourself');
    }

    // Check blocking rules
    const isBlocked = await userManagementRepository.isBlocked(currentUserId, targetUserId);
    if (isBlocked) {
      throw new BadRequestError('Cannot start conversation due to block constraints');
    }

    // Find existing private chat
    const existing = await chatRepository.findPrivateChat(currentUserId, targetUserId);
    if (existing) {
      return existing;
    }

    // Create a new one
    return chatRepository.createChat([currentUserId, targetUserId], false);
  }

  async getChats(userId: string) {
    return chatRepository.listUserChats(userId);
  }

  async getMessages(chatId: string, userId: string, beforeMessageId?: string) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Chat thread not found');
    }

    if (!chat.userIds.includes(userId)) {
      throw new ForbiddenError('You are not a member of this chat');
    }

    return chatRepository.getChatMessages(chatId, 50, beforeMessageId);
  }

  async sendMessage(
    chatId: string,
    senderId: string,
    content: string,
    type = 'text',
    parentId?: string,
    fileUrl?: string,
    fileName?: string,
    fileSize?: number,
  ) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Chat thread not found');
    }

    if (!chat.userIds.includes(senderId)) {
      throw new ForbiddenError('You are not a member of this chat');
    }

    // Check group adminsOnly restrictions
    if (chat.isGroup && (chat.settings as any)?.adminsOnly && !chat.adminIds.includes(senderId)) {
      throw new ForbiddenError('Only administrators can send messages to this group');
    }

    // If 1-to-1, check blocking
    if (!chat.isGroup) {
      const otherUserId = chat.userIds.find((id) => id !== senderId);
      if (otherUserId) {
        const isBlocked = await userManagementRepository.isBlocked(senderId, otherUserId);
        if (isBlocked) {
          throw new BadRequestError('Message blocked by block constraints');
        }
      }
    }

    // Create message
    const message = await chatRepository.createMessage(
      chatId,
      senderId,
      content,
      type,
      parentId,
      fileUrl,
      fileName,
      fileSize,
    );

    // Touch chat updatedAt and reset archived status
    await prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date(), archivedByUserIds: [] },
    });

    return message;
  }

  async editMessage(messageId: string, userId: string, content: string) {
    const message = await chatRepository.findMessageById(messageId);
    if (!message) {
      throw new NotFoundError('Message not found');
    }

    if (message.senderId !== userId) {
      throw new ForbiddenError('You can only edit your own messages');
    }

    if (message.isDeleted) {
      throw new BadRequestError('Cannot edit a deleted message');
    }

    return chatRepository.updateMessageContent(messageId, content);
  }

  async deleteMessage(messageId: string, userId: string) {
    const message = await chatRepository.findMessageById(messageId);
    if (!message) {
      throw new NotFoundError('Message not found');
    }

    if (message.senderId !== userId) {
      throw new ForbiddenError('You can only delete your own messages');
    }

    return chatRepository.softDeleteMessage(messageId);
  }

  async toggleReaction(messageId: string, userId: string, reaction: string) {
    const message = await chatRepository.findMessageById(messageId);
    if (!message) {
      throw new NotFoundError('Message not found');
    }

    // Check if reaction already exists
    const existing = message.reactions.find((r) => r.userId === userId && r.reaction === reaction);

    if (existing) {
      await chatRepository.removeReaction(messageId, userId);
      return { action: 'removed', reaction };
    } else {
      await chatRepository.addReaction(messageId, userId, reaction);
      return { action: 'added', reaction };
    }
  }

  async createGroupChat(
    creatorId: string,
    name: string,
    description?: string,
    avatarUrl?: string,
    memberIds: string[] = [],
  ) {
    const uniqueIds = Array.from(new Set([creatorId, ...memberIds]));
    return chatRepository.createGroupChat(uniqueIds, [creatorId], name, description, avatarUrl);
  }

  async updateGroupChat(
    userId: string,
    chatId: string,
    data: { name?: string; description?: string; avatarUrl?: string; settings?: unknown },
  ) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Group chat not found');
    }

    if (!chat.isGroup) {
      throw new BadRequestError('This conversation is not a group chat');
    }

    if (!chat.adminIds.includes(userId)) {
      throw new ForbiddenError('Only group administrators can modify settings');
    }

    return chatRepository.updateGroupDetails(chatId, data);
  }

  async addGroupMembers(userId: string, chatId: string, newMemberIds: string[]) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Group chat not found');
    }

    if (!chat.isGroup) {
      throw new BadRequestError('This conversation is not a group chat');
    }

    if (!chat.adminIds.includes(userId)) {
      throw new ForbiddenError('Only group administrators can add participants');
    }

    const uniqueNewIds = newMemberIds.filter((id) => !chat.userIds.includes(id));
    if (uniqueNewIds.length === 0) {
      return chat;
    }

    return chatRepository.addGroupMembers(chatId, uniqueNewIds);
  }

  async removeGroupMember(userId: string, chatId: string, memberId: string) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Group chat not found');
    }

    if (!chat.isGroup) {
      throw new BadRequestError('This conversation is not a group chat');
    }

    const isLeaving = userId === memberId;
    const isAdmin = chat.adminIds.includes(userId);

    if (!isLeaving && !isAdmin) {
      throw new ForbiddenError('Only group administrators can remove participants');
    }

    if (
      isLeaving &&
      chat.adminIds.includes(userId) &&
      chat.adminIds.length === 1 &&
      chat.userIds.length > 1
    ) {
      throw new BadRequestError('You must promote another administrator before leaving the group');
    }

    return chatRepository.removeGroupMember(chatId, memberId);
  }

  async toggleAdminStatus(userId: string, chatId: string, memberId: string) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Group chat not found');
    }

    if (!chat.isGroup) {
      throw new BadRequestError('This conversation is not a group chat');
    }

    if (!chat.adminIds.includes(userId)) {
      throw new ForbiddenError('Only group administrators can modify roles');
    }

    if (!chat.userIds.includes(memberId)) {
      throw new BadRequestError('User is not a member of this group');
    }

    const isCurrentlyAdmin = chat.adminIds.includes(memberId);
    if (isCurrentlyAdmin && chat.adminIds.length === 1) {
      throw new BadRequestError('Group must have at least one administrator');
    }

    return chatRepository.toggleAdminRole(chatId, memberId);
  }

  async archiveConversation(chatId: string, userId: string) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Chat thread not found');
    }
    if (!chat.userIds.includes(userId)) {
      throw new ForbiddenError('You are not a member of this chat');
    }
    return chatRepository.archiveConversation(chatId, userId);
  }

  async unarchiveConversation(chatId: string, userId: string) {
    const chat = await chatRepository.findChatById(chatId);
    if (!chat) {
      throw new NotFoundError('Chat thread not found');
    }
    if (!chat.userIds.includes(userId)) {
      throw new ForbiddenError('You are not a member of this chat');
    }
    return chatRepository.unarchiveConversation(chatId, userId);
  }

  async searchMessages(
    userId: string,
    filters: { q: string; chatId?: string; senderId?: string; type?: string },
  ) {
    if (!filters.q) {
      throw new BadRequestError('Search query is required');
    }
    return chatRepository.searchMessages(userId, filters);
  }
}

export const chatService = new ChatService();
