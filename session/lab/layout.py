"""Generate Labwc's work area and persist monitor scales by connector."""
import os, json, subprocess, sys, time, math, tempfile
from pathlib import Path
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parent
data=Path(os.environ.get('XDG_DATA_HOME',Path.home()/'.local/share'))/'uide'
data.mkdir(parents=True,exist_ok=True)
def read(path,default):
    try:return json.loads(path.read_text())
    except (ValueError,OSError):return default
def save(path,text):
    with tempfile.NamedTemporaryFile('w',dir=path.parent,delete=False) as f:f.write(text)
    os.replace(f.name,path)
def layout(path,scale,connector=None):
    tree=ET.parse(root/'rc.xml')
    margin=ET.SubElement(tree.getroot(),'margin',top='0',left='0',right='0',bottom=str(math.ceil(48*scale)))
    if connector:margin.set('output',connector)
    save(path,ET.tostring(tree.getroot(),encoding='unicode'))
def monitor():
    path=data/'lab-scales.json'
    known=read(path,{})
    if not isinstance(known,dict):known={}
    active=set()
    while Path(os.environ['XDG_RUNTIME_DIR'],os.environ['WAYLAND_DISPLAY']).exists():
        try:
            rows=json.loads(subprocess.check_output(['wlr-randr','--json'],timeout=3))
            now={}
            for r in rows:
                if not r.get('enabled'):continue
                key=json.dumps([r['name'],r.get('make'),r.get('model'),r.get('serial')])
                value=float(r['scale'])
                if key not in active and key in known and .5<=float(known[key])<=4 and value!=known[key]:
                    subprocess.run(['wlr-randr','--output',r['name'],'--scale',str(float(known[key]))],check=True,timeout=4)
                    value=known[key]
                now[key]=value
            active=set(now)
            if any(known.get(k)!=v for k,v in now.items()):
                known.update(now)
                save(path,json.dumps(known))
        except (ValueError,TypeError,KeyError,OSError,subprocess.SubprocessError) as exc:print(exc,flush=True)
        time.sleep(2)
if __name__=='__main__':
    if sys.argv[1]=='watch':monitor()
    else:
        z=read(data/'shell-zoom.json',1)
        layout(Path(sys.argv[1]),z if z in (.8,.9,1,1.1,1.25,1.5,1.75,2) else 1)
