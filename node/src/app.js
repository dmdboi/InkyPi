const express = require('express');
const { engine } = require('express-handlebars');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');
require('dotenv').config();

// Import routes
const mainRoutes = require('./routes/main');
const settingsRoutes = require('./routes/settings');
const pluginRoutes = require('./routes/plugin');
const playlistRoutes = require('./routes/playlist');
const webPlaylistsRoutes = require('./routes/web/playlists');

// Import utilities
const logger = require('./utils/logger');
const { DEFAULTS, ROUTES, FILE_PATHS } = require('./config/constants');

// Import container
const container = require('./container');

const app = express();
const PORT = process.env.PORT || DEFAULTS.PORT;

// Initialize application
async function initializeApp() {
  try {
    await container.initialize();
    logger.info('Application initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize application:', error);
    process.exit(1);
  }
}

// Middleware setup
function setupMiddleware() {
  // CORS configuration
  app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

  // Security middleware
  app.use(helmet());

  // Logging middleware
  app.use(morgan('combined'));

  // Body parsing middleware
  app.use(bodyParser.json({ limit: DEFAULTS.REQUEST_LIMIT }));
  app.use(bodyParser.urlencoded({ extended: true, limit: DEFAULTS.REQUEST_LIMIT }));

  // Handlebars configuration
  app.engine('hbs', engine({
    defaultLayout: 'main',
    extname: 'hbs'
  }));
  app.set('view engine', 'hbs');
  app.set('views', FILE_PATHS.VIEWS_DIR);

  // Static file serving
  app.use('/static', express.static(path.join(__dirname, FILE_PATHS.PUBLIC_DIR)));
  app.use('/static', express.static(path.join(__dirname, FILE_PATHS.STATIC_DIR)));

  // Make services available to all routes via middleware
  app.use((req, res, next) => {
    req.container = container;
    req.config = container.getConfig();
    req.services = {
      main: container.getMainService(),
      settings: container.getSettingsService(),
      plugin: container.getPluginService()
    };
    next();
  });
}

// Route setup
function setupRoutes() {
  // Register routes with /api prefix for REST endpoints
  app.use(ROUTES.API_ROUTES.MAIN, mainRoutes);
  app.use(ROUTES.API_ROUTES.SETTINGS, settingsRoutes);
  app.use(ROUTES.API_ROUTES.PLUGINS, pluginRoutes);
  app.use(ROUTES.API_ROUTES.PLAYLISTS, playlistRoutes);

  // Web routes (serve HTML pages)
  app.use(ROUTES.WEB_ROUTES.DASHBOARD, mainRoutes);
  app.use(ROUTES.WEB_ROUTES.SETTINGS, settingsRoutes);
  app.use(ROUTES.WEB_ROUTES.PLUGINS, pluginRoutes);
  app.use('/playlists', webPlaylistsRoutes);

  // Legacy routes for backward compatibility
  app.use('/plugin', pluginRoutes);
  app.use('/playlist', playlistRoutes);
}

// Error handling middleware
function setupErrorHandling() {
  // General error handling middleware
  app.use((err, req, res, next) => {
    logger.error('Unhandled error:', err);

    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal server error';

    // Return JSON for API routes, HTML for web routes
    if (req.path.startsWith('/api')) {
      res.status(statusCode).json({
        success: false,
        error: message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
      });
    } else {
      res.status(statusCode).render('error', {
        title: 'Error',
        error: message,
        layout: 'main',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
      });
    }
  });

  // 404 handler
  app.use((req, res) => {
    if (req.path.startsWith('/api')) {
      res.status(404).json({ success: false, error: 'API endpoint not found' });
    } else {
      res.status(404).render('404', {
        title: 'Page Not Found',
        layout: 'main'
      });
    }
  });
}

// Start server
async function startServer() {
  await initializeApp();
  setupMiddleware();
  setupRoutes();
  setupErrorHandling();

  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`InkyPi Node.js server running on port ${PORT}`, {
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version
    });
  });
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the application
startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});

module.exports = app;