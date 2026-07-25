import { userManagementRepository } from '../repositories/user-management.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { BadRequestError, NotFoundError } from '@chatsphere/utils';

export class UserService {
  async updateProfile(
    userId: string,
    data: { displayName?: string; about?: string; avatarUrl?: string; privacySettings?: unknown },
  ) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return userManagementRepository.updateProfile(userId, data);
  }

  async updatePresence(userId: string, status: string) {
    const allowed = ['online', 'offline', 'away', 'dnd'];
    if (!allowed.includes(status)) {
      throw new BadRequestError('Invalid presence status');
    }
    return userManagementRepository.updatePresence(userId, status);
  }

  async searchUsers(query: string, currentUserId: string) {
    if (!query || query.trim().length === 0) {
      return [];
    }

    const matchedUsers = await userManagementRepository.searchUsers(query, currentUserId);

    const filtered: {
      id: string;
      email: string;
      profile: {
        displayName: string;
        avatarUrl: string | null;
      } | null;
    }[] = [];
    for (const u of matchedUsers) {
      const blocked = await userManagementRepository.isBlocked(currentUserId, u.id);
      if (!blocked) {
        filtered.push({
          id: u.id,
          email: u.email,
          profile: u.profile
            ? {
                displayName: u.profile.displayName,
                avatarUrl: u.profile.avatarUrl,
              }
            : null,
        });
      }
    }
    return filtered;
  }

  async blockUser(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new BadRequestError('You cannot block yourself');
    }

    const targetUser = await userRepository.findById(blockedId);
    if (!targetUser) {
      throw new NotFoundError('Target user not found');
    }

    const isAlreadyBlocked = await userManagementRepository.isBlocked(blockerId, blockedId);
    if (isAlreadyBlocked) {
      throw new BadRequestError('User is already blocked');
    }

    await userManagementRepository.unmuteUser(blockerId, blockedId);

    return userManagementRepository.blockUser(blockerId, blockedId);
  }

  async unblockUser(blockerId: string, blockedId: string) {
    return userManagementRepository.unblockUser(blockerId, blockedId);
  }

  async getBlockedUsers(userId: string) {
    const list = await userManagementRepository.listBlockedUsers(userId);
    return list.map((item) => ({
      id: item.blocked.id,
      email: item.blocked.email,
      profile: item.blocked.profile,
      blockedAt: item.createdAt,
    }));
  }

  async muteUser(userId: string, mutedUserId: string) {
    if (userId === mutedUserId) {
      throw new BadRequestError('You cannot mute yourself');
    }

    const isBlocked = await userManagementRepository.isBlocked(userId, mutedUserId);
    if (isBlocked) {
      throw new BadRequestError('Cannot mute a blocked user');
    }

    const isAlreadyMuted = await userManagementRepository.isMuted(userId, mutedUserId);
    if (isAlreadyMuted) {
      throw new BadRequestError('User is already muted');
    }

    return userManagementRepository.muteUser(userId, mutedUserId);
  }

  async unmuteUser(userId: string, mutedUserId: string) {
    return userManagementRepository.unmuteUser(userId, mutedUserId);
  }
}

export const userService = new UserService();
