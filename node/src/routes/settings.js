const express = require('express');
const router = express.Router();
const ResponseUtil = require('../utils/response');

// Web routes (serve HTML pages)
// GET /settings - Settings management page
router.get('/', (req, res) => {
  try {
    const { config } = req;

    res.render('settings', {
      title: 'Settings',
      config: config.getConfig(),
      layout: 'inky'
    });
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// API routes
// GET /api/settings - Get all settings
router.get('/', (req, res) => {
  try {
    const { services } = req;
    const settings = services.settings.getSettings();
    ResponseUtil.success(res, settings);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/settings/page - Get settings management page
router.get('/page', (req, res) => {
  try {
    const { config, services } = req;
    const timezones = services.settings.getTimezones();

    res.render('settings', {
      title: 'Settings',
      deviceSettings: config.getConfig(),
      timezones: timezones,
      layout: 'inky'
    });
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/settings/timezones - Get available timezones
router.get('/timezones', (req, res) => {
  try {
    const { services } = req;
    const timezones = services.settings.getTimezones();
    ResponseUtil.success(res, timezones);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// PUT /api/settings - Update settings
router.put('/', (req, res) => {
  try {
    const { services } = req;
    const result = services.settings.updateSettings(req.body);
    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// POST /api/settings/system/shutdown - System shutdown/reboot
router.post('/system/shutdown', (req, res) => {
  try {
    const { services } = req;
    const { reboot } = req.body;
    const result = services.settings.shutdown(reboot);
    ResponseUtil.success(res, null, result.message);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/settings/system/info - Get system information
router.get('/system/info', (req, res) => {
  try {
    const { services } = req;
    const systemInfo = services.settings.getSystemInfo();
    ResponseUtil.success(res, systemInfo);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/settings/logs - Get system logs
router.get('/logs', (req, res) => {
  try {
    const { services } = req;
    const { hours } = req.query;
    const logs = services.settings.getLogs(hours);
    ResponseUtil.success(res, logs);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

// GET /api/settings/logs/download - Download system logs
router.get('/logs/download', (req, res) => {
  try {
    const { services } = req;
    const { hours } = req.query;
    const logs = services.settings.getLogs(hours);

    const filename = `inkypi_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)}.log`;

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(logs.content);
  } catch (error) {
    ResponseUtil.error(res, error);
  }
});

module.exports = router;