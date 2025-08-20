// backend/src/server.ts - Minimal version to fix route issues
import dotenv from 'dotenv';
// Load environment variables
dotenv.config();

// Debug environment variables right after loading
console.log('🔍 Environment loaded - JWT_SECRET exists:', !!process.env.JWT_SECRET);

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
//import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

import authRoutes from './routes/auth';
import eventsRoutes from './routes/events';
import usersRoutes from './routes/users';
import predictionsRoutes from './routes/predictions';
import leaderboardRoutes from './routes/leaderboard';
import friendsRoutes from './routes/friends';
dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

// Basic middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Add Prisma to request object
app.use((req: any, res, next) => {
  req.prisma = prisma;
  next();
});

// Routes
app.use('/api/auth', authRoutes);           // ← Make sure this line exists!
app.use('/api/events', eventsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/predictions', predictionsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/friends', friendsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    message: 'FightIQ API is running!'
  });
});

// Basic test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'API is working!', 
    timestamp: new Date().toISOString(),
    endpoints: [
      'GET /health - Health check',
      'GET /api/test - This endpoint',
      'GET /api/events - List events',
      'GET /api/events/test - Test events route',
      'POST /api/events - Create event'
    ]
  });
});

// Import and use events routes
try {
  const eventsRoutes = require('./routes/events').default;
  app.use('/api/events', eventsRoutes);
  console.log('✅ Events routes loaded');
} catch (error) {
  console.error('❌ Error loading events routes:', error);
}

// Simple error handler

app.use((error: any, req: any, res: any, next: any) => {
  console.error('❌ Server Error:', error);
  res.status(500).json({
    error: 'Internal Server Error',
    message: error.message
  });
});


// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    path: req.originalUrl 
  });
});

// Start server
async function startServer() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected');
    
    app.listen(PORT, () => {
      console.log(`🚀 FightIQ Server running on http://localhost:${PORT}`);
      console.log(`📊 Health: http://localhost:${PORT}/health`);
      console.log(`🧪 Test: http://localhost:${PORT}/api/test`);
      console.log(`🥊 Events: http://localhost:${PORT}/api/events`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
const shutdown = async () => {
  console.log('🛑 Shutting down server...');
  await prisma.$disconnect();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

startServer();