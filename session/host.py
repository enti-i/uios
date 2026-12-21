#!/usr/bin/python3
import os, json, socket, subprocess as sp, threading, time, pwd, shutil, urllib.parse, re
from pathlib import Path
from ctypes import CDLL
import sys, base64, math
windowed='--window' in sys.argv
lab=not windowed and os.environ.get('UIDE_LAB')=='1' and not os.getenv('SWAYSOCK')
helper=None
labrows=[]
lablock=threading.Lock()

if not windowed: CDLL('libgtk4-layer-shell.so')
import gi, cairo
gi.require_version('Gtk','4.0')
if not windowed: gi.require_version('Gtk4LayerShell','1.0')
gi.require_version('WebKit','6.0')
from gi.repository import Gtk, Gdk, Gio, GLib, WebKit, GdkPixbuf
if not windowed:from gi.repository import Gtk4LayerShell as Layer
import services,screen,desktop as deskfiles,cloud,updates
ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'web'
ORBIT=str(ROOT/'browser/orbit.py')
PULSE=str(ROOT/'player/start')
MEDIA=set('.mp4 .m4v .mkv .avi .wmv .flv .mov .webm .mpeg .mpg .ts .m2ts .ogv .3gp .mp3 .ogg .opus .flac .m4a .wav .aac .aiff .alac .wma .m3u .m3u8 .pls'.split())
HOME=Path.home()
DATA=Path(GLib.get_user_data_dir())/'uide'
DATA.mkdir(parents=True,exist_ok=True)
URL=(WEB/'index.html').as_uri()
if not windowed:
    sock=socket.socket(socket.AF_UNIX,socket.SOCK_DGRAM)
    addr=(os.environ['XDG_RUNTIME_DIR']+'/'+os.environ['WAYLAND_DISPLAY'] if lab else os.environ['SWAYSOCK'])+'.uide'
    Path(addr).unlink(missing_ok=True)
    sock.bind(addr)
    sock.setblocking(False)
apps={a.get_id():a for a in Gio.AppInfo.get_all() if a.should_show() and a.get_id()}
catalog=[]
icon_aliases={}
def app_key(value):
    return (value or '').lower().removesuffix('.desktop')
def load_catalog():
    theme=Gtk.IconTheme.get_for_display(Gdk.Display.get_default())
    for i,a in apps.items():
        data=''
        try:
            icon=a.get_icon()
            if icon:
                paint=theme.lookup_by_gicon(icon,48,1,Gtk.TextDirection.NONE,Gtk.IconLookupFlags(0))
                file=paint.get_file()
                if file and file.get_path():
                    pix=GdkPixbuf.Pixbuf.new_from_file_at_scale(file.get_path(),48,48,True)
                    ok,buf=pix.save_to_bufferv('png',[],[])
                    if ok:data='data:image/png;base64,'+base64.b64encode(buf).decode('ascii')
        except Exception:pass
        catalog.append(dict(id=i,name=a.get_display_name(),icon=data))
        aliases=[i,a.get_name(),a.get_executable()]
        if isinstance(a,Gio.DesktopAppInfo):aliases.append(a.get_startup_wm_class())
        for alias in aliases:
            if alias:icon_aliases.setdefault(app_key(Path(alias).name),i)
    catalog.sort(key=lambda a:a['name'].lower())

def run(*args):
    try:
        return sp.check_output(args,stderr=sp.DEVNULL,text=True,timeout=4).strip()
    except (OSError,sp.SubprocessError): return ''
def launch(*args):
    return sp.Popen(args,start_new_session=True)
def sway(cmd):
    return run('swaymsg','-r',cmd)
def listen_lab():
    global helper,labrows
    helper=sp.Popen([sys.executable,str(ROOT/'session/lab/bridge.py')],stdin=sp.PIPE,stdout=sp.PIPE,text=True,bufsize=1)
    for line in helper.stdout:
        k,v=json.loads(line)
        if k=='windows':
            for w in v:w['desktop']=icon_aliases.get(app_key(w['app']),'')
            labrows=v
        else:emit(k,v)
    labrows=[]
    emit('error','Labwc taskbar helper stopped. Use Alt + F10 or the app controls.')
def windows():
    if lab:return labrows
    result=[]
    def visit(n,ws='',floating=False,output=None,bounds=None):
        if n['type']=='output':
            output=n['name']
            bounds=n['rect']
        floating=floating or n['type']=='floating_con' or n.get('floating') in ('auto_on','user_on')
        if n['type']=='workspace': ws=n['name']
        if n.get('app_id') or n.get('window'):
            result.append(dict(id=n['id'],output=output,output_rect=bounds,border=n.get('border'),rect=n['rect'],deco=n.get('deco_rect',{}),floating=floating,full=bool(n.get('fullscreen_mode')),maxed=n['id'] in screens.saved,title=n.get('name') or '',app=n.get('app_id') or (n.get('window_properties') or {}).get('class',''),focus=n.get('focused'),ws=ws,desktop=icon_aliases.get(app_key(n.get('app_id') or (n.get('window_properties') or {}).get('class','')),'')))
        for child in n.get('nodes',[]):visit(child,ws,floating,output,bounds)
        for child in n.get('floating_nodes',[]):visit(child,ws,True,output,bounds)
    visit(json.loads(run('swaymsg','-t','get_tree','-r')))
    return result
def snap(rect):
    x,y,w,h=rect
    if not all(isinstance(t,(int,float)) and 0<=t<=1 for t in rect): return
    focused=next((i for i in windows() if i['focus']),None)
    if not focused:return
    space=screens.workarea(focused)
    W,H=space['width'],space['height']
    screens.saved.pop(focused['id'],None)
    screens.execute(f"[con_id={int(focused['id'])}] floating enable, resize set width {int(W*w)-8} px height {int(H*h)-8} px, move absolute position {space['x']+int(W*x)+4} px {space['y']+int(H*y)+4} px")
def emit(kind,data):
    def send():
        if view.get_uri()==URL:
            view.evaluate_javascript('receive('+json.dumps(kind)+','+json.dumps(data,ensure_ascii=True)+')',-1,None,None,None,None,None)
        return False
    GLib.idle_add(send)
local=services.local
terminal=services.Shell(emit)
wall=None
night=None
desktop=None
screens=screen.Screens(DATA,run,sway,emit)
deskitems=None
deskprefs=[False,False,'']
scenes={'Flow':'Flow.jpg','Aurora':'Aurora.jpg','Ember':'Ember.jpg'}
def styled_icon(appid):
    path=WEB/'icons'/(deskprefs[2]+appid+'.svg')
    return str(path if path.is_file() else WEB/'icons'/(appid+'.svg'))
def refresh_desktop():
    global deskitems
    data=[] if deskprefs[0] else [d for d in deskfiles.items() if deskprefs[1] or not d["name"].startswith(".")]
    if data==deskitems:return
    deskitems=data
    emit('desktopItems',data)
    if windowed:return
    def draw():
        grid=Gtk.Grid()
        grid.set_valign(Gtk.Align.START)
        grid.set_halign(Gtk.Align.START)
        rows=max(1,(desktop.get_height()-68)//96)
        for i,item in enumerate(data):
            b=Gtk.Button()
            b.add_css_class('deskicon')
            box=Gtk.Box(orientation=Gtk.Orientation.VERTICAL,spacing=4)
            appid=item['link']
            if appid in apps and apps[appid].get_icon():
                im=Gtk.Image.new_from_gicon(apps[appid].get_icon())
            elif appid and Path(appid).name==appid and (WEB/'icons'/(appid+'.svg')).is_file():
                im=Gtk.Image.new_from_file(styled_icon(appid))
            elif item['dir']:im=Gtk.Image.new_from_file(styled_icon('Files'))
            else:im=Gtk.Image.new_from_icon_name('text-x-generic')
            im.set_pixel_size(40)
            box.append(im)
            label=Gtk.Label(label=item['name'].removesuffix('.uide') if appid else item['name'])
            label.set_max_width_chars(11)
            from gi.repository import Pango
            label.set_ellipsize(Pango.EllipsizeMode.MIDDLE)
            box.append(label)
            b.set_child(box)
            b.set_size_request(96,92)
            b.set_tooltip_text(item['name'])
            b.connect('clicked',lambda btn,j=i:emit('desktopOpen',j))
            grid.attach(b,i//rows,i%rows,1,1)
        scroll.set_child(grid)
        return False
    GLib.idle_add(draw)
def right_click(obj,n,x,y):
    el=desktop.pick(x,y,Gtk.PickFlags.DEFAULT)
    while el and not isinstance(el,Gtk.Button):el=el.get_parent()
    emit('desktop',[x/zoom,y/zoom,el.get_tooltip_text() if el else None])

flow_texture=None
location_until=0
def set_flow_layer(value):
    global flow_texture
    if windowed or not isinstance(value,str) or len(value)>1800000:return
    if value:
        try:
            image=base64.b64decode(value,validate=True)
            if image[:24]!=bytes.fromhex('89504e470d0a1a0a0000000d4948445200000500000002d0'):return
            flow_texture=Gdk.Texture.new_from_bytes(GLib.Bytes.new(image))
        except (ValueError,GLib.Error):return
    else:flow_texture=None
    if bg==WEB/'Flow.jpg':atmosphere.set_paintable(flow_texture)
    else:atmosphere.set_paintable(None)

def permission(web,request):
    global location_until
    if isinstance(request,WebKit.GeolocationPermissionRequest):
        if web.get_uri()==URL and time.monotonic()<location_until:
            request.allow()
        else:request.deny()
        location_until=0
        return True
    return False

def wallpaper(p):
    global desktop,scroll,wallbox,bg,atmosphere
    bg=p
    if windowed:return
    if desktop is None:
        desktop=Gtk.ApplicationWindow(application=app)
        Layer.init_for_window(desktop)
        Layer.set_namespace(desktop,'uide-wall')
        Layer.set_monitor(desktop,Gdk.Display.get_default().get_monitors().get_item(0))
        Layer.set_layer(desktop,Layer.Layer.BACKGROUND)
        for edge in (Layer.Edge.TOP,Layer.Edge.LEFT,Layer.Edge.RIGHT,Layer.Edge.BOTTOM):Layer.set_anchor(desktop,edge,True)
        Layer.set_exclusive_zone(desktop,-1)
        gesture=Gtk.GestureClick()
        gesture.set_button(3)
        gesture.set_propagation_phase(Gtk.PropagationPhase.CAPTURE)
        gesture.connect('pressed',right_click)
        wallbox=Gtk.Overlay()
        desktop.set_child(wallbox)
        scroll=Gtk.ScrolledWindow()
        scroll.set_margin_bottom(48)
        atmosphere=Gtk.Picture()
        atmosphere.set_can_target(False)
        atmosphere.set_can_shrink(True)
        atmosphere.set_content_fit(Gtk.ContentFit.COVER)
        wallbox.add_overlay(atmosphere)
        wallbox.add_overlay(scroll)
        desktop.add_controller(gesture)
        def reflow(*args):
            global deskitems
            deskitems=None
        desktop.connect('notify::height',reflow)
    pic=Gtk.Picture.new_for_filename(str(p))
    pic.set_content_fit(Gtk.ContentFit.COVER)
    pic.set_can_shrink(True)
    wallbox.set_child(pic)
    atmosphere.set_paintable(flow_texture if p==WEB/"Flow.jpg" else None)
    desktop.present()
    return False
def status():
    vol=run('wpctl','get-volume','@DEFAULT_AUDIO_SINK@').split()
    bright=run('brightnessctl','-m').split(',')
    batteries=list(Path('/sys/class/power_supply').glob('BAT*/capacity'))
    mem={k:int(v.split()[0]) for k,v in (s.split(':') for s in Path('/proc/meminfo').read_text().splitlines())}
    disk=shutil.disk_usage(HOME)
    profile=run('powerprofilesctl','get')
    mic=run('wpctl','get-volume','@DEFAULT_AUDIO_SOURCE@')
    hasWifi=run('nmcli','radio','wifi')
    bt=run('bluetoothctl','show')
    blocked=run('rfkill','-n','-o','SOFT')
    emit('status',dict(mute='[MUTED]' in vol if vol else None,mic='[MUTED]' in mic if mic else None,profile=profile,airplane=all(x.strip()=='blocked' for x in blocked.splitlines()) if blocked else None,volume=round(float(vol[1])*100) if len(vol)>1 else None,
        brightness=int(bright[3].rstrip('%')) if len(bright)>3 else None,
        wifi=hasWifi=='enabled' if hasWifi else None,bluetooth='Powered: yes' in bt if bt else None,
        night=bool(night and night.poll() is None) if shutil.which('gammastep') else None,performance=profile=='performance' if profile else None,
        battery=batteries[0].read_text().strip()+'%' if batteries else 'AC',
        music=run('playerctl','metadata','--format','{{artist}} · {{title}}'),
        ram=round((1-mem['MemAvailable']/mem['MemTotal'])*100),disk=round(disk.used/disk.total*100),
        load=os.getloadavg()[0],kernel=os.uname().release))
def worker():
    last=None
    tick=0
    while True:
        try:
            ws=[] if windowed else windows()
            if ws!=last or tick%30==0:
                emit('windows',ws)
            last=ws
            if tick%10==0:
                try:refresh_desktop()
                except Exception as e:print(e,flush=True)
                if not windowed and not lab:screens.restore()
        except Exception as e: print(e,flush=True)
        tick+=1
        time.sleep(.32 if windowed or opened else .16)
def metrics():
    while True:
        try:status()
        except Exception as e:print(e,flush=True)
        time.sleep(4)
def action(k,v):
    if k=='updateUIOS':
        updates.handle(v,emit)
        return
    if lab:
        if k in ('focus','activate','nativeMax','nativeMin','close','wmKey'):
            with lablock:
                if not helper or helper.poll() is not None:raise ValueError('Labwc window list unavailable')
                helper.stdin.write(json.dumps([k,v])+'\n')
                helper.stdin.flush()
            return
        if k=='system' and v=='Log out':
            launch('labwc','--exit')
            return
        if k=='displayInfo':return
        if k=='labDisplay':
            launch('wdisplays')
            return
        if k=='keyboardSet':
            if v not in ('at','de','us','gb','tr'):raise ValueError('Invalid keyboard layout')
            (DATA/'keyboard').write_text(v)
            emit('keyboardSaved',v)
            emit('notification',['Labwc','Keyboard layout will apply after login'])
            return
        if k in ('snap','workspace'):raise ValueError('Use Super + Left or Right for native Labwc windows')
        if k=='capture' and v[1]=='window':raise ValueError('In Labwc use region or screen capture')

    if k=='wmKey' and not windowed:
        w=next((x for x in windows() if x['focus']),None)
        if not w:return
        if v in ('left','right'):return snap([0 if v=='left' else .5,0,.5,1])
        if v=='closeWindow':return action('close',w['id'])
        if v in ('maximize','minimize','down'):
            return action('nativeMax' if v=='maximize' or (v=='down' and (w['maxed'] or w['full'])) else 'nativeMin',w['id'])
        return
    if k in ('ask','google'):return cloud.dispatch(k,v,emit)
    if k=='findFiles':
        services.find_files(v,emit)
        return
    if k=='desktopChange':
        deskfiles.update(*v,set(apps)|set(json.loads((WEB/'built.json').read_text())))
        refresh_desktop()
        return
    if k=='desktopLink':
        p=deskfiles.directory()/Path(v).name
        if p.is_symlink():launch('xdg-open',str(p))
        return
    if k=='termCopy':
        sp.run(['wl-copy'],input=v.encode(),check=True,timeout=5)
        return
    if k=='termPaste':
        text=sp.check_output(['wl-paste','--no-newline','--type','text'],timeout=5).decode()
        if len(text)>100000:raise ValueError('Clipboard too large')
        emit('paste',text)
        return
    if k in ('displayInfo','displayApply','displayKeep','displayUndo','keyboardSet','nativeMax','nativeMin'):
        if windowed:raise ValueError('Requires a UIDE login session; host desktop controls this in window mode')
        if k=='keyboardSet':
            if v not in ('at','de','us','gb','tr'):raise ValueError('Invalid layout')
            result=json.loads(sway('input type:keyboard xkb_layout '+v) or '[]')
            if not result or not all(i.get('success') for i in result):raise ValueError('Keyboard change failed')
            (DATA/'keyboard').write_text(v);emit('keyboardSaved',v);return
        if k in ('nativeMax','nativeMin'):
            w=next((x for x in windows() if x['id']==int(v)),None)
            if not w:return
            if k=='nativeMin':
                if w['ws']!='__i3_scratch':sway(f'[con_id={int(v)}] move scratchpad')
            elif w['ws']!='__i3_scratch':
                if not w['focus']:sway(f'[con_id={int(v)}] focus')
                screens.maximize(w,windows)
                emit('windows',windows())
            return
        return screens.display(k,v)
    global night
    if windowed and (k in ['snap','focus','close','workspace','capture','switchUser','wall','reset'] or (k=='system' and v in ['Lock','Sleep','Restart','Shut down','Log out'])):raise ValueError('Requires a UIDE login session')
    if services.service(k,v,emit):return
    if k=="sessionList":
        rows=[l.split() for l in run("loginctl","list-sessions","--no-legend").splitlines()]
        emit("sessions",[[r[0],r[2]] for r in rows if len(r)>3 and r[3]=="seat0" and r[1]!=str(os.getuid()) and r[1].isdigit() and int(r[1])>=1000]);return
    if k=="switchUser":
        if not re.fullmatch(r"[a-zA-Z0-9_-]+",str(v)):raise ValueError("Invalid session")
        sp.run([str(ROOT/'session/lock'),'--switch',str(v)],check=True)
        return
    if k=='activate' and not windowed:
        w=next((x for x in windows() if x['id']==int(v)),None)
        if w:sway(f'[con_id={int(v)}] '+('scratchpad show' if w['ws']=='__i3_scratch' else 'focus'))
    elif k=='launch' and v in apps: apps[v].launch([],None)
    elif k=='focus':
        for w in windows():
            if w['id']==int(v):
                cmd='scratchpad show' if w['ws']=='__i3_scratch' else 'move scratchpad' if w['focus'] else 'focus'
                sway(f'[con_id={int(v)}] {cmd}')
    elif k=='close': sway(f'[con_id={int(v)}] kill')
    elif k=='workspace': sway('workspace number '+str(int(v)))
    elif k=='snap': snap(v)
    elif k=='photo':
        import base64, mimetypes
        p=local(v)
        mime=mimetypes.guess_type(p.name)[0]
        if mime not in ('image/png','image/jpeg','image/webp','image/gif','image/bmp') or not p.is_file() or p.stat().st_size>25*1024*1024: raise ValueError('Unsupported image or image exceeds 25 MB')
        emit('photo',dict(name=p.name,url='data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode('ascii')))
    elif k=='open':
        item=local(v)
        launch(PULSE if item.is_file() and item.suffix.lower() in MEDIA else 'xdg-open',str(item))
    elif k=='web': launch(sys.executable,ORBIT,'https://duckduckgo.com/?q='+urllib.parse.quote(v))
    elif k=='scene' and v in scenes and not windowed:
        p=WEB/scenes[v]
        (DATA/'wall').write_text('@'+v)
        GLib.idle_add(wallpaper,p)
        emit('accent','' if v=='Flow' else accent(p))
    elif k=='wall':
        p=local(v)
        if p.suffix.lower() not in ['.png','.jpg','.jpeg','.webp']: raise ValueError('Choose an image')
        GLib.idle_add(wallpaper,p)
        (DATA/'wall').write_text(v)
        emit('accent',accent(p))
    elif k=='reset':
        (DATA/'wall').unlink(missing_ok=True)
        GLib.idle_add(wallpaper,WEB/'Flow.jpg')
        emit('accent','')
    elif k=='brightness': launch('brightnessctl','set',str(max(2,min(100,int(v))))+'%')
    elif k=='volume': launch('wpctl','set-volume','@DEFAULT_AUDIO_SINK@',str(max(0,min(100,int(v))))+'%')
    elif k=='wifi': launch('nmcli','radio','wifi','on' if v else 'off')
    elif k=='bluetooth': launch('bluetoothctl','power','on' if v else 'off')
    elif k=='airplane':
        for radio in ['wlan','bluetooth']: run('rfkill','block' if v else 'unblock',radio)
        emit('airplane',v)
    elif k=='night':
        if night and night.poll() is None: night.terminate()
        if v: night=launch('gammastep','-O','3600')
    elif k=='performance': launch('powerprofilesctl','set','performance' if v else 'balanced')
    elif k=='media' and v in ['previous','play-pause','next']: launch('playerctl',v)
    elif k=='system':
        commands={'Terminal':['foot'],'Browser':[sys.executable,ORBIT],'Media Player':[PULSE],'Network':['nm-connection-editor'],'Lock':[str(ROOT/'session/lock')],'Sleep':[str(ROOT/'session/lock'),'--sleep'],'Restart':['systemctl','reboot'],'Shut down':['systemctl','poweroff'],'Log out':['swaymsg','exit'],'Bluetooth':['blueman-manager'],'Audio':['pavucontrol'],'File manager':['thunar']}
        if v in commands: launch(*commands[v])
def accent(p):
    from PIL import Image
    import colorsys
    with Image.open(p) as im:
        rgb=im.convert('RGB').resize((32,32)).quantize(8).convert('RGB')
        _,color=max(rgb.getcolors(),key=lambda t:t[0]*(max(t[1])-min(t[1])))
        h,s,l=colorsys.rgb_to_hsv(*(i/255 for i in color))
        if s<.12:return ''
        return '#%02x%02x%02x'%tuple(round(255*i) for i in colorsys.hsv_to_rgb(h,.59,1))
def safe(k,v):
    try: action(k,v)
    except Exception as e: emit('error',str(e))
def region(opened):
    if windowed:return
    surface=win.get_surface()
    if not surface:return
    h=surface.get_height()
    bar=math.ceil(48*zoom)
    modal=opened and hitboxes is None
    area=cairo.Region(cairo.RectangleInt(0,0 if modal else max(0,h-bar),surface.get_width(),h if modal else bar))
    if opened and hitboxes:
        for x,y,width,height in hitboxes:
            area.union(cairo.Region(cairo.RectangleInt(round(x*zoom),round(y*zoom),round(width*zoom),round(height*zoom))))
    surface.set_input_region(area)
    mode=Layer.KeyboardMode.EXCLUSIVE if modal else Layer.KeyboardMode.ON_DEMAND if opened else Layer.KeyboardMode.NONE
    Layer.set_keyboard_mode(win,mode)
    if modal:view.grab_focus()
hitboxes=[]
zoomfile=DATA/('window-zoom.json' if windowed else 'shell-zoom.json')
levels=(.8,.9,1,1.1,1.25,1.5,1.75,2)
zoom=1
def shell_zoom(value):
    global zoom
    if value not in levels:return
    zoom=value
    view.set_zoom_level(zoom)
    if not windowed:
        h=math.ceil(48*zoom)
        screens.panel_height=h
        if lab and os.getenv('UIDE_LAB_DIR'):
            from lab.layout import layout
            layout(Path(os.environ['UIDE_LAB_DIR'])/'rc.xml',zoom,screens.panel_output)
            launch('labwc','--reconfigure')
        else:
            spacer.set_default_size(1,h)
            Layer.set_exclusive_zone(spacer,h)
        scroll.set_margin_bottom(h)
        region(opened)

def message(manager,val):
    global opened,deskitems,hitboxes,location_until
    if view.get_uri()!=URL:return
    k,v=json.loads(val.to_string())
    if k=='requestLocation':
        location_until=time.monotonic()+12
    elif k=='flowLayer':
        set_flow_layer(v)
    elif k in ['termStart','termStop','termInput','termSize']:
        try:
            if k=='termStart':terminal.start()
            if k=='termStop':terminal.stop()
            if k=='termInput':terminal.input(v)
            if k=='termSize':terminal.resize(v)
        except Exception as e:emit('error',str(e))
    elif k=='zoom' and v in levels:
        screen.write(zoomfile,v)
        shell_zoom(v)
        emit('zoom',v)
    elif k=='desktopPrefs':
        if len(v)!=3 or v[2] not in ('','Prism-','Ink-'):return
        if v!=deskprefs:deskprefs[:]=v;deskitems=None
    elif k=='hitboxes':
        hitboxes=v
        region(opened)
    elif k=='overlay':
        opened=bool(v)
        region(opened)
    elif k=='ready':
        deskitems=None
        view.set_zoom_level(zoom)
        notes=DATA/'notes.txt'
        emit('places',[p.name for p in HOME.iterdir() if p.name in ['Desktop','Documents','Downloads','Pictures','Music','Videos'] and p.is_dir()])
        emit('init',dict(windowed=windowed,scene=next((k for k,n in scenes.items() if WEB/n==bg),'Custom'),lab=lab,zoom=zoom,keyboard=(DATA/'keyboard').read_text() if (DATA/'keyboard').exists() else '',user=pwd.getpwuid(os.getuid()).pw_name,apps=catalog,notes=notes.read_text() if notes.exists() else '',accent=accent(bg) if bg!=WEB/'Flow.jpg' else ''))
        region(False)
    elif k=="notes":
        (DATA/"notes.tmp").write_text(v)
        (DATA/"notes.tmp").replace(DATA/"notes.txt")
    else: threading.Thread(target=safe,args=(k,v),daemon=True).start()
def incoming(*args):
    key=sock.recv(64).decode()
    if key in ['maximize','minimize','closeWindow','left','right','down'] and not opened:
        threading.Thread(target=safe,args=('wmKey',key),daemon=True).start()
    else:emit('key',key)
    return True
def activate(app):
    global win,view,opened,spacer,bg
    opened=False
    if not windowed:
        settings=Gtk.Settings.get_default()
        settings.set_property('gtk-cursor-theme-name','UIDE-Prism')
        settings.set_property('gtk-cursor-theme-size',32)
    load_catalog()
    if not windowed and not lab:
        try:screens.restore()
        except Exception as e:print(e,flush=True)
    if not windowed and not lab and (DATA/'keyboard').exists():
        k=(DATA/'keyboard').read_text()
        if k in ('at','de','us','gb','tr'):sway('input type:keyboard xkb_layout '+k)
    bg=WEB/'Flow.jpg'
    if (DATA/'wall').exists():
        try:
            choice=(DATA/'wall').read_text()
            custom=WEB/scenes[choice[1:]] if choice.startswith('@') and choice[1:] in scenes else local(choice)
            if custom.is_file():bg=custom
        except ValueError:pass
    win=Gtk.ApplicationWindow(application=app)
    win.set_title("UIOS · UIDE 4 RC5")
    win.set_default_size(1200,780)
    if windowed:
        header=Gtk.HeaderBar()
        win.set_titlebar(header)
    wallpaper(bg)
    style=Gtk.CssProvider()
    style.load_from_data(b'window {background:transparent;} .deskicon {background:transparent;color:white;text-shadow:0 1px 3px black;border:none;box-shadow:none;padding:4px;} .deskicon:hover {background:rgba(255,255,255,.2);}')
    Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(),style,800)
    if not windowed:
        spacer=Gtk.ApplicationWindow(application=app)
        monitor=Gdk.Display.get_default().get_monitors().get_item(0)
        screens.panel_output=monitor.get_connector()
        for w in [spacer,win]:
            Layer.init_for_window(w)
            Layer.set_monitor(w,monitor)
            Layer.set_namespace(w,'uide')
            Layer.set_layer(w,Layer.Layer.TOP)
            for edge in [Layer.Edge.LEFT,Layer.Edge.RIGHT,Layer.Edge.BOTTOM]: Layer.set_anchor(w,edge,True)
        spacer.set_default_size(1,48)
        Layer.set_exclusive_zone(spacer,48)
        if not (lab and os.getenv('UIDE_LAB_DIR')):spacer.present()
        Layer.set_anchor(win,Layer.Edge.TOP,True)
        Layer.set_exclusive_zone(win,-1)
    view=WebKit.WebView()
    view.connect("permission-request",permission)
    transparent=Gdk.RGBA()
    transparent.parse("rgba(0,0,0,0)")
    view.set_background_color(transparent)
    manager=view.get_user_content_manager()
    manager.connect('script-message-received::uide',message)
    manager.register_script_message_handler('uide',None)
    view.connect('context-menu',lambda *a:True)
    def policy(web,decision,kind):
        if kind in (WebKit.PolicyDecisionType.NAVIGATION_ACTION,WebKit.PolicyDecisionType.NEW_WINDOW_ACTION):
            if decision.get_navigation_action().get_request().get_uri()!=URL:
                decision.ignore()
                return True
        return False
    view.connect('decide-policy',policy)
    win.set_child(view)
    win.present()
    win.get_surface().connect('layout',lambda *args: region(opened))
    region(False)
    try:shell_zoom(json.loads(zoomfile.read_text()) if zoomfile.is_file() else 1)
    except (OSError,ValueError) as exc:print(exc,flush=True)
    view.load_uri(URL)
    if not windowed:
        GLib.io_add_watch(sock.fileno(),GLib.IO_IN,incoming)
        import notifications
        notifications.register(emit)
    if lab:threading.Thread(target=listen_lab,daemon=True).start()
    threading.Thread(target=metrics,daemon=True).start()
    threading.Thread(target=worker,daemon=True).start()
app=Gtk.Application(application_id='org.uide.WebShell',flags=Gio.ApplicationFlags.NON_UNIQUE)
app.connect('activate',activate)
app.run([])
if helper and helper.poll() is None:helper.terminate()
terminal.stop()
