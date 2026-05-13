import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { initDB } from './db';
import authRoutes from './routes/auth';
import linkRoutes from './routes/links';
import redirectRoutes from './routes/redirect';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

initDB();

app.use('/api/auth', authRoutes);
app.use('/api/links', linkRoutes);
app.use('/', redirectRoutes);

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Big Pickle server running on http://localhost:${PORT}`);
});
