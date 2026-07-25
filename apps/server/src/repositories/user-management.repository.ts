import { prisma } from '../config/prisma.js';

export class UserManagementRepository {
  async updateProfile(
    userId: string,
    data: { displayName?: string; about?: string; avatarUrl?: string; privacySettings?: unknown },
  ) {
    return prisma.profile.update({
      where: { userId },
      data: {
        ...(data.displayName !== undefined && { displayName: data.displayName }),
        ...(data.about !== undefined && { about: data.about }),
        ...(data.avatarUrl !== undefined && { avatarUrl: data.avatarUrl }),
        ...(data.privacySettings !== undefined && { privacySettings: data.privacySettings }),
      },
    });
  }

  async updatePresence(userId: string, onlineStatus: string) {
    return prisma.profile.update({
      where: { userId },
      data: {
        onlineStatus,
        lastSeen: new Date(),
      },
    });
  }

  async searchUsers(query: string, currentUserId: string) {
    return prisma.user.findMany({
      where: {
        id: { not: currentUserId },
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          {
            profile: {
              displayName: { contains: query, mode: 'insensitive' },
            },
          },
        ],
      },
      include: { profile: true },
      take: 20,
    });
  }

  async blockUser(blockerId: string, blockedId: string) {
    return prisma.block.create({
      data: {
        blockerId,
        blockedId,
      },
    });
  }

  async unblockUser(blockerId: string, blockedId: string) {
    return prisma.block.deleteMany({
      where: {
        blockerId,
        blockedId,
      },
    });
  }

  async isBlocked(userAId: string, userBId: string): Promise<boolean> {
    const block = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: userAId, blockedId: userBId },
          { blockerId: userBId, blockedId: userAId },
        ],
      },
    });
    return !!block;
  }

  async listBlockedUsers(userId: string) {
    return prisma.block.findMany({
      where: { blockerId: userId },
      include: {
        blocked: {
          include: { profile: true },
        },
      },
    });
  }

  async muteUser(userId: string, mutedUserId: string) {
    return prisma.mute.create({
      data: {
        userId,
        mutedUserId,
      },
    });
  }

  async unmuteUser(userId: string, mutedUserId: string) {
    return prisma.mute.deleteMany({
      where: {
        userId,
        mutedUserId,
      },
    });
  }

  async isMuted(userId: string, mutedUserId: string): Promise<boolean> {
    const mute = await prisma.mute.findFirst({
      where: {
        userId,
        mutedUserId,
      },
    });
    return !!mute;
  }

  async listMutedUsers(userId: string) {
    return prisma.mute.findMany({
      where: { userId },
    });
  }
}

export const userManagementRepository = new UserManagementRepository();
