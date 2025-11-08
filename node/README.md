# InkyPi Node.js Web Layer

This is the Node.js migration of the InkyPi web interface, moving from Flask/Python to Express.js/JavaScript while keeping the hardware/display layer in Python.

## Project Structure

```
node/
├── src/
│   ├── app.js              # Main Express server
│   ├── config/
│   │   ├── Config.js       # Configuration management
│   │   └── models.js      # Data models (Playlist, Plugin, etc.)
│   ├── routes/
│   │   ├── main.js         # Main page routes
│   │   ├── settings.js     # Settings management routes
│   │   ├── plugin.js       # Plugin management routes
│   │   └── playlist.js     # Playlist management routes
│   ├── utils/              # Utility functions
│   └── middleware/         # Express middleware
├── views/
│   ├── layouts/            # Handlebars layout templates
│   ├── partials/          # Handlebars partial templates
│   └── *.hbs              # Page templates
├── public/                # Static assets (CSS, JS, images)
├── package.json
└── .env                   # Environment variables
```

## Installation

```bash
cd node
npm install
```

## Running

Development mode:
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## Migration Status

### ✅ Completed
- [x] Express.js server setup with Handlebars templating
- [x] Configuration management (reads existing Python config files)
- [x] Data models (Playlist, PluginInstance, RefreshInfo)
- [x] Route handlers for main, settings, plugin, and playlist endpoints
- [x] Full template conversion from Jinja2 to Handlebars
- [x] Static file serving
- [x] Python display service bridge (HTTP API)
- [x] Node.js plugin system architecture
- [x] Image Asset plugin example
- [x] Plugin manager with dual Python/Node.js support

### 🚧 In Progress
- [ ] WebSocket support for real-time updates
- [ ] Comprehensive error handling and logging
- [ ] Testing suite

### 📋 Planned
- [ ] Additional Node.js plugins
- [ ] Performance optimizations
- [ ] Security hardening

## Architecture

### Node.js Layer
- **Web Interface**: Express.js server with Handlebars templating
- **REST API**: Modern API endpoints for all operations
- **Configuration**: Reads/writes existing Python config files
- **Plugin System**: Native Node.js plugins with async/await
- **Playlist Management**: CRUD operations for playlists and plugin instances

### Python Layer (Display Service)
- **Hardware Display Drivers**: Inky, Waveshare, Mock displays
- **Image Processing**: PIL-based image manipulation
- **Plugin Execution**: Python plugin compatibility
- **Display Management**: Hardware-specific rendering

### Communication Bridge
- **HTTP REST API**: Node.js ↔ Python communication
- **Shared Config Files**: Configuration synchronization
- **Base64 Image Transfer**: Image data exchange
- **Status Monitoring**: Health checks and refresh status

### Plugin Architecture
- **Dual Plugin Support**: Both Node.js and Python plugins
- **BasePlugin Class**: Common interface for Node.js plugins
- **Plugin Manager**: Singleton for plugin lifecycle management
- **Settings Templates**: Handlebars-based configuration UI

## Environment Variables

Create a `.env` file in the `node/` directory:

```env
NODE_ENV=development
PORT=8080
ALLOWED_ORIGINS=*
```

## Next Steps

1. Complete template conversion for all pages
2. Implement Python display service bridge
3. Add real-time updates with WebSockets
4. Set up proper error handling and logging
5. Add comprehensive testing