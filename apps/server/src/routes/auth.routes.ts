import express from 'express';
import {
  register,
  login,
  verifyEmail,
  forgotPassword,
  resetPassword,
  refreshToken,
  logout,
  getSessions,
  revokeSession,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/verify-email', verifyEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/refresh-token', refreshToken);
router.post('/logout', logout);

router.get('/sessions', protect, getSessions);
router.delete('/sessions/:id', protect, revokeSession);

router.get('/oauth/google', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'OAuth Google initiation placeholder',
    redirectUrl: 'https://accounts.google.com/o/oauth2/v2/auth?...',
  });
});

router.get('/oauth/github', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'OAuth GitHub initiation placeholder',
    redirectUrl: 'https://github.com/login/oauth/authorize?...',
  });
});

export default router;
