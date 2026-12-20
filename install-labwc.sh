#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
base=/usr/local/lib/uide
[[ -f $base/.uide-installed && -f $base/web/uios.js ]] || { echo 'Install UIDE 4 first.';exit 1; }
entry=/usr/share/wayland-sessions/uide-labwc.desktop
if [[ -e $entry ]] && ! grep -Fxq "Exec=$base/session/lab/start" "$entry";then echo 'Unmanaged session file';exit 1;fi
sudo pacman -S --needed labwc libxfce4windowing gtk3 wdisplays
/usr/bin/python3 - <<'PY'
import gi
gi.require_version('Libxfce4windowing','0.0')
from gi.repository import Libxfce4windowing as Xfw
assert hasattr(Xfw.Window,'set_maximized')
PY
bash update-desktop.sh
sudo install -d "$base/session/lab"
sudo install -m755 session/lab/{start,watch,autostart} "$base/session/lab/"
sudo install -m644 session/lab/{bridge.py,rc.xml} "$base/session/lab/"
sudo install -m644 session/lab/uide-labwc.desktop "$entry"
echo 'Log out and choose UIOS · UIDE 4 (Labwc).'
