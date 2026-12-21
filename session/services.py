"""User-session services. No privileged daemon or listening network port."""
import os,pty,fcntl,struct,termios,threading,base64,shutil,json,subprocess as sp,signal,select,time,re,stat
from pathlib import Path
from gi.repository import Gio, GLib
HOME=Path.home().resolve()
def local(path):
    if not isinstance(path,str) or not path or path.startswith('/') or '..' in Path(path).parts:raise ValueError('Invalid home path')
    p=HOME
    for part in Path(path).parts:
        p=p/part
        if p.is_symlink():raise ValueError('Use the external file manager for symbolic links')
    return p
def listing(path):
    p=local(path)
    items=[]
    for f in p.iterdir():
        try:
            s=f.lstat()
            if stat.S_ISREG(s.st_mode) or stat.S_ISDIR(s.st_mode):
                items.append(dict(name=f.name,uri=f.as_uri(),path=str(f.relative_to(HOME)),dir=f.is_dir(),mtime=s.st_mtime,size=s.st_size))
        except OSError:continue
    return dict(path=path,items=items)
def change(v):
    dest=local(v['folder']);kind=v['kind'];name=v['name']
    if kind in ('file','folder','rename') and (name in ('','.','..') or '/' in name):raise ValueError('Invalid filename')
    if kind=='folder':(dest/name).mkdir()
    elif kind=='file':(dest/name).touch(exist_ok=False)
    elif kind in ('trash','copy','cut','rename'):
        for src in v['paths']:
            p=local(src)
            if p==HOME:raise ValueError('Home cannot be moved')
            if kind=='trash':
                Gio.File.new_for_path(str(p)).trash(None)
                continue
            target=dest/(name if kind=='rename' else p.name)
            if os.path.lexists(target) or p in target.parents:raise ValueError('Destination exists or is within the source')
            if kind=='copy' and p.is_dir():shutil.copytree(p,target,symlinks=True)
            else:
                file=Gio.File.new_for_path(str(p))
                other=Gio.File.new_for_path(str(target))
                if kind=='copy':file.copy(other,Gio.FileCopyFlags.NOFOLLOW_SYMLINKS,None,None,None)
                else:file.move(other,Gio.FileCopyFlags.NOFOLLOW_SYMLINKS,None,None,None)
def invoke(*args,check=False,secret=None,timeout=8):
    try:
        r=sp.run(args,input=secret,stdout=sp.PIPE,stderr=sp.PIPE,text=True,timeout=timeout,env={**os.environ,'LC_ALL':'C.UTF-8'})
        if r.returncode and check:raise ValueError(args[0]+' could not complete this action. Check permissions and service availability.')
        return r.stdout.strip()
    except (OSError,sp.TimeoutExpired):
        if check:raise ValueError(args[0]+' unavailable or timed out')
        return ''
def sound():
    out={}
    for t in ['sinks','sources','sink-inputs','source-outputs']:
        ls=json.loads(invoke('pactl','-f','json','list',t) or '[]')
        default=invoke('pactl','get-default-'+t[:-1]) if t in ['sinks','sources'] else ''
        out[t]=[]
        for d in ls:
            if t=='sources' and d['name'].endswith('.monitor'):continue
            props=d.get('properties',{})
            levels=[float(c['value_percent'].strip('%')) for c in d.get('volume',{}).values()]
            out[t].append(dict(name=d.get('description') or props.get('application.name') or props.get('media.name') or t,
                id=d['index'],active=d.get('name')==default,muted=d.get('mute',False),volume=round(sum(levels)/len(levels)) if levels else None,route=d.get('sink',d.get('source'))))
    return out
def scan(page):
    wifi=[];bt=[]
    if page in ('Network','Scan'):
        if page=='Scan':invoke('nmcli','device','wifi','rescan')
        for line in invoke('nmcli','-t','--escape','no','-f','IN-USE,BSSID,SIGNAL,SECURITY,SSID','device','wifi','list').splitlines():
            m=re.match(r'^(.*?):([0-9A-Fa-f:]{17}):(\d+):([^:]*):(.*)$',line)
            if not m or not m[5]:continue
            wifi.append(dict(active=m[1]=='*',id=m[2],strength=m[3],security=m[4],name=m[5]))
    if page in ('Bluetooth','Discover'):
        if page=='Discover':invoke('bluetoothctl','--timeout','4','scan','on')
        paired=invoke('bluetoothctl','devices','Paired');connected=invoke('bluetoothctl','devices','Connected')
        for line in invoke('bluetoothctl','devices').splitlines():
            bits=line.split(' ',2)
            if len(bits)==3:bt.append(dict(id=bits[1],name=bits[2],paired=bits[1] in paired,connected=bits[1] in connected))
    s=sound()
    return dict(wifi=wifi,bt=bt,outputs=s['sinks'],sound=s,ip=invoke('hostname','-I') or invoke('nmcli','-g','IP4.ADDRESS','device','show'))
class Shell:
    def __init__(self,emit):
        self.emit=emit;self.process=None;self.fd=None
    def start(self):
        self.stop()
        master,slave=pty.openpty()
        shell=os.environ.get('SHELL','/bin/sh')
        try:
            self.process=sp.Popen(['setsid','--ctty',shell,'-i'],stdin=slave,stdout=slave,stderr=slave,cwd=HOME,env={**os.environ,'TERM':'xterm-256color','COLORTERM':'truecolor'})
        finally:os.close(slave)
        self.fd=master
        self.resize([24,80])
        def read(proc):
            try:
                while self.process is proc:
                    if not select.select([master],[],[],.3)[0]:continue
                    data=os.read(master,16384)
                    if not data:break
                    if self.process is proc:self.emit('term',base64.b64encode(data).decode())
            except OSError:pass
            finally:
                os.close(master)
                if self.process is proc:
                    self.fd=None;self.emit('termEnd',True)
                proc.wait()
        threading.Thread(target=read,args=(self.process,),daemon=True).start()
    def resize(self,size):
        if self.fd is not None:fcntl.ioctl(self.fd,termios.TIOCSWINSZ,struct.pack('HHHH',*size,0,0))
    def stop(self):
        proc=self.process;self.process=None;self.fd=None
        if proc and proc.poll() is None:proc.send_signal(signal.SIGHUP)
    def input(self,s):
        if self.fd is not None:os.write(self.fd,s.encode())
def images():
    p=Path(GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_PICTURES) or HOME/'Pictures')
    p.mkdir(parents=True,exist_ok=True)
    return p
def capture(v):
    delay,mode,cursor,clipboard=v
    time.sleep(.45+min(max(int(delay),0),10))
    args=['grim']
    if cursor:args+=['-c']
    if mode=='region':
        g=invoke('slurp',timeout=90)
        if not g:return
        args+=['-g',g]
    elif mode=='window':
        def locate(n):
            if n.get('focused') and n.get('type') in ['con','floating_con']:return n['rect']
            for child in n.get('nodes',[])+n.get('floating_nodes',[]):
                r=locate(child)
                if r:return r
        r=locate(json.loads(invoke('swaymsg','-t','get_tree','-r')))
        if not r:raise ValueError('Focus a native application first.')
        args+=['-g',f"{r['x']},{r['y']} {r['width']}x{r['height']}"]
    dest=images()/('Screenshot-'+str(time.time_ns())+'.png')
    invoke(*args,str(dest),check=True)
    if clipboard:sp.run(['wl-copy','--type','image/png'],input=dest.read_bytes(),check=True)
    return str(dest)
STORE={'org.mozilla.firefox','org.libreoffice.LibreOffice','org.gimp.GIMP','org.videolan.VLC','org.kde.krita','org.inkscape.Inkscape','org.audacityteam.Audacity','com.obsproject.Studio','org.blender.Blender','org.kde.kdenlive'}
STORE.update(['org.mozilla.Thunderbird', 'org.signal.Signal', 'com.github.tchx84.Flatseal', 'com.usebottles.bottles', 'org.gnome.baobab', 'com.github.jeromerobert.pdfarranger', 'fr.handbrake.ghb', 'md.obsidian.Obsidian', 'com.valvesoftware.Steam', 'com.spotify.Client'])
def latest_files():
    """Only direct children of Home and standard places, with a work limit."""
    import heapq
    rows=[]
    for name in ('.','Documents','Downloads','Pictures','Music','Videos','Desktop'):
        try:
            root=local(name)
            with os.scandir(root) as items:
                for i,item in enumerate(items):
                    if i>=1500:break
                    try:
                        if item.name.startswith('.') or not item.is_file(follow_symlinks=False):continue
                        s=item.stat(follow_symlinks=False)
                        rows.append(dict(name=item.name,path=str(Path(item.path).relative_to(HOME)),mtime=s.st_mtime))
                    except OSError:continue
        except (ValueError,OSError):continue
    return heapq.nlargest(8,rows,key=lambda r:r['mtime'])

def file_peek(path):
    p=local(path)
    if p.is_dir():
        import itertools
        with os.scandir(p) as items:
            names=[a.name for a in itertools.islice(items,80) if not a.name.startswith('.') and not a.is_symlink()]
        return dict(text='\n'.join(sorted(names)[:15]) or 'No visible items')
    if not p.is_file():return {}
    ext=p.suffix.lower()
    if ext in ('.jpg','.jpeg','.png','.webp','.gif','.bmp') and p.stat().st_size<=25000000:
        from PIL import Image,ImageOps
        from io import BytesIO
        with Image.open(p) as im:
            if im.width*im.height>24000000:return dict(text='Image too large for preview')
            im.thumbnail((520,480))
            buf=BytesIO()
            ImageOps.exif_transpose(im).convert('RGB').save(buf,'JPEG',quality=84)
            return dict(image=base64.b64encode(buf.getvalue()).decode())
    if ext in ('.md','.txt','.csv','.json','.html','.css','.py','.js','.rs','.log','.toml','.xml','.yaml','.yml','.sh'):
        with p.open('rb') as stream:data=stream.read(4097)
        if b'\x00' not in data:
            return dict(text=data[:4096].decode('utf-8','replace')+('…' if len(data)>4096 else ''))
    return dict(text='Open in the default app to view this file.')

def scan_usage(token):
    """Report logical file sizes. Do not follow links or read file contents."""
    import heapq
    sizes={}
    largest=[]
    total=count=seen=0
    partial=False
    limit=time.monotonic()+4
    pending=[HOME]
    while pending:
        path=pending.pop()
        if seen>=50000 or time.monotonic()>limit:
            partial=True
            break
        try:
            with os.scandir(path) as entries:
                for entry in entries:
                    if seen>=50000 or time.monotonic()>limit:
                        partial=True
                        break
                    seen+=1
                    if entry.name.startswith('.') or entry.is_symlink():continue
                    if entry.is_dir(follow_symlinks=False):
                        pending.append(Path(entry.path))
                    elif entry.is_file(follow_symlinks=False):
                        size=entry.stat(follow_symlinks=False).st_size
                        rel=Path(entry.path).relative_to(HOME)
                        key=rel.parts[0] if len(rel.parts)>1 else '.'
                        count+=1
                        total+=size
                        sizes[key]=sizes.get(key,0)+size
                        heapq.heappush(largest,(size,str(rel)))
                        if len(largest)>20:heapq.heappop(largest)
        except OSError:partial=True
    rows=[dict(path=p,name=Path(p).name,size=n) for n,p in sorted(largest,reverse=True)]
    return dict(id=token,groups=list(sizes.items()),rows=rows,count=count,total=total,partial=partial)

def read_pair(payload):
    token,paths=payload
    try:
        if len(paths)!=2:raise ValueError
        rows=[]
        for path in paths:
            p=local(path)
            if not p.is_file() or p.suffix.lower() not in ('.md','.txt','.csv','.json','.html','.css','.py','.js','.rs','.log','.toml','.xml','.yaml','.yml','.sh'):raise ValueError
            with p.open('rb') as f:data=f.read(65537)
            if len(data)>65536 or b'\x00' in data:raise ValueError
            rows.append(dict(name=p.name,text=data.decode('utf-8-sig')))
        return dict(id=token,rows=rows)
    except (ValueError,OSError):
        return dict(id=token,error='Select two readable UTF-8 text files of up to 64 KiB each.')

def service(k,v,emit):
    def checked(*args):return invoke(*args,check=True)
    if k=='usage':emit('usage',scan_usage(v))
    elif k=='pair':emit('pair',read_pair(v))
    elif k=='latestFiles':emit('latestFiles',latest_files())
    elif k=='filePeek':
        token,path=v
        try:result=file_peek(path)
        except (ValueError,OSError):result=dict(text='Preview unavailable')
        emit('filePeek',dict(id=token,**result))
    elif k=='files':emit('files',listing(v))
    elif k=='change':
        try:change(v)
        finally:emit('files',listing(v.get('refresh',v['folder'])))
    elif k=='externalFolder':sp.Popen(['xdg-open',str(local(v))])
    elif k=='nativeTrash':sp.Popen(['gio','open','trash:///'])
    elif k=='savePNG':
        path=images()/('Paint-'+str(time.time_ns())+'.png')
        path.write_bytes(base64.b64decode(v.split(',',1)[1],validate=True))
        emit('notification',['Paint',str(path)])
    elif k=='capture':
        path=capture(v)
        if path:emit('notification',['Screenshot saved',path])
    elif k=='export':
        title,data,ext=v
        if ext not in ['csv','txt','html','md']:raise ValueError('Unsupported export')
        folder=Path(GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DOCUMENTS) or HOME/'Documents')
        folder.mkdir(parents=True,exist_ok=True)
        p=folder/(re.sub(r'[^\w -]','',title)[:65]+'-'+str(time.time_ns())+'.'+ext)
        with p.open('x') as out:out.write(data)
        emit('notification',['Exported',str(p)])
    elif k=='devices':emit('devices',scan(v))
    elif k=='wifiJoin':
        mac,password,active=v
        if not re.fullmatch('[a-fA-F0-9:]{17}',mac):raise ValueError('Invalid network')
        if active:
            iface=next((x.split(':')[1] for x in invoke('nmcli','-t','-f','IN-USE,DEVICE','device','wifi','list').splitlines() if x.startswith('*:')),None)
            if iface:checked('nmcli','device','disconnect',iface)
        else:
            invoke('nmcli','--wait','25','--ask','device','wifi','connect',mac,secret=password+'\n',timeout=30,check=True)
        emit('devices',scan('Network'))
    elif k=='bt':
        mac,mode=v
        if mode not in ['pair','connect','disconnect'] or not re.fullmatch('[a-fA-F0-9:]{17}',mac):raise ValueError('Invalid device')
        invoke('bluetoothctl',mode,mac,check=True,timeout=30)
        emit('devices',scan('Bluetooth'))
    elif k=='sound':
        kind,op,idx,val=v
        if kind not in ['sink','source','sink-input','source-output']:raise ValueError('Unknown audio endpoint')
        idx=str(int(idx))
        if op=='volume':checked('pactl','set-'+kind+'-volume',idx,str(min(100,max(0,int(val))))+'%')
        if op=='mute':checked('pactl','set-'+kind+'-mute',idx,'toggle')
        if op=='default' and kind in ['sink','source']:checked('pactl','set-default-'+kind,idx)
        if op=='route' and kind in ['sink-input','source-output']:checked('pactl','move-'+kind,idx,str(int(val)))
        emit('devices',scan('Audio'))
    elif k in ['mic','mute']:checked('wpctl','set-mute','@DEFAULT_AUDIO_SOURCE@' if k=='mic' else '@DEFAULT_AUDIO_SINK@','1' if v else '0')
    elif k=='profile' and v in ['balanced','performance','power-saver']:checked('powerprofilesctl','set',v)
    elif k=='store':
        op,app=v
        if op=='list' and not shutil.which('flatpak'):raise ValueError('Flatpak unavailable')
        if op!='list' and app not in STORE:raise ValueError('Unknown app')
        if op=='install':
            if 'flathub' not in invoke('flatpak','remotes','--user','--columns=name').splitlines():
                checked('flatpak','remote-add','--user','--if-not-exists','flathub','https://flathub.org/repo/flathub.flatpakrepo')
            invoke('flatpak','install','--user','-y','--noninteractive','flathub',app,timeout=1800,check=True)
        if op in ['uninstall','update']:invoke('flatpak',op,'--user','-y','--noninteractive',app,timeout=1800,check=True)
        if op=='run':sp.Popen(['flatpak','run',app])
        emit('installed',checked('flatpak','list','--user','--app','--columns=application').splitlines())
    elif k=='office' and v in ['writer','calc','impress']:sp.Popen(['libreoffice','--'+v])
    else:return False
    return True

def find_files(v,emit):
    """Bounded filename search, no content indexing and no following links."""
    token,query,folder=v
    q=str(query).strip().casefold()
    if not 2<=len(q)<=120:raise ValueError('Enter 2–120 characters')
    base=local(folder)
    results=[]
    limit=time.monotonic()+4
    pending=[base]
    while pending:
        path=pending.pop()
        try:
            with os.scandir(path) as entries:
                for e in entries:
                    if time.monotonic()>limit or len(results)>=150:
                        emit('matches',[token,results,True])
                        return
                    if e.name.startswith('.') or e.is_symlink():continue
                    p=Path(e.path)
                    directory=e.is_dir(follow_symlinks=False)
                    if directory and e.name not in ('node_modules','__pycache__'):pending.append(p)
                    if q in e.name.casefold() and (directory or e.is_file(follow_symlinks=False)):
                        info=e.stat(follow_symlinks=False)
                        results.append(dict(path=str(p.relative_to(HOME)),name=e.name,dir=directory,size=0 if directory else info.st_size,mtime=info.st_mtime))
        except OSError:continue
    emit('matches',[token,results,False])
