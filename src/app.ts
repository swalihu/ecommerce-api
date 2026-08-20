import type { Application } from 'express';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { loadEnv, type EnvConfig } from './config/env';
import { logger } from './config/logger';
import { notFound, errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import productRoutes from './routes/productRoutes';
import categoryRoutes from './routes/categoryRoutes';
import cartRoutes from './routes/cartRoutes';
import orderRoutes from './routes/orderRoutes';
import { apiLimiter, authLimiter } from './middleware/rateLimit';

/**
 * Create the Express application.
 *
 * The app is assembled here but never listens, so it can be imported and
 * tested without opening a port. Required configuration is validated when
 * `createApp` is invoked (or when an explicit `env` is supplied).
 */
export function createApp(opts: { env?: EnvConfig } = {}): Application {
  const env = opts.env ?? loadEnv();
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  app.use(apiLimiter);

  app.use((req, _res, next) => {
    logger.debug({ method: req.method, url: req.url }, 'request');
    next();
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ecommerce-api', env: env.NODE_ENV });
  });

  app.use('/auth', authLimiter, authRoutes);
  app.use('/products', apiLimiter, productRoutes);
  app.use('/categories', apiLimiter, categoryRoutes);
  app.use('/cart', apiLimiter, cartRoutes);
  app.use('/orders', apiLimiter, orderRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
