import os,tempfile,sys,json
from pathlib import Path
from unittest.mock import patch
with tempfile.TemporaryDirectory() as td:
    os.environ.update(XDG_DATA_HOME=td,XDG_RUNTIME_DIR=td,WAYLAND_DISPLAY='wayland-2')
    sys.path.insert(0,'session/lab')
    import layout as m
    path=Path(td)/'rc.xml'
    for z,b in zip([.8,.9,1,1.1,1.25,1.5,1.75,2],[39,44,48,53,60,72,84,96]):
        m.layout(path,z,'DP-1')
        root=m.ET.parse(path)
        assert root.find('margin').get('bottom')==str(b)
        assert root.find('margin').get('output')=='DP-1'
    socket=Path(td)/'wayland-2'
    for scale in [1.5,1]:
        socket.touch()
        with patch.object(m.subprocess,'check_output',return_value=json.dumps([dict(enabled=True,name='DP-1',scale=scale)])),patch.object(m.subprocess,'run') as apply,patch.object(m.time,'sleep',side_effect=lambda _:socket.unlink()):
            m.monitor()
            if scale==1:assert apply.call_args.args[0][-1]=='1.5'
    print('Scale and margins PASS')
