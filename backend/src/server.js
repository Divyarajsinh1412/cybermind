require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const logger = require('./utils/logger');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');

const app = express();
const server = http.createServer(app);

// WebSocket Server for Real-Time Alert Distribution
const wss = new WebSocketServer({ server, path: '/ws/alerts' });

wss.on('connection', (ws, req) => {
  logger.info(`[WebSocket] New client connected from ${req.socket.remoteAddress}`);

  ws.send(JSON.stringify({
    type: 'CONNECTION_ESTABLISHED',
    message: 'Connected to CyberMind Real-Time Alert Stream',
    timestamp: new Date().toISOString()
  }));

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      if (data.type === 'PING') {
        ws.send(JSON.stringify({ type: 'PONG', timestamp: new Date().toISOString() }));
      }
    } catch (e) {
      // Ignore invalid JSON ping
    }
  });

  ws.on('close', () => {
    logger.info('[WebSocket] Client disconnected');
  });
});

// Broadcast helper function accessible across controllers
const broadcastAlert = (payload) => {
  const message = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN
      client.send(message);
    }
  });
};

app.locals.broadcastAlert = broadcastAlert;

// Global Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-workstation-id', 'x-device-token']
}));

app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    platform: 'CyberMind - Intelligent Threat Detection, Monitoring and Prevention Platform',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API Routes Mount
app.use('/api/auth', authRoutes);

// Modular placeholders for remaining phases (mounted once controllers ready)
// Academic Guardian, Business Guardian, IT Console, Incidents, Prevention, Simulation
try {
  app.use('/api/academic', require('./routes/academicRoutes'));
} catch (e) {}

try {
  app.use('/api/business', require('./routes/businessRoutes'));
} catch (e) {}

try {
  app.use('/api/it-console', require('./routes/itConsoleRoutes'));
} catch (e) {}

try {
  app.use('/api/incidents', require('./routes/incidentRoutes'));
} catch (e) {}

try {
  app.use('/api/prevention', require('./routes/preventionRoutes'));
} catch (e) {}

try {
  app.use('/api/simulation', require('./routes/simulationRoutes'));
} catch (e) {}

try {
  app.use('/api/admin', require('./routes/adminRoutes'));
} catch (e) {}

try {
  app.use('/api/ptdl', require('./routes/ptdlRoutes'));
} catch (e) {}

try {
  app.use('/api/agent', require('./routes/agentRoutes'));
} catch (e) {}

// Serve Static Frontend Assets in Production / Render
const path = require('path');
const fs = require('fs');
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    // Pass API and WebSocket routes through
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
  logger.info(`[Production] Serving static frontend build from ${frontendDist}`);
}

// Central Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

if (require.main === module) {
  (async () => {
    // Auto-initialize SQLite database if running on a fresh deployment (e.g. Render)
    try {
      const { db } = require('./config/database');
      const hasUsers = await db.schema.hasTable('users');
      if (!hasUsers) {
        logger.info('🚀 [Render/Production] Database schema missing. Initializing database tables and seed data...');
        const initializeDatabase = require('../database/initDb');
        await initializeDatabase();
        logger.info('✅ [Render/Production] Database initialized successfully.');
      }
      const { ensureMonitoringSchema } = require('../database/migrate_monitoring');
      await ensureMonitoringSchema();
      logger.info('✅ [Academic Guardian] Workstation monitoring schema verified.');
    } catch (dbInitErr) {
      logger.warn(`Database check note: ${dbInitErr.message}`);
    }

    server.listen(PORT, HOST, () => {
      logger.info(`=======================================================`);
      logger.info(`🛡️  CYBERMIND SECURITY PLATFORM BACKEND STARTED`);
      logger.info(`📡 Server running on http://${HOST}:${PORT}`);
      logger.info(`🔔 WebSocket Alert Stream on ws://${HOST}:${PORT}/ws/alerts`);
      logger.info(`=======================================================`);

      // Periodic workstation offline detection sweep (25s heartbeat timeout)
      const { markStaleWorkstationsOffline } = require('./controllers/agentController');
      const sweepTimer = setInterval(() => {
        markStaleWorkstationsOffline(25).catch(() => {});
      }, 10 * 1000);
      if (typeof sweepTimer.unref === 'function') sweepTimer.unref();
    });
  })();
}

module.exports = { app, server, broadcastAlert };

