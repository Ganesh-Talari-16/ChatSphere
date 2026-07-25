import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service.js';
import { userRepository } from '../repositories/user.repository.js';
import { BadRequestError } from '@chatsphere/utils';

export const getProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const user = await userRepository.findById(req.user.id);
    res.status(200).json({
      status: 'success',
      data: user?.profile,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { displayName, about, privacySettings } = req.body;
    const profile = await userService.updateProfile(req.user.id, {
      displayName,
      about,
      privacySettings,
    });

    res.status(200).json({
      status: 'success',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const updatePresence = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { status } = req.body;
    const profile = await userService.updatePresence(req.user.id, status);

    res.status(200).json({
      status: 'success',
      data: {
        onlineStatus: profile.onlineStatus,
        lastSeen: profile.lastSeen,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadAvatar = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    if (!req.file) {
      throw new BadRequestError('No avatar file provided');
    }

    const avatarUrl = `/uploads/${req.file.filename}`;
    const profile = await userService.updateProfile(req.user.id, { avatarUrl });

    res.status(200).json({
      status: 'success',
      data: profile,
    });
  } catch (error) {
    next(error);
  }
};

export const searchUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { q } = req.query;
    const users = await userService.searchUsers(String(q || ''), req.user.id);

    res.status(200).json({
      status: 'success',
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { userId } = req.params;
    await userService.blockUser(req.user.id, userId);

    res.status(200).json({
      status: 'success',
      message: 'User blocked successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const unblockUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { userId } = req.params;
    await userService.unblockUser(req.user.id, userId);

    res.status(200).json({
      status: 'success',
      message: 'User unblocked successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getBlockedUsers = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const users = await userService.getBlockedUsers(req.user.id);

    res.status(200).json({
      status: 'success',
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

export const muteUser = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { userId } = req.params;
    await userService.muteUser(req.user.id, userId);

    res.status(200).json({
      status: 'success',
      message: 'User notifications muted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const unmuteUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { userId } = req.params;
    await userService.unmuteUser(req.user.id, userId);

    res.status(200).json({
      status: 'success',
      message: 'User notifications unmuted successfully',
    });
  } catch (error) {
    next(error);
  }
};
