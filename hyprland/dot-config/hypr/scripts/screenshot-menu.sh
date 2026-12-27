#!/usr/bin/env bash
# Win+Shift+S screenshot menu: pick region / window / fullscreen.
# Saves to ~/Pictures/Screenshots and copies to the clipboard (via hyprshot).
set -euo pipefail

choice=$(printf 'Region\nWindow\nFullscreen\n' \
  | wofi --dmenu --prompt 'Screenshot' --lines 4) || exit 0

dir="$HOME/Pictures/Screenshots"
mkdir -p "$dir"

case "$choice" in
  Region)     hyprshot -m region -o "$dir" ;;
  Window)     hyprshot -m window -o "$dir" ;;
  Fullscreen) sleep 0.2; hyprshot -m active -m output -o "$dir" ;;
esac
