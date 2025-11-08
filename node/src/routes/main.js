const express = require('express');
const router = express.Router();
const ResponseUtil = require('../utils/response');

// Web routes (serve HTML pages)
// GET /dashboard - Main dashboard page
router.get('/dashboard', async (req, res) => {
  try {
    const { services, config } = req;
    const plugins = services.plugin.getAllPlugins();

    res.render('dashboard', {
      title: 'Dashboard',
      config: config.getConfig(),
      plugins: plugins,
      layout: 'main'
    });
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// API routes
// GET /api/ - Get system status and overview
router.get('/', async (req, res) => {
  try {
    const { services } = req;
    const systemStatus = services.main.getSystemStatus();
    ResponseUtil.success(res, systemStatus);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/page - Get main dashboard page
router.get('/page', (req, res) => {
  try {
    const { config } = req;

    res.render('inky', {
      title: config.getConfig('name') || 'InkyPi',
      config: config.getConfig(),
      plugins: config.getPlugins(),
      layout: 'inky'
    });
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/status - Get current display status
router.get('/status', (req, res) => {
  try {
    const { services } = req;
    const status = services.main.getStatus();
    ResponseUtil.success(res, status);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/refresh - Trigger manual refresh
router.post('/refresh', async (req, res) => {
  try {
    const { services } = req;
    const result = await services.main.triggerRefresh();
    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/display/refresh - Trigger display refresh (used by dashboard)
router.post('/display/refresh', async (req, res) => {
  try {
    const { services } = req;
    const result = await services.main.triggerDisplayRefresh();
    ResponseUtil.success(res, result);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/display/test-image - Test displaying an image (proof of concept)
router.post('/display/test-image', async (req, res) => {
  try {
    const { services } = req;
    const { imagePath, displayType, orientation, width, height } = req.body;

    const result = await services.main.testImageDisplay(imagePath, {
      displayType,
      orientation,
      width,
      height
    });

    ResponseUtil.success(res, result);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

module.exports = router;