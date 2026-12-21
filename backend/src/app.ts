import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AppError } from './errors/AppError.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { router } from './routes/index.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use('/api', router);

app.use((_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Recurso no encontrado')));
app.use(errorHandler);
