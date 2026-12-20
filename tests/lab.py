import ast,io,json,sys,types
from pathlib import Path
import xml.etree.ElementTree as ET
root=ET.parse('session/lab/rc.xml')
for key in ('A-F10','W-Up'):
 assert root.find(f'.//keybind[@key="{key}"]/action').get('name')=='ToggleMaximize'
src=ast.parse(Path('session/lab/bridge.py').read_text())
src.body=[n for n in src.body if isinstance(n,ast.FunctionDef)]
class Client:
 def __init__(self):self.mx=False;self.active=False;self.mini=False
 def is_skip_tasklist(self):return False
 def get_name(self):return 'Browser'
 def get_class_ids(self):return ['browser']
 def is_active(self):return self.active
 def is_maximized(self):return self.mx
 def is_fullscreen(self):return False
 def is_minimized(self):return self.mini
 def set_maximized(self,v):self.mx=v
 def set_minimized(self,v):self.mini=v
 def activate(self,seat,time):self.active=True
w=Client()
scope=dict(json=json,serial=0,current={},last=None,screen=types.SimpleNamespace(get_windows=lambda:[w],get_active_window=lambda:w))
exec(compile(src,'bridge.py','exec'),scope)
scope['refresh']()
for k,v,mx in [('nativeMax',1,True),('nativeMax',1,False),('wmKey','maximize',True),('nativeMin',1,True),('activate',1,True)]:
 scope['sys']=types.SimpleNamespace(stdin=io.StringIO(json.dumps([k,v])))
 scope['handle']()
 assert w.mx==mx and w.active
 assert w.mini==(k=='nativeMin')
print('Labwc binding + mock window PASS')
