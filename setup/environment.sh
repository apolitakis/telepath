#!/bin/bash
# Paste into the cloud environment's "Setup script" field.
set -e
command -v uv >/dev/null || pip install -q uv --break-system-packages
uv venv --clear --python 3.13 "${BPY_DIR:-/opt/bpy}"
uv pip install -q --python "${BPY_DIR:-/opt/bpy}/bin/python" bpy==5.3.1 numpy pillow
npx -y playwright@1.66.1 install --with-deps chromium || echo "WARNING: Playwright browser not installed"
