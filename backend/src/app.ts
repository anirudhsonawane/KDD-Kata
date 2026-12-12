import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { authRouter } from './auth.js';
import { errorHandler, notFound } from './http.js';
import type { UserStore } from './store.js';

export function createApp(options: { store: UserStore; jwtSecret: string; origin?: string }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({origin: options.origin ?? 'http://localhost:5173'}));
  app.use(express.json({limit:'32kb'}));
  app.use('/api/auth',authRouter(options.store,options.jwtSecret));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
