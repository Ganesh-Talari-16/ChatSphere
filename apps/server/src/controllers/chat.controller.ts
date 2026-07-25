import { Request, Response, NextFunction } from 'express';
import { chatService } from '../services/chat.service.js';
import { BadRequestError } from '@chatsphere/utils';
import { validateFileSize } from '../middleware/fileUpload.middleware.js';
import { storageService } from '../services/storage.service.js';

export const getChats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const chats = await chatService.getChats(req.user.id);
    res.status(200).json({ status: 'success', data: chats });
  } catch (error) {
    next(error);
  }
};

export const createChat = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { targetUserId } = req.body;
    if (!targetUserId) {
      throw new BadRequestError('Target user ID is required');
    }
    const chat = await chatService.createOrGetPrivateChat(req.user.id, targetUserId);
    res.status(201).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId } = req.params;
    const { beforeMessageId } = req.query;
    const messages = await chatService.getMessages(
      chatId,
      req.user.id,
      beforeMessageId ? String(beforeMessageId) : undefined,
    );
    res.status(200).json({ status: 'success', data: messages });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId, content, type, parentId, fileUrl, fileName, fileSize } = req.body;
    if (!chatId || !content) {
      throw new BadRequestError('Chat ID and content are required');
    }
    const message = await chatService.sendMessage(
      chatId,
      req.user.id,
      content,
      type,
      parentId,
      fileUrl,
      fileName,
      fileSize,
    );
    res.status(201).json({ status: 'success', data: message });
  } catch (error) {
    next(error);
  }
};

export const editMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { messageId } = req.params;
    const { content } = req.body;
    if (!content) {
      throw new BadRequestError('Message content is required');
    }
    const message = await chatService.editMessage(messageId, req.user.id, content);
    res.status(200).json({ status: 'success', data: message });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { messageId } = req.params;
    const message = await chatService.deleteMessage(messageId, req.user.id);
    res.status(200).json({ status: 'success', data: message });
  } catch (error) {
    next(error);
  }
};

export const toggleReaction = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { messageId } = req.params;
    const { reaction } = req.body;
    if (!reaction) {
      throw new BadRequestError('Reaction emoji is required');
    }
    const result = await chatService.toggleReaction(messageId, req.user.id, reaction);
    res.status(200).json({ status: 'success', data: result });
  } catch (error) {
    next(error);
  }
};

export const createGroup = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { name, description, avatarUrl, memberIds } = req.body;
    if (!name) {
      throw new BadRequestError('Group name is required');
    }
    const chat = await chatService.createGroupChat(
      req.user.id,
      name,
      description,
      avatarUrl,
      memberIds,
    );
    res.status(201).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const updateGroup = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId } = req.params;
    const { name, description, avatarUrl, settings } = req.body;
    const chat = await chatService.updateGroupChat(req.user.id, chatId, {
      name,
      description,
      avatarUrl,
      settings,
    });
    res.status(200).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const addMembers = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId } = req.params;
    const { memberIds } = req.body;
    if (!memberIds || !Array.isArray(memberIds)) {
      throw new BadRequestError('Member IDs list is required');
    }
    const chat = await chatService.addGroupMembers(req.user.id, chatId, memberIds);
    res.status(200).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const removeMember = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId, memberId } = req.params;
    const chat = await chatService.removeGroupMember(req.user.id, chatId, memberId);
    res.status(200).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const toggleAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId, memberId } = req.params;
    const chat = await chatService.toggleAdminStatus(req.user.id, chatId, memberId);
    res.status(200).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const uploadAttachment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    if (!req.file) {
      throw new BadRequestError('No file attachment uploaded');
    }

    validateFileSize(req.file);
    const result = await storageService.uploadFile(req.file);

    res.status(200).json({
      status: 'success',
      data: {
        fileUrl: result.url,
        fileName: result.name,
        fileSize: result.size,
        fileType: req.file.mimetype,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const archiveChat = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId } = req.params;
    const chat = await chatService.archiveConversation(chatId, req.user.id);
    res.status(200).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const unarchiveChat = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { chatId } = req.params;
    const chat = await chatService.unarchiveConversation(chatId, req.user.id);
    res.status(200).json({ status: 'success', data: chat });
  } catch (error) {
    next(error);
  }
};

export const searchMessages = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }
    const { q, chatId, senderId, type } = req.query;
    if (!q) {
      throw new BadRequestError('Search query parameter q is required');
    }
    const messages = await chatService.searchMessages(req.user.id, {
      q: String(q),
      chatId: chatId ? String(chatId) : undefined,
      senderId: senderId ? String(senderId) : undefined,
      type: type ? String(type) : undefined,
    });
    res.status(200).json({ status: 'success', data: messages });
  } catch (error) {
    next(error);
  }
};
