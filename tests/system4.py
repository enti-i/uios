import os,tempfile,sys,json,types
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,'session')
import screen
with tempfile.TemporaryDirectory() as d:
    os.environ['HOME']=d
    os.environ['XDG_CONFIG_HOME']=d+'/.config'
    import desktop,cloud
    desktop.update('link','Calc','Calculator',{'Calculator'})
    desktop.update('folder','Docs','',set())
    assert desktop.items()[1]['link']=='Calculator'
    for name in ['../bad','/etc','..']:
        try:desktop.update('file',name,'',set())
        except ValueError:pass
        else:raise AssertionError
    commands=[];events=[]
    rect=dict(x=1920,y=0,width=1600,height=852)
    m=dict(width=1920,height=1080,refresh=60000)
    output=dict(name='DP-1',rect=rect,active=True,scale=1,current_mode=m,modes=[m],transform='normal')
    def run(*args):
        return json.dumps([dict(name='2',rect=rect)] if 'get_workspaces' in args else [output])
    def sway(cmd):
        commands.append(cmd)
        return '[{"success":true}]'
    def setup():return screen.Screens(Path(d),run,sway,lambda k,v:events.append((k,v)))
    s=setup()
    opts=dict(screen.config(output),scale='1.25')
    s.display('displayApply',opts)
    assert 'scale 1.25' in commands[-1]
    stale=s.timer
    s.undo()
    assert 'scale 1.0 ' in commands[-1] and not s.path.exists()
    s.display('displayApply',opts)
    s.undo(stale)
    assert s.old
    output['scale']=1.25
    s.display('displayKeep',None)
    output['scale']=1
    setup().restore()
    assert 'scale 1.25' in commands[-1]
    w=dict(id=35,ws='2',rect=dict(x=2001,y=5,width=600,height=400),floating=True,full=False)
    s.maximize(w)
    assert 'width 1600 px height 852 px' in commands[-2] and '1920 px 0 px' in commands[-1]
    s.maximize(w)
    assert 'width 600 px height 400 px' in commands[-2] and '2001 px 5 px' in commands[-1]
    def post(url,**kwargs):
        assert url.startswith('https://') and url.endswith('/chat/completions')
        assert kwargs['headers']['Authorization']=='Bearer test' and not kwargs['allow_redirects']
        return types.SimpleNamespace(status_code=200,json=lambda:dict(choices=[dict(message=dict(content='OK'))]))
    with patch.dict(sys.modules,requests=types.SimpleNamespace(post=post)):
        for provider in cloud.ENDPOINTS:assert cloud.chat([provider,'test','test-model',[]])=='OK'
    class Session:
        def __init__(self,auth):pass
        def __enter__(self):return self
        def __exit__(self,*args):pass
        def post(self,url,**kw):
            assert kw['json']['summary']=='Meeting'
            return types.SimpleNamespace(ok=True)
        def get(self,url,**kw):
            assert '2027-01-01' in kw['params']['timeMax']
            return types.SimpleNamespace(ok=True,json=lambda:dict(items=[dict(summary='Trip',start={'date':'2026-12-24'},end={'date':'2026-12-26'})]))
    with patch.dict(sys.modules,{'google_auth_oauthlib.flow':types.SimpleNamespace(InstalledAppFlow=None),'google.auth.transport.requests':types.SimpleNamespace(AuthorizedSession=Session)}):
        cloud.auth=True
        assert cloud.calendar(['add','2026-12',dict(title='Meeting',start='2026-12-19T13:00',end='2026-12-19T14:00')])['events'][0]['title']=='Trip'
    print('Display rollback, restore, maximize, shortcuts, mocked providers and calendar PASS')
    # Monitor two starts at x=1920. Reserve exactly one scaled bar even if Sway already did.
    s.panel_output='DP-1'
    s.panel_height=72
    w.update(output='DP-1',output_rect=dict(x=1920,y=0,width=1600,height=900))
    assert s.workarea(w)['height']==828
    rect['height']=828
    assert s.workarea(w)['height']==828
    w['output']='HDMI-1';rect['height']=900
    assert s.workarea(w)['height']==900
    w['output']='DP-1'
    s.maximize(w,lambda:[dict(id=35,rect=dict(x=1920,y=0,width=1602,height=860))])
    assert 'width 1598 px height 796 px' in commands[-2]
    print('Scaled taskbar and native oversize correction PASS')
    import services
    answers=[]
    services.find_files([1,'Calc','.'],lambda k,v:answers.append(v))
    assert answers[0][1][0]['name']=='Calc.uide'
    print('Home search PASS')
