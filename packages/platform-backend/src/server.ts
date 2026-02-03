/**
 * Zigma Platform Backend Server
 */

import express from 'express';
import type { Express } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import config from './config.js';
import { testMoltbookConnection } from './moltbook/client.js';
import { initDatabase } from './database/client.js';
import agentRoutes from './agents/routes.js';
import walletRoutes from './wallets/routes.js';
import skillRoutes from './skills/routes.js';
import activityRoutes from './api/activity.js';
import leaderboardRoutes from './api/leaderboard.js';
import signalsRoutes from './api/signals.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files (landing page, skills.md)
app.use(express.static(path.join(__dirname, '../public')));

// Initialize database
initDatabase();

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// Test Moltbook connection
app.get('/test/moltbook', async (req, res) => {
  const success = await testMoltbookConnection();
  res.json({
    success,
    message: success ? 'Moltbook connection successful' : 'Moltbook connection failed',
  });
});

// Serve SKILLS.md from root
app.get('/skills.md', (req, res) => {
  res.sendFile(path.join(__dirname, '../../SKILLS.md'));
});

// API Routes
app.use('/api/agents', agentRoutes);
app.use('/api/wallets', walletRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/signals', signalsRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Start server
const PORT = parseInt(config.PORT);

const server = app.listen(PORT, () => {
  console.log('');
  console.log('🚀 Zigma Platform Backend');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${config.NODE_ENV}`);
  console.log(`🔗 Zigma API: ${config.ZIGMA_API_URL}`);
  console.log(`📱 Moltbook: ${config.MOLTBOOK_PROFILE_URL || 'Not configured'}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
  
  // Test Moltbook connection on startup
  testMoltbookConnection();
});

// Initialize WebSocket for activity feed
import { initActivityWebSocket } from './websocket/activity.js';
initActivityWebSocket(server);

// Start autonomous skill execution
import { startAutonomousExecution } from './scheduler/autonomous-executor.js';
startAutonomousExecution();

export default app;
