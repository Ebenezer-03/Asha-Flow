#!/usr/bin/env sh
# Rebuild the demo video (Git Bash on Windows). Needs the app running on :3000, `npm ci`, and
# `python -m venv .venv && .venv/Scripts/python -m pip install kokoro-onnx soundfile`.
set -e
cd "$(dirname "$0")"
W="$(pwd -W)"
export HYPERFRAMES_PYTHON="$W/.venv/Scripts/python.exe"
export HYPERFRAMES_FFMPEG_PATH="$W/node_modules/ffmpeg-static/ffmpeg.exe"
export HYPERFRAMES_FFPROBE_PATH="$W/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe"
export HYPERFRAMES_BROWSER_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"
[ -f node_modules/ffmpeg-static/ffmpeg.exe ] || node node_modules/ffmpeg-static/install.js
APP_URL=http://localhost:3000 node capture.mjs
node build.mjs
npx --no-install hyperframes render --workers 2 -o renders/asha-flow-demo.mp4
