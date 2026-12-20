"""Isolated GTK3 process. Talk to labwc through foreign-toplevel management."""
import json,sys,gi
gi.require_version('Gtk','3.0')
gi.require_version('Libxfce4windowing','0.0')
from gi.repository import Gtk,GLib,Libxfce4windowing as Xfw
Gtk.init([])
screen=Xfw.Screen.get_default()
current={}
serial=0
last=None
def push(k,v):
    print(json.dumps([k,v]),flush=True)
def refresh():
    global serial,last
    rows=[]
    windows=list(screen.get_windows())
    for i,w in list(current.items()):
        if w not in windows:del current[i]
    for w in windows:
        if w.is_skip_tasklist():continue
        i=next((k for k,obj in current.items() if w==obj),None)
        if i is None:
            serial+=1
            i=serial
            current[i]=w
        ids=w.get_class_ids() or []
        rows.append(dict(id=i,title=w.get_name() or '',app=ids[0] if ids else '',focus=w.is_active(),
                         ws='__i3_scratch' if w.is_minimized() else 'labwc',full=w.is_fullscreen(),maxed=w.is_maximized()))
    if rows!=last:push('windows',rows);last=rows
    return True
def activate(w):
    if w.is_minimized():w.set_minimized(False)
    seats=screen.get_seats() if hasattr(screen,'get_seats') else []
    w.activate(seats[0] if seats else None,0)
def handle(*args):
    line=sys.stdin.readline()
    if not line:Gtk.main_quit();return False
    try:
        k,v=json.loads(line)
        if k=='wmKey':
            w=screen.get_active_window()
            if not w:return True
            k={'maximize':'nativeMax','closeWindow':'close','minimize':'nativeMin','down':'nativeMin'}.get(v)
        else:w=current.get(int(v))
        if not w:return True
        if k=='nativeMax':
            if w.is_fullscreen():w.set_fullscreen(False)
            w.set_maximized(not w.is_maximized())
            activate(w)
        elif k=='nativeMin' or (k=='focus' and w.is_active()):w.set_minimized(True)
        elif k in ('focus','activate'):activate(w)
        elif k=='close':w.close(0)
    except Exception as exc:push('error',str(exc))
    return True
GLib.io_add_watch(sys.stdin.fileno(),GLib.IO_IN|GLib.IO_HUP,handle)
GLib.timeout_add(200,refresh)
Gtk.main()
