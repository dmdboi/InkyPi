# InkyPi Node.js REST API Documentation

This document outlines the REST API endpoints for the InkyPi Node.js web layer.

## Base URL
```
http://localhost:8080/api
```

## Response Format
All API responses follow this format:
```json
{
  "success": true|false,
  "data": {}, // Only when success: true
  "error": "Error message", // Only when success: false
  "message": "Success message" // Optional, when success: true
}
```

## Main Routes

### GET /api/
Get system overview and status
```json
{
  "success": true,
  "data": {
    "name": "InkyPi",
    "plugins": [...],
    "playlists": ["Default"],
    "refreshInfo": {...},
    "uptime": 12345,
    "nodeVersion": "v18.17.0"
  }
}
```

### GET /api/page
Get main dashboard page (HTML)

### GET /api/status
Get current display status
```json
{
  "success": true,
  "data": {
    "currentImage": "/static/images/current_image.png",
    "refreshInfo": {...},
    "activePlaylist": "Default",
    "lastUpdate": "2023-12-01T10:30:00.000Z"
  }
}
```

### POST /api/refresh
Trigger manual display refresh
```json
{
  "success": true,
  "message": "Refresh triggered successfully."
}
```

## Plugin Routes

### GET /api/plugins
Get all available plugins
```json
{
  "success": true,
  "data": [
    {
      "id": "clock",
      "name": "Clock",
      "display_name": "Clock",
      "description": "Display current time",
      "disabled": false
    }
  ]
}
```

### GET /api/plugins/:id
Get specific plugin details
```json
{
  "success": true,
  "data": {
    "id": "clock",
    "name": "Clock",
    "display_name": "Clock",
    "description": "Display current time"
  }
}
```

### GET /api/plugins/:id/page
Get plugin configuration page (HTML)

### POST /api/plugins
Create new plugin instance
```json
{
  "playlist_name": "Default",
  "plugin_id": "clock",
  "instance_name": "My Clock",
  "refresh_settings": {
    "refreshType": "interval",
    "unit": "hour",
    "interval": "1"
  },
  "plugin_settings": {
    "selectedClockFace": "Digital Clock",
    "primaryColor": "#ffffff"
  }
}
```

### PUT /api/plugins/:id/instances/:instance_name
Update plugin instance
```json
{
  "selectedClockFace": "Gradient Clock",
  "primaryColor": "#ff0000"
}
```

### DELETE /api/plugins/:id/instances/:instance_name?playlist_name=Default
Delete plugin instance

### POST /api/plugins/:id/refresh
Trigger manual refresh for specific plugin

### POST /api/plugins/:id/display
Display plugin instance immediately
```json
{
  "playlist_name": "Default",
  "instance_name": "My Clock"
}
```

### GET /api/plugins/:id/images/:filename
Serve plugin static files (icons, images, etc.)

## Playlist Routes

### GET /api/playlists
Get all playlists
```json
{
  "success": true,
  "data": {
    "playlists": [...],
    "active_playlist": "Default"
  }
}
```

### GET /api/playlists/page
Get playlist management page (HTML)

### GET /api/playlists/:name
Get specific playlist
```json
{
  "success": true,
  "data": {
    "name": "Default",
    "start_time": "00:00",
    "end_time": "24:00",
    "plugins": [...],
    "current_plugin_index": 0
  }
}
```

### POST /api/playlists
Create new playlist
```json
{
  "name": "Morning",
  "start_time": "06:00",
  "end_time": "12:00"
}
```

### PUT /api/playlists/:name
Update playlist
```json
{
  "new_name": "Updated Morning",
  "start_time": "07:00",
  "end_time": "13:00"
}
```

### DELETE /api/playlists/:name
Delete playlist

### GET /api/playlists/:name/plugins
Get plugins in specific playlist

### POST /api/playlists/:name/plugins
Add plugin to playlist
```json
{
  "plugin_id": "clock",
  "instance_name": "Morning Clock",
  "refresh_settings": {
    "refreshType": "scheduled",
    "refreshTime": "08:00"
  },
  "plugin_settings": {
    "selectedClockFace": "Digital Clock"
  }
}
```

### DELETE /api/playlists/:name/plugins/:instance_name?plugin_id=clock
Remove plugin from playlist

## Settings Routes

### GET /api/settings
Get all device settings
```json
{
  "success": true,
  "data": {
    "name": "InkyPi",
    "orientation": "horizontal",
    "timezone": "US/Eastern",
    "plugin_cycle_interval_seconds": 3600,
    "image_settings": {
      "saturation": 1.0,
      "brightness": 1.0,
      "sharpness": 1.0,
      "contrast": 1.0
    }
  }
}
```

### GET /api/settings/page
Get settings management page (HTML)

### GET /api/settings/timezones
Get available timezones
```json
{
  "success": true,
  "data": ["UTC", "US/Eastern", "US/Central", ...]
}
```

### PUT /api/settings
Update device settings
```json
{
  "deviceName": "My InkyPi",
  "orientation": "vertical",
  "timezone": "US/Pacific",
  "timeFormat": "12h",
  "unit": "hour",
  "interval": "2",
  "invertImage": false,
  "logSystemStats": true,
  "saturation": 1.2,
  "brightness": 0.9,
  "sharpness": 1.1,
  "contrast": 1.0
}
```

### POST /api/settings/system/shutdown
Shutdown or reboot system
```json
{
  "reboot": true // true for reboot, false for shutdown
}
```

### GET /api/settings/system/info
Get system information
```json
{
  "success": true,
  "data": {
    "platform": "linux",
    "arch": "x64",
    "nodeVersion": "v18.17.0",
    "uptime": 123456,
    "loadavg": [0.5, 0.3, 0.2],
    "totalmem": 8589934592,
    "freemem": 2147483648,
    "cpus": 4
  }
}
```

### GET /api/settings/logs
Get system logs
```json
{
  "success": true,
  "data": {
    "content": "Log content...",
    "hours": 2,
    "timestamp": "2023-12-01T10:30:00.000Z"
  }
}
```

### GET /api/settings/logs/download?hours=2
Download system logs as file

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "error": "Plugin name is required"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "Plugin not found"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "An error occurred: Database connection failed"
}
```

## Legacy Routes

For backward compatibility, the following routes still work but serve HTML pages:
- `/` - Main dashboard page
- `/settings` - Settings page
- `/plugin/:id` - Plugin configuration page
- `/playlist/playlist` - Playlist management page

## Usage Examples

### Get all plugins
```bash
curl -X GET http://localhost:8080/api/plugins
```

### Create a new plugin instance
```bash
curl -X POST http://localhost:8080/api/plugins \
  -H "Content-Type: application/json" \
  -d '{
    "playlist_name": "Default",
    "plugin_id": "clock",
    "instance_name": "Main Clock",
    "refresh_settings": {
      "refreshType": "interval",
      "unit": "hour",
      "interval": "1"
    }
  }'
```

### Update settings
```bash
curl -X PUT http://localhost:8080/api/settings \
  -H "Content-Type: application/json" \
  -d '{
    "deviceName": "Updated InkyPi",
    "timezone": "US/Eastern"
  }'
```

### Delete a playlist
```bash
curl -X DELETE http://localhost:8080/api/playlists/OldPlaylist
```