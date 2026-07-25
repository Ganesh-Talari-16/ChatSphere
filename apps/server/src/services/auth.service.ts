import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { userRepository } from '../repositories/user.repository.js';
import { prisma } from '../config/prisma.js';
import { emailService } from './email.service.js';
import { env } from '../config/env.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '@chatsphere/utils';

export interface TokenPayload {
  userId: string;
}

export interface RefreshTokenPayload {
  userId: string;
  deviceId: string;
}

export class AuthService {
  private generateAccessToken(userId: string): string {
    return jwt.sign({ userId }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
  }

  private generateRefreshToken(userId: string, deviceId: string): string {
    return jwt.sign({ userId, deviceId }, env.JWT_REFRESH_SECRET, {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
  }

  async register(
    email: string,
    passwordHashRaw: string,
    displayName: string,
    ipAddress: string,
    userAgent: string,
  ) {
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const passwordHash = await bcrypt.hash(passwordHashRaw, 10);
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

    const user = await userRepository.createUser(
      email,
      passwordHash,
      displayName,
      verificationCode,
    );

    // Send email code
    await emailService.sendVerificationCode(email, verificationCode);
    await userRepository.logAudit(user.id, 'REGISTER', ipAddress, userAgent);

    return {
      id: user.id,
      email: user.email,
      isVerified: user.isVerified,
      profile: user.profile,
      devCode: !env.SMTP_USER || !env.SMTP_PASS ? verificationCode : undefined,
    };
  }

  async login(email: string, passwordHashRaw: string, ipAddress: string, userAgent: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      await userRepository.logAudit(null, 'LOGIN_FAILURE', ipAddress, userAgent);
      throw new UnauthorizedError('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(passwordHashRaw, user.passwordHash);
    if (!isMatch) {
      await userRepository.logAudit(user.id, 'LOGIN_FAILURE', ipAddress, userAgent);
      throw new UnauthorizedError('Invalid credentials');
    }

    if (!user.isVerified) {
      throw new UnauthorizedError('Please verify your email address before logging in');
    }

    // Register active device session
    const device = await userRepository.createDeviceSession(user.id, userAgent, ipAddress);

    // Generate tokens
    const accessToken = this.generateAccessToken(user.id);
    const refreshTokenVal = this.generateRefreshToken(user.id, device.id);

    // Save refresh token record
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days matching standard JWT expire
    await userRepository.createRefreshToken(user.id, device.id, refreshTokenVal, expiresAt);

    await userRepository.logAudit(user.id, 'LOGIN_SUCCESS', ipAddress, userAgent);

    return {
      accessToken,
      refreshToken: refreshTokenVal,
      user: {
        id: user.id,
        email: user.email,
        isVerified: user.isVerified,
        profile: user.profile,
      },
    };
  }

  async verifyEmail(email: string, code: string, ipAddress: string, userAgent: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (user.isVerified) {
      throw new BadRequestError('Email already verified');
    }

    if (user.verificationCode !== code) {
      throw new BadRequestError('Invalid verification code');
    }

    await userRepository.verifyUser(user.id);
    await userRepository.logAudit(user.id, 'EMAIL_VERIFIED', ipAddress, userAgent);

    return { success: true, message: 'Email verified successfully' };
  }

  async forgotPassword(email: string, ipAddress: string, userAgent: string) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      // Security best practice: don't reveal user existence
      return { success: true, message: 'If email exists, recovery link has been sent' };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    await userRepository.updateResetPassword(user.id, token, expiresAt);
    await emailService.sendPasswordResetLink(email, token);
    await userRepository.logAudit(user.id, 'FORGOT_PASSWORD_REQUEST', ipAddress, userAgent);

    return { success: true, message: 'If email exists, recovery link has been sent' };
  }

  async resetPassword(
    token: string,
    passwordHashRaw: string,
    ipAddress: string,
    userAgent: string,
  ) {
    const user = await userRepository.findByResetToken(token);
    if (!user) {
      throw new BadRequestError('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(passwordHashRaw, 10);
    await userRepository.updatePassword(user.id, passwordHash);
    await userRepository.logAudit(user.id, 'PASSWORD_RESET_SUCCESS', ipAddress, userAgent);

    return { success: true, message: 'Password has been reset successfully' };
  }

  async refreshToken(tokenVal: string, _ipAddress: string, _userAgent: string) {
    try {
      const decoded = jwt.verify(tokenVal, env.JWT_REFRESH_SECRET) as RefreshTokenPayload;
      const tokenRecord = await userRepository.findRefreshToken(tokenVal);

      if (!tokenRecord) {
        throw new UnauthorizedError('Session expired or revoked');
      }

      // Check if session has expired
      if (new Date() > tokenRecord.expiresAt) {
        await userRepository.deleteRefreshToken(tokenVal);
        throw new UnauthorizedError('Session expired');
      }

      // Update device active state
      await prisma.device.update({
        where: { id: tokenRecord.deviceId },
        data: { lastActiveAt: new Date() },
      });

      const newAccessToken = this.generateAccessToken(decoded.userId);
      return { accessToken: newAccessToken };
    } catch {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }

  async logout(tokenVal: string, ipAddress: string, userAgent: string) {
    const tokenRecord = await userRepository.findRefreshToken(tokenVal);
    if (tokenRecord) {
      await userRepository.deleteRefreshTokensForDevice(tokenRecord.deviceId);
      await userRepository.deleteDeviceSession(tokenRecord.deviceId);
      await userRepository.logAudit(tokenRecord.userId, 'LOGOUT', ipAddress, userAgent);
    }
    return { success: true };
  }

  async getSessions(userId: string) {
    return userRepository.listDeviceSessions(userId);
  }

  async revokeSession(userId: string, sessionId: string, ipAddress: string, userAgent: string) {
    const session = await userRepository.findDeviceSession(sessionId);
    if (!session || session.userId !== userId) {
      throw new NotFoundError('Session not found');
    }

    await userRepository.deleteDeviceSession(sessionId);
    await userRepository.logAudit(userId, 'SESSION_REVOKED', ipAddress, userAgent);

    return { success: true };
  }
}

export const authService = new AuthService();
