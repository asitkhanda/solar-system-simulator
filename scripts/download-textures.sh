#!/bin/bash
# Download NASA public domain textures for the solar system simulation
# All images are NASA public domain (US government works)

set -e

DEST="public/textures"
mkdir -p "$DEST/earth" "$DEST/moon"

echo "Downloading Earth textures..."

# Earth Blue Marble (albedo) - NASA Visible Earth
# These are placeholder URLs — visit https://visibleearth.nasa.gov for actual downloads
# For development, any 8K world map texture will work

# Earth night lights - NASA VIIRS/DMSP
echo "Note: Download textures manually from:"
echo "  Earth albedo 8K:     https://visibleearth.nasa.gov/images/57752"
echo "  Earth night lights:  https://visibleearth.nasa.gov/images/55167"
echo "  Earth clouds:        https://visibleearth.nasa.gov/images/57747"
echo "  Earth normal map:    https://www.solarsystemscope.com/textures/"
echo "  Moon albedo 4K:      https://svs.gsfc.nasa.gov/4720"
echo ""
echo "Place files at:"
echo "  public/textures/earth/albedo-8k.jpg"
echo "  public/textures/earth/nightlights-4k.jpg"
echo "  public/textures/earth/clouds-4k.png"
echo "  public/textures/earth/normal-4k.jpg"
echo "  public/textures/earth/specular-2k.jpg"
echo "  public/textures/moon/albedo-4k.jpg"
echo "  public/textures/moon/normal-4k.jpg"
echo ""
echo "Free texture alternatives (CC licensed):"
echo "  https://www.solarsystemscope.com/textures/ (Earth, Moon, all planets)"
echo "  https://planetpixelemporium.com/earth.html"
echo ""

# Try downloading from Solar System Scope (CC BY 4.0)
# Uncomment these if you want automated download:
# curl -L "https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg" -o "$DEST/earth/albedo-8k.jpg"
# curl -L "https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg" -o "$DEST/earth/nightlights-4k.jpg"
# curl -L "https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg" -o "$DEST/earth/clouds-4k.png"
# curl -L "https://www.solarsystemscope.com/textures/download/2k_moon.jpg" -o "$DEST/moon/albedo-4k.jpg"

echo "Done. Add textures manually using the URLs above."
