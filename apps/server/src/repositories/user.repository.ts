import { prisma } from '../config/prisma.js';

export class UserRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });
  }

  async findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: { profile: true },
    });
  }

  async createUser(
    email: string,
    passwordHash: string,
    displayName: string,
    verificationCode: string,
  ) {
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        verificationCode,
      },
    });

    const profile = await prisma.profile.create({
      data: {
        userId: user.id,
        displayName,
      },
    });

    return {
      ...user,
      profile,
    };
  }

  async verifyUser(id: string) {
    return prisma.user.update({
      where: { id },
      data: {
        isVerified: true,
        verificationCode: null,
      },
    });
  }

  async updateResetPassword(id: string, token: string | null, expiresAt: Date | null) {
    return prisma.user.update({
      where: { id },
      data: {
        resetPasswordToken: token,
        resetPasswordExpiresAt: expiresAt,
      },
    });
  }

  async findByResetToken(token: string) {
    return prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpiresAt: {
          gt: new Date(),
        },
      },
    });
  }

  async updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({
      where: { id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpiresAt: null,
      },
    });
  }

  async createDeviceSession(userId: string, userAgent: string, ipAddress: string) {
    return prisma.device.create({
      data: {
        userId,
        userAgent,
        ipAddress,
      },
    });
  }

  async findDeviceSession(id: string) {
    return prisma.device.findUnique({
      where: { id },
    });
  }

  async listDeviceSessions(userId: string) {
    return prisma.device.findMany({
      where: { userId },
      orderBy: { lastActiveAt: 'desc' },
    });
  }

  async deleteDeviceSession(id: string) {
    return prisma.device.delete({
      where: { id },
    });
  }

  async createRefreshToken(userId: string, deviceId: string, token: string, expiresAt: Date) {
    return prisma.refreshToken.create({
      data: {
        token,
        userId,
        deviceId,
        expiresAt,
      },
    });
  }

  async findRefreshToken(token: string) {
    return prisma.refreshToken.findUnique({
      where: { token },
      include: { device: true },
    });
  }

  async deleteRefreshToken(token: string) {
    return prisma.refreshToken.delete({
      where: { token },
    });
  }

  async deleteRefreshTokensForDevice(deviceId: string) {
    return prisma.refreshToken.deleteMany({
      where: { deviceId },
    });
  }

  async logAudit(userId: string | null, action: string, ipAddress: string, userAgent: string) {
    return prisma.auditLog.create({
      data: {
        userId: userId || undefined,
        action,
        ipAddress,
        userAgent,
      },
    });
  }
}

export const userRepository = new UserRepository();
