import os,tempfile,sys,time,base64
from pathlib import Path
with tempfile.TemporaryDirectory() as h:
 os.environ['HOME']=h
 os.environ['XDG_DATA_HOME']=h+'/.local/share'
 sys.path.insert(0,'session')
 import services as s
 for kind,paths,name,folder in [('folder',[],'Documents','.'),('file',[],'test','.'),('rename',['test'],'Hello','.'),('copy',['Hello'],'','Documents'),('trash',['Documents/Hello'],'','Documents')]:
  s.change(dict(kind=kind,paths=paths,name=name,folder=folder))
 assert not Path(h+'/Documents/Hello').exists()
 Path(h+'/link').symlink_to('/tmp')
 for path in ['/etc','..','link']:
  try:s.local(path);raise AssertionError
  except ValueError:pass
 out=[]
 t=s.Shell(lambda k,v:out.append(base64.b64decode(v)) if k=='term' else None);t.start();time.sleep(.4);t.resize([33,90]);t.input('printf "UIDE-%s" "$((2+3))"; stty size; exit\n');time.sleep(.6)
 print(b''.join(out)[-230:]);assert b'UIDE-5' in b''.join(out) and b'33 90' in b''.join(out)
 print('PASS')
