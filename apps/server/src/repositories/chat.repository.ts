import { prisma } from '../config/prisma.js';

export class ChatRepository {
  async findChatById(chatId: string) {
    return prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async findPrivateChat(userAId: string, userBId: string) {
    return prisma.chat.findFirst({
      where: {
        isGroup: false,
        AND: [{ userIds: { has: userAId } }, { userIds: { has: userBId } }],
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async createChat(memberIds: string[], isGroup = false, name?: string) {
    return prisma.chat.create({
      data: {
        isGroup,
        name,
        userIds: memberIds,
        users: {
          connect: memberIds.map((id) => ({ id })),
        },
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async listUserChats(userId: string) {
    return prisma.chat.findMany({
      where: {
        userIds: { has: userId },
      },
      include: {
        users: {
          include: { profile: true },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createMessage(
    chatId: string,
    senderId: string,
    content: string,
    type = 'text',
    parentId?: string,
    fileUrl?: string,
    fileName?: string,
    fileSize?: number,
  ) {
    return prisma.message.create({
      data: {
        chatId,
        senderId,
        content,
        type,
        ...(parentId && { parentId }),
        fileUrl,
        fileName,
        fileSize,
        status: 'sent',
      },
      include: {
        sender: {
          include: { profile: true },
        },
        parent: true,
        reactions: true,
      },
    });
  }

  async findMessageById(messageId: string) {
    return prisma.message.findUnique({
      where: { id: messageId },
      include: {
        reactions: true,
      },
    });
  }

  async updateMessageContent(messageId: string, content: string) {
    return prisma.message.update({
      where: { id: messageId },
      data: {
        content,
        isEdited: true,
      },
      include: {
        sender: {
          include: { profile: true },
        },
        parent: true,
        reactions: true,
      },
    });
  }

  async softDeleteMessage(messageId: string) {
    return prisma.message.update({
      where: { id: messageId },
      data: {
        content: 'This message was deleted',
        isDeleted: true,
      },
      include: {
        sender: {
          include: { profile: true },
        },
        parent: true,
        reactions: true,
      },
    });
  }

  async addReaction(messageId: string, userId: string, reaction: string) {
    return prisma.messageReaction.upsert({
      where: {
        messageId_userId: { messageId, userId },
      },
      update: { reaction },
      create: { messageId, userId, reaction },
    });
  }

  async removeReaction(messageId: string, userId: string) {
    return prisma.messageReaction.delete({
      where: {
        messageId_userId: { messageId, userId },
      },
    });
  }

  async getChatMessages(chatId: string, take = 50, beforeMessageId?: string) {
    return prisma.message.findMany({
      where: {
        chatId,
        ...(beforeMessageId && {
          id: { not: beforeMessageId },
          createdAt: {
            lt: (await prisma.message.findUnique({ where: { id: beforeMessageId } }))?.createdAt,
          },
        }),
      },
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        sender: {
          include: { profile: true },
        },
        parent: {
          include: {
            sender: {
              include: { profile: true },
            },
          },
        },
        reactions: {
          include: {
            user: {
              include: { profile: true },
            },
          },
        },
      },
    });
  }

  async updateMessageStatuses(chatId: string, currentUserId: string, status: string) {
    return prisma.message.updateMany({
      where: {
        chatId,
        senderId: { not: currentUserId },
        status: { not: status },
      },
      data: {
        status,
      },
    });
  }

  async createGroupChat(
    memberIds: string[],
    adminIds: string[],
    name: string,
    description?: string,
    avatarUrl?: string,
  ) {
    return prisma.chat.create({
      data: {
        isGroup: true,
        name,
        description,
        avatarUrl,
        adminIds,
        userIds: memberIds,
        users: {
          connect: memberIds.map((id) => ({ id })),
        },
        settings: { adminsOnly: false },
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async updateGroupDetails(
    chatId: string,
    data: { name?: string; description?: string; avatarUrl?: string; settings?: unknown },
  ) {
    return prisma.chat.update({
      where: { id: chatId },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
        ...(data.settings !== undefined && { settings: data.settings }),
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async addGroupMembers(chatId: string, memberIds: string[]) {
    return prisma.chat.update({
      where: { id: chatId },
      data: {
        userIds: {
          push: memberIds,
        },
        users: {
          connect: memberIds.map((id) => ({ id })),
        },
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async removeGroupMember(chatId: string, memberId: string) {
    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return null;

    const newUserIds = chat.userIds.filter((id) => id !== memberId);
    const newAdminIds = chat.adminIds.filter((id) => id !== memberId);

    return prisma.chat.update({
      where: { id: chatId },
      data: {
        userIds: newUserIds,
        adminIds: newAdminIds,
        users: {
          disconnect: { id: memberId },
        },
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async toggleAdminRole(chatId: string, memberId: string) {
    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return null;

    const isAdmin = chat.adminIds.includes(memberId);
    const newAdminIds = isAdmin
      ? chat.adminIds.filter((id) => id !== memberId)
      : [...chat.adminIds, memberId];

    return prisma.chat.update({
      where: { id: chatId },
      data: {
        adminIds: newAdminIds,
      },
      include: {
        users: {
          include: { profile: true },
        },
      },
    });
  }

  async archiveConversation(chatId: string, userId: string) {
    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return null;
    if (chat.archivedByUserIds.includes(userId)) return chat;
    return prisma.chat.update({
      where: { id: chatId },
      data: {
        archivedByUserIds: {
          push: userId,
        },
      },
      include: {
        users: { include: { profile: true } },
      },
    });
  }

  async unarchiveConversation(chatId: string, userId: string) {
    const chat = await prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat) return null;
    const newArchived = chat.archivedByUserIds.filter((id) => id !== userId);
    return prisma.chat.update({
      where: { id: chatId },
      data: {
        archivedByUserIds: newArchived,
      },
      include: {
        users: { include: { profile: true } },
      },
    });
  }

  async searchMessages(
    userId: string,
    filters: { q: string; chatId?: string; senderId?: string; type?: string },
  ) {
    const whereClause: any = {
      chat: {
        userIds: { has: userId },
      },
      content: {
        contains: filters.q,
        mode: 'insensitive',
      },
    };

    if (filters.chatId) {
      whereClause.chatId = filters.chatId;
    }
    if (filters.senderId) {
      whereClause.senderId = filters.senderId;
    }
    if (filters.type) {
      whereClause.type = filters.type;
    }

    return prisma.message.findMany({
      where: whereClause,
      include: {
        sender: { include: { profile: true } },
        chat: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}

export const chatRepository = new ChatRepository();
