import http from 'http';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import apiRoutes from './routes/api.js';
import { webhook } from './controllers/paymentController.js';
import { attachCallServer } from './services/callServer.js';
import { verifyAccess } from './utils/tokens.js';
import User from './models/User.js';
import Interview from './models/Interview.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Razorpay webhook needs the raw body for signature verification; mounted before express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), webhook);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => res.json({ success: true, status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

await connectDB();
const server = http.createServer(app);
attachCallServer(server, {
  origin: env.clientUrl,
  authenticate: async (token) => {
    const user = await User.findById(verifyAccess(token).sub).select('name isActive');
    return user?.isActive ? { _id: user._id, name: user.name } : null;
  },
  loadInterview: async (id) => {
    if (!/^[a-f\d]{24}$/i.test(id)) return null;
    const iv = await Interview.findById(id).populate('job', 'title').lean();
    return iv && { ...iv, title: iv.job?.title };
  },
});
server.listen(env.port, () => console.log(`HireFlow API listening on :${env.port}`));
