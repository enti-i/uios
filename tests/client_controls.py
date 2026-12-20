"""Run the host input-region code with real Cairo, without a compositor."""
import ast,cairo
from pathlib import Path
from types import SimpleNamespace
source=Path('session/host.py').read_text()
assert 'uide-controls' not in source and 'button_bar' not in source
assert 'border csd' not in Path('session/config').read_text()
assert '<decoration>client</decoration>' in Path('session/lab/rc.xml').read_text()
node=next(n for n in ast.parse(source).body if getattr(n,'name',None)=='region')
exec(compile(ast.Module(body=[node],type_ignores=[]),'host.py','exec'))
class Surface:
    def get_width(self):return 1920
    def get_height(self):return 1200
    def set_input_region(self,r):self.r=r
surface=Surface()
windowed=False
win=SimpleNamespace(get_surface=lambda:surface)
Layer=SimpleNamespace(KeyboardMode=SimpleNamespace(NONE=0,ON_DEMAND=1,EXCLUSIVE=2),set_keyboard_mode=lambda *_:None)
view=SimpleNamespace(grab_focus=lambda:None)
for zoom in [1,1.25,1.5,2]:
    hitboxes=[]
    region(False)
    assert surface.r.contains_point(960,1199)
    assert not surface.r.contains_point(1900,20)
    hitboxes=[[100,100,400,300]]
    region(True)
    assert surface.r.contains_point(300,300)
    assert not any(surface.r.contains_point(x,25) for x in range(1920))
    hitboxes=None
    region(True)
    assert surface.r.contains_point(1900,20)
    region(False)
    assert not surface.r.contains_point(1900,20)
print('Cairo pointer routing PASS')
