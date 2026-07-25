import { Request, Response, NextFunction } from 'express';
import { AppError } from '@chatsphere/utils';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  let statusCode = 500;
  let message = 'Internal server error';
  let isOperational = false;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
  }

  // Log error
  if (isOperational) {
    logger.warn(`Operational Error: [${req.method}] ${req.path} - ${message}`);
  } else {
    logger.error(`System Error: [${req.method}] ${req.path} - ${err.stack || err.message}`);
  }

  res.status(statusCode).json({
    status: 'error',
    message,
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
