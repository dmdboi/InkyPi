#!/usr/bin/env python3

"""
InkyPi Display Service Bridge
=============================

This service provides a REST API bridge between the Node.js web application
and the Python display/hardware components. It handles:

- Image generation from plugins
- Display rendering
- Configuration management
- Background refresh tasks

The service runs as a separate process and communicates with Node.js via HTTP.
"""

import os
import sys
import json
import logging
import logging.config
from flask import Flask, request, jsonify
from flask_cors import CORS
import base64
from io import BytesIO
from PIL import Image
import threading
import time
from datetime import datetime
import pytz

# Add src to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

# Import InkyPi components
try:
    from config import Config
    from display.display_manager import DisplayManager
    from refresh_task import RefreshTask, ManualRefresh, PlaylistRefresh
    from plugins.plugin_registry import load_plugins, get_plugin_instance
    from utils.app_utils import generate_startup_image
    from model import RefreshInfo
except ImportError as e:
    print(f"Failed to import InkyPi components: {e}")
    print("Make sure you're running this from the InkyPi root directory")
    sys.exit(1)

# Configure logging
logging.config.fileConfig(os.path.join(os.path.dirname(__file__), 'src', 'config', 'logging.conf'))
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

# Global instances
device_config = None
display_manager = None
refresh_task = None

def init_display_service():
    """Initialize the display service components."""
    global device_config, display_manager, refresh_task

    # Initialize configuration
    device_config = Config()

    # Initialize display manager
    display_manager = DisplayManager(device_config)

    # Initialize refresh task
    refresh_task = RefreshTask(device_config, display_manager)

    # Load plugins
    load_plugins(device_config.get_plugins())

    # Start background refresh task
    refresh_task.start()

    # Display startup image if configured
    if device_config.get_config("startup") is True:
        logger.info("Startup flag is set, displaying startup image")
        img = generate_startup_image(device_config.get_resolution())
        display_manager.display_image(img)
        device_config.update_value("startup", False, write=True)

    logger.info("Display service initialized successfully")

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'config_loaded': device_config is not None,
        'display_ready': display_manager is not None,
        'refresh_task_running': refresh_task.running if refresh_task else False
    })

@app.route('/config', methods=['GET'])
def get_config():
    """Get current device configuration."""
    try:
        config_data = device_config.get_all_config()
        return jsonify({
            'success': True,
            'config': config_data
        })
    except Exception as e:
        logger.error(f"Error getting config: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/config', methods=['PUT'])
def update_config():
    """Update device configuration."""
    try:
        updates = request.get_json()
        for key, value in updates.items():
            device_config.update_value(key, value, write=True)

        # Signal config change to refresh task
        if refresh_task:
            refresh_task.signal_config_change()

        return jsonify({
            'success': True,
            'message': 'Configuration updated successfully'
        })
    except Exception as e:
        logger.error(f"Error updating config: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/plugins/<plugin_id>/generate', methods=['POST'])
def generate_plugin_image(plugin_id):
    """Generate an image for a specific plugin."""
    try:
        data = request.get_json()
        settings = data.get('settings', {})
        plugin_config = data.get('plugin_config', {})

        # Get plugin instance
        plugin = get_plugin_instance(plugin_config)

        # Generate image
        image = plugin.generate_image(settings, device_config)

        # Convert to base64 for transmission
        buffer = BytesIO()
        image.save(buffer, format='PNG')
        image_b64 = base64.b64encode(buffer.getvalue()).decode('utf-8')

        return jsonify({
            'success': True,
            'image': image_b64,
            'format': 'png'
        })

    except Exception as e:
        logger.error(f"Error generating plugin image: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/display/image', methods=['POST'])
def display_image():
    """Display an image on the device."""
    try:
        data = request.get_json()
        image_b64 = data.get('image')
        image_settings = data.get('image_settings', [])

        if not image_b64:
            return jsonify({
                'success': False,
                'error': 'No image data provided'
            }), 400

        # Decode base64 image
        image_data = base64.b64decode(image_b64)
        image = Image.open(BytesIO(image_data))

        # Display the image
        display_manager.display_image(image, image_settings)

        return jsonify({
            'success': True,
            'message': 'Image displayed successfully'
        })

    except Exception as e:
        logger.error(f"Error displaying image: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/refresh/manual', methods=['POST'])
def manual_refresh():
    """Trigger a manual refresh for a plugin."""
    try:
        data = request.get_json()
        plugin_id = data.get('plugin_id')
        settings = data.get('settings', {})

        if not plugin_id:
            return jsonify({
                'success': False,
                'error': 'Plugin ID is required'
            }), 400

        # Create manual refresh action
        refresh_action = ManualRefresh(plugin_id, settings)

        # Execute refresh
        refresh_task.manual_update(refresh_action)

        return jsonify({
            'success': True,
            'message': 'Manual refresh completed'
        })

    except Exception as e:
        logger.error(f"Error during manual refresh: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/refresh/status', methods=['GET'])
def get_refresh_status():
    """Get current refresh status."""
    try:
        refresh_info = device_config.get_refresh_info()
        playlist_manager = device_config.get_playlist_manager()

        status = {
            'current_playlist': playlist_manager.active_playlist if playlist_manager else None,
            'last_refresh': refresh_info.to_dict() if refresh_info else None,
            'next_refresh_time': None,  # Could calculate this
            'is_running': refresh_task.running if refresh_task else False
        }

        return jsonify({
            'success': True,
            'status': status
        })

    except Exception as e:
        logger.error(f"Error getting refresh status: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/system/shutdown', methods=['POST'])
def shutdown_system():
    """Shutdown or reboot the system."""
    try:
        data = request.get_json()
        reboot = data.get('reboot', False)

        # Stop refresh task
        if refresh_task:
            refresh_task.stop()

        # Perform shutdown/reboot
        import subprocess
        if reboot:
            subprocess.run(['sudo', 'reboot'])
        else:
            subprocess.run(['sudo', 'shutdown', 'now'])

        return jsonify({
            'success': True,
            'message': f'System {"rebooting" if reboot else "shutting down"}'
        })

    except Exception as e:
        logger.error(f"Error during system shutdown: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/logs', methods=['GET'])
def get_logs():
    """Get recent log entries."""
    try:
        hours = int(request.args.get('hours', 24))
        log_file = os.path.join(os.path.dirname(__file__), 'logs', 'inkypi.log')

        if not os.path.exists(log_file):
            return jsonify({
                'success': False,
                'error': 'Log file not found'
            }), 404

        # Read last N hours of logs (simplified implementation)
        with open(log_file, 'r') as f:
            lines = f.readlines()

        # Filter recent entries (basic implementation)
        recent_lines = []
        cutoff_time = time.time() - (hours * 3600)

        for line in reversed(lines):
            # This is a simplified log parsing - in production you'd want proper log parsing
            recent_lines.append(line.strip())
            if len(recent_lines) >= 1000:  # Limit to last 1000 lines
                break

        return jsonify({
            'success': True,
            'logs': recent_lines[::-1]  # Reverse back to chronological order
        })

    except Exception as e:
        logger.error(f"Error getting logs: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    init_display_service()

    # Run on port 5000 (different from Node.js web app)
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)