import { Request, Response, NextFunction } from 'express';
import { HealthStatus } from '@chatsphere/types';
import os from 'os';

const getCpuUsage = () => {
  const cpus = os.cpus();
  let user = 0;
  let nice = 0;
  let sys = 0;
  let idle = 0;
  let irq = 0;
  for (const cpu of cpus) {
    user += cpu.times.user;
    nice += cpu.times.nice;
    sys += cpu.times.sys;
    idle += cpu.times.idle;
    irq += cpu.times.irq;
  }
  const total = user + nice + sys + idle + irq;
  return total > 0 ? ((user + sys) / total) * 100 : 0;
};

export const getHealth = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const memory = process.memoryUsage();

    const healthStatus: HealthStatus = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: 'unknown',
        redis: 'unknown',
        rabbitmq: 'unknown',
      },
      system: {
        cpuUsage: Math.round(getCpuUsage() * 100) / 100,
        memoryUsage: {
          heapTotal: memory.heapTotal,
          heapUsed: memory.heapUsed,
          rss: memory.rss,
        },
      },
    };

    res.status(200).json(healthStatus);
  } catch (error) {
    next(error);
  }
};
