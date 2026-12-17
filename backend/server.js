const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const db = require('./database');
const authRouter = require('./routes/auth');
const problemsRouter = require('./routes/problems');
const solutionsRouter = require('./routes/solutions');
const alertsRouter = require('./routes/alerts');
const statsRouter = require('./routes/stats');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// API Routes
app.use('/api/problems', problemsRouter);
app.use('/api/auth', authRouter);
app.use('/api/solutions', solutionsRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/stats', statsRouter);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    project: 'SocioSolve System (S3)',
    teamId: 'GI2026030',
    authors: ['Ayush Singh (2503601530045)', 'Hariom Jee Rai (2503601530059)'],
    database: db.getStatus(),
    timestamp: new Date().toISOString()
  });
});

// Serve frontend build if available
const frontendDist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  // Catch-all fallback for SPA in Express 5
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(frontendDist, 'index.html'));
    }
    next();
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      message: 'Welcome to SocioSolve System (S3) Backend API',
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        stats: '/api/stats',
        problems: '/api/problems',
        solutions: '/api/solutions',
        alerts: '/api/alerts',
        dbStatus: '/api/stats/db-status'
      }
    });
  });
}

// Start Server and Initialize Database
async function start() {
  try {
    await db.setupDatabase();
    app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(`🚀 SocioSolve System (S3) Fullstack App running!`);
      console.log(`🌐 Website URL:  http://localhost:${PORT}`);
      console.log(`📡 API Health:   http://localhost:${PORT}/api/health`);
      console.log(`📊 DB Inspector: http://localhost:${PORT}/api/stats/db-status`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
  }
}

start();
