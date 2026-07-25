import express from 'express';
import {
  getChats,
  createChat,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  toggleReaction,
  createGroup,
  updateGroup,
  addMembers,
  removeMember,
  toggleAdmin,
  uploadAttachment,
  archiveChat,
  unarchiveChat,
  searchMessages,
} from '../controllers/chat.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { uploadAttachmentMiddleware } from '../middleware/fileUpload.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getChats);
router.post('/', createChat);
router.get('/:chatId/messages', getMessages);
router.post('/messages', sendMessage);
router.put('/messages/:messageId', editMessage);
router.delete('/messages/:messageId', deleteMessage);
router.post('/messages/:messageId/react', toggleReaction);

// Attachment upload route
router.post('/messages/upload', uploadAttachmentMiddleware, uploadAttachment);

// Global and conversation specific message search route
router.get('/search/messages', searchMessages);

// Archiving routes
router.post('/:chatId/archive', archiveChat);
router.post('/:chatId/unarchive', unarchiveChat);

// Group administration routes
router.post('/groups', createGroup);
router.put('/groups/:chatId', updateGroup);
router.post('/groups/:chatId/members', addMembers);
router.delete('/groups/:chatId/members/:memberId', removeMember);
router.patch('/groups/:chatId/admins/:memberId', toggleAdmin);

export default router;
