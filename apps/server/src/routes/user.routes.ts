import express from 'express';
import {
  getProfile,
  updateProfile,
  updatePresence,
  uploadAvatar,
  searchUsers,
  blockUser,
  unblockUser,
  getBlockedUsers,
  muteUser,
  unmuteUser,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import uploadAvatarMiddleware from '../middleware/upload.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/me/profile', getProfile);
router.put('/me/profile', updateProfile);
router.patch('/me/status', updatePresence);
router.post('/me/avatar', uploadAvatarMiddleware.single('avatar'), uploadAvatar);

router.get('/search', searchUsers);

router.get('/block', getBlockedUsers);
router.post('/block/:userId', blockUser);
router.delete('/block/:userId', unblockUser);

router.post('/mute/:userId', muteUser);
router.delete('/mute/:userId', unmuteUser);

export default router;
