import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/auth.validator.js';
import { BadRequestError } from '@chatsphere/utils';

const getClientInfo = (req: Request) => {
  const ipAddress =
    (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';
  return { ipAddress, userAgent };
};

const setRefreshTokenCookie = (res: Response, token: string) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = registerSchema.safeParse(req.body);
    if (!validated.success) {
      throw new BadRequestError(validated.error.errors[0].message);
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.register(
      validated.data.email,
      validated.data.password,
      validated.data.displayName,
      ipAddress,
      userAgent,
    );

    res.status(201).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validated = loginSchema.safeParse(req.body);
    if (!validated.success) {
      throw new BadRequestError(validated.error.errors[0].message);
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.login(
      validated.data.email,
      validated.data.password,
      ipAddress,
      userAgent,
    );

    setRefreshTokenCookie(res, result.refreshToken);

    res.status(200).json({
      status: 'success',
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const validated = verifyEmailSchema.safeParse(req.body);
    if (!validated.success) {
      throw new BadRequestError(validated.error.errors[0].message);
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.verifyEmail(
      validated.data.email,
      validated.data.code,
      ipAddress,
      userAgent,
    );

    res.status(200).json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const validated = forgotPasswordSchema.safeParse(req.body);
    if (!validated.success) {
      throw new BadRequestError(validated.error.errors[0].message);
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.forgotPassword(validated.data.email, ipAddress, userAgent);

    res.status(200).json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { token } = req.query;
    if (!token || typeof token !== 'string') {
      throw new BadRequestError('Reset token is required');
    }

    const validated = resetPasswordSchema.safeParse(req.body);
    if (!validated.success) {
      throw new BadRequestError(validated.error.errors[0].message);
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.resetPassword(
      token,
      validated.data.password,
      ipAddress,
      userAgent,
    );

    res.status(200).json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      throw new BadRequestError('Refresh token is required');
    }

    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.refreshToken(token, ipAddress, userAgent);

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.cookies.refreshToken;
    const { ipAddress, userAgent } = getClientInfo(req);

    if (token) {
      await authService.logout(token, ipAddress, userAgent);
    }

    res.clearCookie('refreshToken');
    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }

    const result = await authService.getSessions(req.user.id);
    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const revokeSession = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      throw new BadRequestError('User context missing');
    }

    const { id } = req.params;
    const { ipAddress, userAgent } = getClientInfo(req);
    const result = await authService.revokeSession(req.user.id, id, ipAddress, userAgent);

    res.status(200).json({
      status: 'success',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};
