export interface HealthStatus {
  status: 'ok' | 'error';
  timestamp: string;
  uptime: number;
  services: {
    database: 'connected' | 'disconnected' | 'unknown';
    redis: 'connected' | 'disconnected' | 'unknown';
    rabbitmq: 'connected' | 'disconnected' | 'unknown';
  };
  system: {
    cpuUsage: number;
    memoryUsage: {
      heapTotal: number;
      heapUsed: number;
      rss: number;
    };
  };
}
