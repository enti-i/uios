#!/usr/bin/env bash
# Update a managed UIDE 4 installation without a package or boot transaction.
set -euo pipefail
cd "$(dirname "$0")"
base=/usr/local/lib/uide
[[ -f $base/.uide-installed && -f $base/web/uios.js && -f $base/session/screen.py ]] || { echo "UIDE 4 installation missing. Use bash install-uide.sh --no-boot for a full install.";exit 1; }
bash install-uide.sh --check >/dev/null
/usr/bin/python3 - <<'PY'
import ast,json,pathlib
from ctypes import CDLL
CDLL('libgtk4-layer-shell.so')
import gi
for lib,v in [('Gtk','4.0'),('WebKit','6.0'),('Gtk4LayerShell','1.0')]:gi.require_version(lib,v)
from gi.repository import Gtk, Gtk4LayerShell as Layer, WebKit
assert hasattr(Layer.KeyboardMode,'ON_DEMAND')
for p in pathlib.Path('session').glob('*.py'):ast.parse(p.read_text())
for name in json.loads(pathlib.Path('web/built.json').read_text()):assert (pathlib.Path('web/icons')/(name+'.svg')).is_file()
PY
backup=$(sudo mktemp -d /var/backups-uide4-XXXXXXXX)
sudo cp -a "$base" "$backup/uide"
echo "Backup: $backup/uide"
rollback(){
 echo "Update failed. Restoring desktop files."
 sudo cp -a "$backup/uide/." "$base/"
}
trap rollback ERR
sudo install -m644 web/icons/*.svg "$base/web/icons/"
sudo install -m644 web/{studio.js,Flow.jpg,Aurora.jpg,Ember.jpg,windows.js,uios.js,built.json,shell.js,extras.js,uide-style.css,index.html} "$base/web/"
sudo install -m644 session/{config,screen.py,desktop.py,services.py,cloud.py,host.py} "$base/session/"
sudo install -m755 session/send "$base/session/"
sudo install -m755 session/lock "$base/session/"
if [[ -f $base/login/login.css ]]; then
 sudo install -m644 login/{Flow.jpg,login.css} "$base/login/"
fi
trap - ERR
echo "UIOS · UIDE 4 RC5 installed. Save work, log out completely and log back in."
