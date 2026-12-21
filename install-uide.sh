#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
base=/usr/local/lib/uide
entry=/usr/share/wayland-sessions/uide.desktop
bin=/usr/local/bin/uide-session
extra=(geoclue foot labwc libxfce4windowing gtk3 wdisplays wlr-randr mpv)
pkgs=("${extra[@]}" python-requests python-google-auth-oauthlib plymouth greetd flatpak grim slurp wl-clipboard libpulse gvfs libreoffice-fresh sway swaybg swaylock xorg-xwayland thunar gtk4 gtk4-layer-shell webkitgtk-6.0 python python-gobject python-cairo python-pillow inter-font noto-fonts xdg-utils xdg-desktop-portal-wlr xdg-desktop-portal-gtk polkit-gnome networkmanager nm-connection-editor bluez bluez-utils blueman brightnessctl playerctl gammastep pavucontrol wireplumber pipewire util-linux)
if [[ ${1:-} == --check ]]; then
 for f in login/{index.html,login.css,login.js,greeter.py,launch,switch,config,greetd.toml} branding/{boot.sh,uios/uios.plymouth,uios/watermark.png,uios/throbber-0047.png} player/{start,pulse.lua,choose.py,org.uios.Pulse.desktop} tools/{auto_cursor.py,material.py,prism.py,deploy.sh,check-runtime.py} browser/{start,orbit.py,orbit.css,orbit_data.py,org.uios.Orbit.desktop} session/lab/{start,rc.xml,layout.py,bridge.py,autostart,watch} session/{start-sway,uide-sway.desktop} session/{services.py,screen.py,desktop.py,cloud.py,updates.py,lock} web/vendor/{xterm.js,xterm.css,addon-fit.js} web/{flow.js,updates.js,studio.js,Aurora.jpg,Ember.jpg,index.html,utilities.js,windows.js,uios.js,built.json,symbols.js,extras.js,shell.js,uide-style.css,Flow.jpg} session/{start,send,supervise,config,host.py,notifications.py,uide.desktop}; do
  test -s "$f" || { echo "Missing $f"; exit 1; }
 done
 test -x session/lab/start && test -x player/start || { echo 'Missing executable starter'; exit 1; }
 /usr/bin/python3 - <<'PY_CHECK'
import ast, json, pathlib, xml.etree.ElementTree as ET
for subdir in ('session','browser','player','login','tools'):
    for path in pathlib.Path(subdir).rglob('*.py'):
        ast.parse(path.read_text(),filename=str(path))
ET.parse('session/lab/rc.xml')
for name in json.loads(pathlib.Path('web/built.json').read_text()):
    assert (pathlib.Path('web/icons')/(name+'.svg')).is_file(),name
PY_CHECK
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
 if [[ -f $base/.orbit-installed ]];then
  sudo rm -f -- /usr/local/bin/uide-player /usr/share/applications/org.uios.Pulse.desktop /usr/share/icons/hicolor/scalable/apps/org.uios.Pulse.svg
  sudo rm -f -- /usr/share/wayland-sessions/uide-sway.desktop /usr/local/bin/uide-browser /usr/share/applications/org.uios.Orbit.desktop /usr/share/icons/hicolor/scalable/apps/org.uios.Orbit.svg
 fi
 sudo rm -f -- /usr/local/bin/uide-login "$entry" "$bin"
 sudo rm -rf -- "$base"
 echo 'UIDE removed. User data and packages kept.'
 exit 0
fi
if [[ ${1:-} == --restore-boot ]]; then sudo bash branding/boot.sh --restore;exit;fi
if [[ -n ${1:-} && $1 != --replace-login && $1 != --no-boot && $1 != --update ]]; then echo 'Usage: bash install-uide.sh [--check|--update|--remove|--replace-login|--no-boot|--restore-boot]'; exit 2; fi
if [[ ! -f $base/.uide-installed ]] && [[ -e $base || -e $entry || -e $bin ]]; then
 echo 'An unmanaged file occupies a UIDE destination. Stopping.'; exit 1
fi
bash install-uide.sh --check >/dev/null
if [[ ${1:-} == --update ]];then
 [[ -f $base/.uide-installed && -f $base/web/uios.js && -f $base/session/screen.py ]] || { echo 'Managed UIDE 4 installation missing.';exit 1; }
 sudo pacman -S --needed "${extra[@]}"
else
 echo 'Pacman will offer a full upgrade. Cancel on conflicts.'
 sudo pacman -Syu --needed "${pkgs[@]}"
fi
/usr/bin/python3 tools/check-runtime.py
/usr/bin/python3 tools/check-runtime.py labwc
bash tools/deploy.sh
if [[ ${1:-} == --update ]];then exit 0;fi
echo 'Use Super+Return for a terminal and Super+Shift+E to log out.'
echo 'NetworkManager, Bluetooth and power profile services are left unchanged.'
if [[ ${1:-} == --replace-login ]]; then sudo /usr/local/bin/uide-login --replace;fi

if [[ ${1:-} != --no-boot ]];then
 sudo bash branding/boot.sh
fi
