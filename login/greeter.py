#!/usr/bin/python3
import os,json,socket,struct,pwd,threading,shlex,configparser,subprocess
from pathlib import Path
import gi
gi.require_version('Gtk','4.0')
gi.require_version('WebKit','6.0')
from gi.repository import Gtk,WebKit,GLib,Gio
root=Path(__file__).resolve().parent
url=(root/'index.html').as_uri()
sessions=[('UIOS · UIDE 4',['/usr/local/bin/uide-session'])]
for path in sorted(Path('/usr/share/wayland-sessions').glob('*.desktop')):
    if path.name=='uide.desktop' or path.stat().st_uid!=0 or path.stat().st_mode&0o022:continue
    try:
        cfg=configparser.ConfigParser(interpolation=None,strict=False)
        cfg.read(path);entry=cfg['Desktop Entry'];cmd=shlex.split(entry['Exec'])
        if cmd and not any('%' in part for part in cmd) and not entry.getboolean('Hidden',False):sessions.append((entry['Name'],cmd))
    except (ValueError,KeyError,configparser.Error):pass
accounts=[p.pw_name for p in pwd.getpwall() if 1000<=p.pw_uid<60000 and not p.pw_shell.endswith(('false','nologin'))]
channel=socket.socket(socket.AF_UNIX,socket.SOCK_STREAM)
channel.connect(os.environ['GREETD_SOCK'])
def read_exact(n):
    buf=b''
    while len(buf)<n:
        part=channel.recv(n-len(buf))
        if not part:raise EOFError()
        buf+=part
    return buf
def request(kind,**params):
    payload=json.dumps(dict(type=kind,**params)).encode()
    channel.sendall(struct.pack('=I',len(payload))+payload)
    size=struct.unpack('=I',read_exact(4))[0]
    if size>1048576:raise ValueError()
    return json.loads(read_exact(size))
busy=False
user=None
index=0
def update(**kwargs):
    def send():
        global busy
        busy=False
        if web.get_uri()==url:web.evaluate_javascript('show('+json.dumps(kwargs)+')',-1,None,None,None,None,None)
        return False
    GLib.idle_add(send)
def handle(action,value,choice):
    global user,index
    try:
        if action=='cancel':
            request('cancel_session');user=None;update();return
        if user is None:
            if not 0<=choice<len(sessions) or not value.strip():update(message='Choose a session and account.');return
            user=value.strip();index=choice
            reply=request('create_session',username=user)
        else:reply=request('post_auth_message_response',response=value)
        value=None
        info=[]
        while reply['type']=='auth_message':
            mode=reply['auth_message_type']
            if mode in ('secret','visible'):
                update(stage=mode,name=user,prompt=reply['auth_message'],message=' '.join(info));return
            info.append(reply['auth_message'])
            reply=request('post_auth_message_response',response=None)
        if reply['type']=='success':
            result=request('start_session',cmd=sessions[index][1],env=['XDG_SESSION_TYPE=wayland'])
            if result['type']=='success':
                GLib.idle_add(app.quit);return
        request('cancel_session');user=None;update(message='Sign-in failed. Try again.')
    except Exception:GLib.idle_add(app.quit)
def message(manager,val):
    global busy
    if web.get_uri()!=url or busy:return
    raw=val.to_string()
    if raw=='ready':update(accounts=accounts,sessions=[x[0] for x in sessions]);return
    busy=True
    threading.Thread(target=handle,args=json.loads(raw),daemon=True).start()
def start(app):
    global web
    win=Gtk.ApplicationWindow(application=app)
    web=WebKit.WebView(network_session=WebKit.NetworkSession.new_ephemeral())
    m=web.get_user_content_manager()
    m.connect('script-message-received::greeter',message);m.register_script_message_handler('greeter',None)
    web.connect('context-menu',lambda *a:True)
    def policy(w,d,k):
        if k in (WebKit.PolicyDecisionType.NAVIGATION_ACTION,WebKit.PolicyDecisionType.NEW_WINDOW_ACTION) and d.get_navigation_action().get_request().get_uri()!=url:
            d.ignore();return True
        return False
    web.connect('decide-policy',policy)
    win.set_child(web);win.fullscreen();win.present();web.load_uri(url)
app=Gtk.Application(application_id='org.uide.Login',flags=Gio.ApplicationFlags.NON_UNIQUE)
app.connect('activate',start)
app.run([])
