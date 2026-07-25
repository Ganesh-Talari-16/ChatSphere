import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { userRepository } from '../repositories/user.repository.js';
import { UnauthorizedError } from '@chatsphere/utils';
import { TokenPayload } from '../services/auth.service.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
    }
  }
}

export const protect = async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
  try {
    let token: string | undefined;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new UnauthorizedError('Not authorized, no token provided');
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    const user = await userRepository.findById(decoded.userId);

    if (!user) {
      throw new UnauthorizedError('User not found or session invalid');
    }

    req.user = {
      id: user.id,
      email: user.email,
    };

    next();
  } catch {
    next(new UnauthorizedError('Not authorized, token validation failed'));
  }
};
