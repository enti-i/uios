#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
exec /usr/bin/python3 - <<'PY'
from pathlib import Path
import subprocess as sp,sys,os,json
if not os.environ.get('SWAYSOCK'):sys.exit('Run inside your installed UIOS session.')
sys.path.insert(0,'session')
import screen
def run(*args):return sp.check_output(args,text=True)
s=screen.Screens(Path('.'),run,None,None)
folder=Path(os.environ.get('XDG_DATA_HOME',Path.home()/'.local/share'))/'uide'
zoomfile=folder/'shell-zoom.json'
s.panel_height=round(48*(json.loads(zoomfile.read_text()) if zoomfile.is_file() else 1))
try:
 import gi
 gi.require_version('Gdk','4.0')
 gi.require_version('Gtk','4.0')
 from gi.repository import Gdk,Gtk
 Gtk.init()
 s.panel_output=Gdk.Display.get_default().get_monitors().get_item(0).get_connector()
except Exception:print('Unable to identify panel monitor')
print('Panel',s.panel_output,'reserved height',s.panel_height)
def visit(n,output=None,bounds=None,ws=None):
 if n['type']=='output':output=n['name'];bounds=n['rect']
 if n['type']=='workspace':ws=n['name']
 if (n.get('app_id') or n.get('window')) and ws and ws!='__i3_scratch':
  r=n['rect']
  area=s.workarea(dict(output=output,output_rect=bounds,ws=ws))
  print('ID',n['id'],output,'border',n.get('border'),'focused',n.get('focused'),'fullscreen',n.get('fullscreen_mode'))
  print('Window',r,'Available',area,'Bottom overflow',max(0,r['y']+r['height']-area['y']-area['height']))
 for child in n.get('nodes',[])+n.get('floating_nodes',[]):visit(child,output,bounds,ws)
visit(json.loads(run('swaymsg','-t','get_tree','-r')))
PY
