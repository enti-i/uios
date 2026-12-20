"""Transactional display profiles and floating window placement."""
import json,re,threading,os,tempfile,time
from pathlib import Path

def write(path,data):
    with tempfile.NamedTemporaryFile('w',dir=path.parent,delete=False) as f:
        json.dump(data,f)
    os.replace(f.name,path)

def mode(m):
    return f"{m['width']}x{m['height']}@{m['refresh']/1000:.3f}Hz" if m else ''

def profile(outputs):
    return json.dumps(sorted([[o.get(k) for k in ('name','make','model','serial')] for o in outputs]))

def config(o):
    return dict(name=o['name'],mode=mode(o.get('current_mode')),scale=o['scale'],
                transform=o['transform'],x=o['rect']['x'],y=o['rect']['y'])

def command(o,v):
    name=o['name']
    if not re.fullmatch(r'[A-Za-z0-9_.-]+',name):raise ValueError('Invalid output')
    choices=[mode(m) for m in o.get('modes',[])]+[mode(o.get('current_mode'))]
    m=v['mode']
    if m not in choices:raise ValueError('Refresh the monitor list first')
    scale=float(v['scale'])
    x,y=int(v['x']),int(v['y'])
    t=v['transform']
    if not .5<=scale<=4 or t not in ('normal','90','180','270','flipped','flipped-90','flipped-180','flipped-270') or max(abs(x),abs(y))>32000:raise ValueError('Invalid monitor settings')
    return f"output {name} "+(f"mode {m} " if m else '')+f"scale {scale} transform {t} pos {x} {y}"

class Screens:
    def __init__(self,data,run,sway,emit):
        self.path=data/'screens.json'
        self.run,self.sway,self.emit=run,sway,emit
        self.lock=threading.RLock()
        self.timer=self.old=None
        self.saved={}
        self.last=None
    def outputs(self):
        return [o for o in json.loads(self.run('swaymsg','-t','get_outputs','-r')) if o.get('active')]
    def execute(self,cmd):
        r=json.loads(self.sway(cmd) or '[]')
        if not r or not all(i.get('success') for i in r):raise ValueError('Sway rejected the layout')
    def send(self):
        self.emit('displayInfo',self.outputs())
    def restore(self):
        with self.lock:
            os=self.outputs()
            key=profile(os)
            if self.old or self.last==key:return
            self.last=key
            if self.path.exists():
                settings=json.loads(self.path.read_text()).get(key,{})
                cmds=[command(o,settings[o['name']]) for o in os if o['name'] in settings]
                if cmds:self.execute('; '.join(cmds))
            self.send()
    def undo(self,token=None):
        with self.lock:
            if not self.old or (token and self.timer is not token):return
            self.timer.cancel()
            old=self.old
            self.timer=self.old=None
            try:
                if profile(self.outputs())==profile(old):
                    self.execute('; '.join(command(o,config(o)) for o in old))
            finally:
                self.emit('displayPending',False)
                self.send()
    def display(self,k,v):
        with self.lock:
            if k=='displayUndo':return self.undo()
            os=self.outputs()
            if k=='displayApply':
                if self.old:raise ValueError('Confirm or revert the previous change')
                o=next((x for x in os if x['name']==v['name']),None)
                if not o:raise ValueError('Monitor disconnected')
                cmd=command(o,v)
                self.old=os
                def expire():
                    try:self.undo(timer)
                    except Exception as e:self.emit('error',str(e))
                timer=self.timer=threading.Timer(20,expire)
                timer.daemon=True
                timer.start()
                try:self.execute(cmd)
                except Exception:
                    self.undo()
                    raise
                self.emit('displayPending',True)
            if k=='displayKeep':
                if not self.old:return
                if profile(os)!=profile(self.old):
                    self.undo()
                    raise ValueError('Monitor configuration changed')
                data=json.loads(self.path.read_text()) if self.path.exists() else {}
                data[profile(os)]={o['name']:config(o) for o in os}
                write(self.path,data)
                self.timer.cancel()
                self.timer=self.old=None
                self.emit('displayPending',False)
                self.emit('notification',['Display','Layout saved for this monitor setup'])
            self.send()
    panel_output=None
    panel_height=48
    def workarea(self,w):
        spaces=json.loads(self.run('swaymsg','-r','-t','get_workspaces'))
        ws=next((x for x in spaces if x['name']==w['ws']),None)
        if not ws:raise ValueError('This window is no longer on the workspace')
        r=ws['rect'].copy()
        bounds=w.get('output_rect')
        if bounds:
            # Sway may already exclude a layer-shell zone. Intersect, never subtract twice.
            panel=self.panel_height if w.get('output')==self.panel_output else 0
            bottom=min(r['y']+r['height'],bounds['y']+bounds['height']-panel)
            right=min(r['x']+r['width'],bounds['x']+bounds['width'])
            r['x']=max(r['x'],bounds['x'])
            r['y']=max(r['y'],bounds['y'])
            r['height']=bottom-r['y']
            r['width']=right-r['x']
        if r['width']<100 or r['height']<64:raise ValueError('Invalid work area')
        return r
    def maximize(self,w,read_windows=None):
        with self.lock:
            i=int(w['id'])
            prefix=f'[con_id={i}] '
            if w['full']:
                self.execute(prefix+'fullscreen disable')
                return
            old=self.saved.get(i)
            if old:
                rect,floating=old
                rect=rect.copy()
                area=self.workarea(w)
                for pos,size in (('x','width'),('y','height')):
                    rect[size]=min(rect[size],area[size])
                    rect[pos]=max(area[pos],min(rect[pos],area[pos]+area[size]-rect[size]))
            else:
                rect=self.workarea(w)
                floating=True
            x,y,width,height=[int(rect[j]) for j in ('x','y','width','height')]
            if floating:
                if not w['floating']:self.execute(prefix+'floating enable')
                self.execute(prefix+f'resize set width {width} px height {height} px')
                self.execute(prefix+f'move absolute position {x} px {y} px')
            else:self.execute(prefix+'floating disable')
            if read_windows and floating:
                # A client can clamp its geometry. Check the actual outer rectangle.
                def observe():
                    time.sleep(.09)
                    return next((v['rect'] for v in read_windows() if v['id']==i),None)
                actual=observe()
                if not actual:return
                def differs(r):
                    return any(abs(r[k]-rect[k])>3 for k in ('x','y','width','height'))
                if differs(actual):
                    dw=width-actual['width'];dh=height-actual['height']
                    rw=max(100,width+(dw if abs(dw)<90 else 0))
                    rh=max(64,height+(dh if abs(dh)<90 else 0))
                    self.execute(prefix+f'resize set width {rw} px height {rh} px')
                    self.execute(prefix+f'move absolute position {x} px {y} px')
                    actual=observe()
                    if actual and actual==w['rect'] and differs(actual):
                        raise ValueError('The application did not accept the requested size')
                    if actual and differs(actual):
                        self.emit('notification',['Window size','The client or compositor limited this window to '+str(actual['width'])+' × '+str(actual['height'])])
            if old:self.saved.pop(i,None)
            else:
                original=w['rect'].copy()
                if all(abs(original[k]-rect[k])<=3 for k in ('width','height')):
                    for key,axis in [('width','x'),('height','y')]:
                        original[key]=round(rect[key]*.75)
                        original[axis]=rect[axis]+(rect[key]-original[key])//2
                self.saved[i]=(original,w['floating'])
