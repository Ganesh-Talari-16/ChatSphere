import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import client from 'prom-client';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { getHealth } from './controllers/health.controller.js';
import { logger } from './utils/logger.js';
import authRouter from './routes/auth.routes.js';
import userRouter from './routes/user.routes.js';
import chatRouter from './routes/chat.routes.js';

const app = express();

client.collectDefaultMetrics();

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static upload directory
app.use('/uploads', express.static('public/uploads'));

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info(`[${req.method}] ${req.originalUrl} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

app.get('/metrics', async (_req: Request, res: Response) => {
  try {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
  } catch (err) {
    res.status(500).end(err as string | Error);
  }
});

const apiRouter = express.Router();
apiRouter.get('/health', getHealth);

app.use('/api/v1', apiRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/chats', chatRouter);

app.use((req: Request, res: Response) => {
  res.status(404).json({
    status: 'error',
    message: `Cannot ${req.method} ${req.path}`,
  });
});

app.use(errorHandler);

export { app };
export default app;
