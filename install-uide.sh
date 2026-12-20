#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
base=/usr/local/lib/uide
entry=/usr/share/wayland-sessions/uide.desktop
bin=/usr/local/bin/uide-session
pkgs=(python-requests python-google-auth-oauthlib plymouth greetd flatpak grim slurp wl-clipboard libpulse gvfs libreoffice-fresh sway swaybg swaylock xorg-xwayland foot thunar gtk4 gtk4-layer-shell webkitgtk-6.0 python python-gobject python-cairo python-pillow inter-font noto-fonts xdg-utils xdg-desktop-portal-wlr xdg-desktop-portal-gtk polkit-gnome networkmanager nm-connection-editor bluez bluez-utils blueman brightnessctl playerctl gammastep pavucontrol wireplumber pipewire util-linux)
if [[ ${1:-} == --check ]]; then
 for f in login/{index.html,login.css,login.js,greeter.py,launch,switch,config,greetd.toml} branding/{boot.sh,uios/uios.plymouth,uios/watermark.png,uios/throbber-0047.png,UIDE-Cursor/cursors/left_ptr} session/{services.py,screen.py,desktop.py,cloud.py,lock} web/vendor/{xterm.js,xterm.css,addon-fit.js} web/{studio.js,Aurora.jpg,Ember.jpg,index.html,windows.js,uios.js,built.json,symbols.js,extras.js,shell.js,uide-style.css,Flow.jpg} session/{start,send,supervise,config,host.py,notifications.py,uide.desktop}; do
  test -s "$f" || { echo "Missing $f"; exit 1; }
 done
 echo "Source files present. Required Arch packages:"
 printf '%s ' "${pkgs[@]}"; echo
 exit 0
fi
if [[ ! -f /etc/arch-release ]] || ! command -v pacman >/dev/null; then echo 'Requires Arch Linux.' >&2; exit 1; fi
if ((EUID==0)); then echo 'Run as your regular user. The installer uses sudo where needed.' >&2; exit 1; fi
if [[ ${1:-} == --remove ]]; then
 [[ -f $base/.uide-installed ]] || { echo 'No managed UIDE installation found.'; exit 1; }
 if sudo test -e /var/lib/uide-login/previous; then echo 'Restore the previous login manager first.';exit 1;fi
 if grep -Fqx "Exec=$base/session/lab/start" /usr/share/wayland-sessions/uide-labwc.desktop 2>/dev/null;then sudo rm -f /usr/share/wayland-sessions/uide-labwc.desktop;fi
 sudo rm -f -- /usr/local/bin/uide-login "$entry" "$bin"
 sudo rm -rf -- "$base"
 echo 'UIDE removed. User data and packages kept.'
 exit 0
fi
if [[ ${1:-} == --restore-boot ]]; then sudo bash branding/boot.sh --restore;exit;fi
if [[ -n ${1:-} && $1 != --replace-login && $1 != --no-boot ]]; then echo 'Usage: bash install-uide.sh [--check|--remove|--replace-login|--no-boot|--restore-boot]'; exit 2; fi
if [[ ! -f $base/.uide-installed ]] && [[ -e $base || -e $entry || -e $bin ]]; then
 echo 'An unmanaged file occupies a UIDE destination. Stopping.'; exit 1
fi
echo "Cancel if pacman proposes conflicting replacements or removal of desktop components."
echo 'Pacman will offer a full upgrade and install the desktop dependencies.'
sudo pacman -Syu --needed "${pkgs[@]}"
/usr/bin/python3 - <<'PY'
from ctypes import CDLL
CDLL('libgtk4-layer-shell.so')
import gi, cairo, PIL, requests, google_auth_oauthlib
for lib,v in [('Gtk','4.0'),('WebKit','6.0'),('Gtk4LayerShell','1.0')]:gi.require_version(lib,v)
from gi.repository import Gtk, Gtk4LayerShell, WebKit
PY
if [[ -f $base/.uide-installed ]];then
 backup=$(sudo mktemp -d /var/backups-uide-XXXXXXXX)
 sudo cp -a "$base" "$backup/uide"
 sudo cp -a "$entry" "$bin" "$backup/"
 echo "Previous desktop saved in $backup"
fi
cursor=/usr/share/icons/UIDE-Cursor
sudo install -d "$cursor/cursors"
sudo install -m644 branding/UIDE-Cursor/index.theme "$cursor/"
sudo install -m644 branding/UIDE-Cursor/cursors/left_ptr "$cursor/cursors/"
for name in default arrow top_left_arrow left-arrow;do sudo ln -sfn left_ptr "$cursor/cursors/$name";done
sudo install -d "$base"/{web/icons,web/vendor,session,theme,login} /usr/local/bin /usr/share/wayland-sessions
sudo install -m644 web/{studio.js,Aurora.jpg,Ember.jpg,index.html,windows.js,uios.js,built.json,symbols.js,extras.js,shell.js,uide-style.css,Flow.jpg} "$base/web/"
sudo install -m644 web/vendor/* "$base/web/vendor/"
sudo install -m644 login/{index.html,login.css,login.js,greeter.py,config,greetd.toml,Flow.jpg,logo.svg} "$base/login/"
sudo install -m755 login/launch "$base/login/"
sudo install -m755 login/switch /usr/local/bin/uide-login
sudo install -m644 web/icons/*.svg "$base/web/icons/"
sudo install -m644 theme/gtk.css "$base/theme/"
sudo install -m644 session/{config,host.py,notifications.py,services.py,screen.py,desktop.py,cloud.py} "$base/session/"
sudo install -m755 session/{start,send,supervise,lock} "$base/session/"
sudo install -m755 session/start "$bin"
sudo install -m644 session/uide.desktop "$entry"
sudo touch "$base/.uide-installed"
echo 'Log out and choose UIOS · UIDE 4, or run uide-session from a spare TTY.'
echo 'Use Super+Return for a terminal and Super+Shift+E to log out.'
echo 'NetworkManager, Bluetooth and power profile services are left unchanged.'
if [[ ${1:-} == --replace-login ]]; then sudo /usr/local/bin/uide-login --replace;fi

if [[ ${1:-} != --no-boot ]];then
 sudo bash branding/boot.sh
fi
