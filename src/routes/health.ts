import express, { Request, Response } from 'express';
import Redis from 'ioredis';
import logger, { healthLog } from '../utils/logger';

const router = express.Router();

// Health check dependencies
let redisClient: Redis | null = null;

// Initialize Redis client for health checks
const initHealthChecks = () => {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  
  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) return null;
        return Math.min(times * 100, 3000);
      },
    });

    redisClient.on('connect', () => {
      logger.info('Redis connected for health checks', { url: redisUrl });
    });

    redisClient.on('error', (err) => {
      logger.error('Redis error in health checks', { error: err.message });
    });
  } catch (error) {
    logger.warn('Redis not configured for health checks', { error });
  }
};

// Individual health check functions
const checkRedis = async (): Promise<{ status: 'healthy' | 'unhealthy'; message?: string; latency?: number }> => {
  if (!redisClient) {
    return { status: 'unhealthy', message: 'Redis client not initialized' };
  }

  try {
    const start = Date.now();
    await redisClient.ping();
    const latency = Date.now() - start;
    
    healthLog('redis', 'healthy', { latency });
    return { status: 'healthy', latency };
  } catch (error: any) {
    healthLog('redis', 'unhealthy', { error: error.message });
    return { status: 'unhealthy', message: error.message };
  }
};

const checkOpenAI = async (): Promise<{ status: 'healthy' | 'unhealthy'; message?: string }> => {
  const apiKey = process.env.OPENAI_API_KEY;
  
  if (!apiKey || apiKey.includes('your-key-here')) {
    return { status: 'unhealthy', message: 'OpenAI API key not configured' };
  }

  try {
    // Simple validation that key exists and has correct format
    if (apiKey.startsWith('sk-') && apiKey.length > 40) {
      healthLog('openai', 'healthy');
      return { status: 'healthy' };
    }
    
    return { status: 'unhealthy', message: 'Invalid API key format' };
  } catch (error: any) {
    healthLog('openai', 'unhealthy', { error: error.message });
    return { status: 'unhealthy', message: error.message };
  }
};

const checkTwilio = async (): Promise<{ status: 'healthy' | 'unhealthy'; message?: string }> => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  
  if (!accountSid || !authToken || accountSid.includes('XXXXXXX')) {
    return { status: 'unhealthy', message: 'Twilio credentials not configured' };
  }

  try {
    if (accountSid.startsWith('AC') && accountSid.length === 34) {
      healthLog('twilio', 'healthy');
      return { status: 'healthy' };
    }
    
    return { status: 'unhealthy', message: 'Invalid Twilio credentials format' };
  } catch (error: any) {
    healthLog('twilio', 'unhealthy', { error: error.message });
    return { status: 'unhealthy', message: error.message };
  }
};

// Liveness probe - simple check that service is running
router.get('/health/live', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Readiness probe - checks if service is ready to accept traffic
router.get('/health/ready', async (req: Request, res: Response) => {
  const checks = {
    redis: await checkRedis(),
    openai: await checkOpenAI(),
    twilio: await checkTwilio(),
  };

  const isReady = Object.values(checks).every((check) => check.status === 'healthy');
  const status = isReady ? 200 : 503;

  res.status(status).json({
    status: isReady ? 'ready' : 'not_ready',
    timestamp: new Date().toISOString(),
    checks,
  });
});

// Detailed health check endpoint
router.get('/health', async (req: Request, res: Response) => {
  const checks = {
    redis: await checkRedis(),
    openai: await checkOpenAI(),
    twilio: await checkTwilio(),
  };

  const isHealthy = Object.values(checks).every((check) => check.status === 'healthy');
  const status = isHealthy ? 200 : 503;

  res.status(status).json({
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    service: 'openai-realtime-sip',
    version: process.env.npm_package_version || '0.1.0',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    oid: '1.3.6.1.4.1.61026', // BrainSAIT OID
    checks,
    memory: {
      used: process.memoryUsage().heapUsed,
      total: process.memoryUsage().heapTotal,
      rss: process.memoryUsage().rss,
    },
  });
});

// Startup health check
router.get('/health/startup', async (req: Request, res: Response) => {
  const checks = {
    openai: await checkOpenAI(),
    twilio: await checkTwilio(),
  };

  const isStarted = Object.values(checks).every((check) => check.status === 'healthy');
  const status = isStarted ? 200 : 503;

  res.status(status).json({
    status: isStarted ? 'started' : 'not_started',
    timestamp: new Date().toISOString(),
    checks,
  });
});

// Initialize health checks
initHealthChecks();

export default router;
