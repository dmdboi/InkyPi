#!/usr/bin/env python3

"""
InkyPi Display Image Script
===========================

Standalone script to display an image on the InkyPi display.
Takes command line arguments for image path and display settings.

Usage:
    python3 display_image.py <image_path> [options]

Options:
    --display-type TYPE    Display type (inky, mock, waveshare) [default: inky]
    --orientation ORIENT   Orientation (horizontal, vertical) [default: horizontal]
    --width WIDTH          Display width [default: 800]
    --height HEIGHT        Display height [default: 480]
    --invert               Invert the image [default: False]
    --saturation FLOAT     Saturation adjustment [default: 1.0]
    --contrast FLOAT       Contrast adjustment [default: 1.0]
    --brightness FLOAT     Brightness adjustment [default: 1.0]
"""

import os
import sys
import json
import logging
import argparse
from PIL import Image

# Add src to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

# Import InkyPi components
from config import Config
from display.display_manager import DisplayManager
from utils.image_utils import resize_image, change_orientation, apply_image_enhancement

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def create_mock_config(display_type='mock', width=800, height=480, orientation='horizontal',
                      invert=False, saturation=1.0, contrast=1.0, brightness=1.0):
    """Create a mock configuration object for standalone use."""

    class MockConfig:
        def __init__(self, display_type, width, height, orientation, invert, saturation, contrast, brightness):
            self.display_type = display_type
            self.width = width
            self.height = height
            self.orientation = orientation
            self.invert = invert
            self.saturation = saturation
            self.contrast = contrast
            self.brightness = brightness

            # Create directories if they don't exist
            os.makedirs(os.path.join(os.path.dirname(__file__), 'static', 'images'), exist_ok=True)

        def get_config(self, key, default=None):
            config_map = {
                'display_type': self.display_type,
                'orientation': self.orientation,
                'inverted_image': self.invert,
                'image_settings': {
                    'saturation': self.saturation,
                    'contrast': self.contrast,
                    'brightness': self.brightness
                }
            }
            return config_map.get(key, default)

        def get_resolution(self):
            if self.orientation == 'vertical':
                return (self.height, self.width)
            return (self.width, self.height)

        @property
        def current_image_file(self):
            return os.path.join(os.path.dirname(__file__), 'static', 'images', 'current_image.png')

    return MockConfig(display_type, width, height, orientation, invert, saturation, contrast, brightness)

def display_image(image_path, config):
    """Display an image using the display manager."""

    try:
        # Load the image
        logger.info(f"Loading image: {image_path}")
        image = Image.open(image_path)

        # Create display manager
        display_manager = DisplayManager(config)

        # Display the image
        logger.info("Displaying image...")
        display_manager.display_image(image)

        logger.info("Image displayed successfully!")

    except Exception as e:
        logger.error(f"Error displaying image: {e}")
        sys.exit(1)

def main():
    parser = argparse.ArgumentParser(description='Display an image on InkyPi')
    parser.add_argument('image_path', help='Path to the image file to display')
    parser.add_argument('--display-type', default='mock', choices=['inky', 'mock', 'waveshare'],
                       help='Display type (default: mock)')
    parser.add_argument('--orientation', default='horizontal', choices=['horizontal', 'vertical'],
                       help='Display orientation (default: horizontal)')
    parser.add_argument('--width', type=int, default=800, help='Display width (default: 800)')
    parser.add_argument('--height', type=int, default=480, help='Display height (default: 480)')
    parser.add_argument('--invert', action='store_true', help='Invert the image')
    parser.add_argument('--saturation', type=float, default=1.0, help='Saturation adjustment (default: 1.0)')
    parser.add_argument('--contrast', type=float, default=1.0, help='Contrast adjustment (default: 1.0)')
    parser.add_argument('--brightness', type=float, default=1.0, help='Brightness adjustment (default: 1.0)')

    args = parser.parse_args()

    # Validate image path
    if not os.path.exists(args.image_path):
        logger.error(f"Image file not found: {args.image_path}")
        sys.exit(1)

    # Create configuration
    config = create_mock_config(
        display_type=args.display_type,
        width=args.width,
        height=args.height,
        orientation=args.orientation,
        invert=args.invert,
        saturation=args.saturation,
        contrast=args.contrast,
        brightness=args.brightness
    )

    # Display the image
    display_image(args.image_path, config)

if __name__ == '__main__':
    main()