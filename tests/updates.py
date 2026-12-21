"""Simulate the GitHub channel with a real tar file, never touching the OS."""
from pathlib import Path
import tempfile,hashlib,tarfile,io,json,sys
from unittest.mock import patch
sys.path.insert(0,'session')
import updates

with tempfile.TemporaryDirectory() as work:
    root=Path(work)
    installed=root/'installed'
    installed.mkdir()
    (installed/'session').mkdir()
    (installed/'.uide-installed').touch()
    updates.BASE=installed
    target=updates.BUILD+1
    src=root/'UIOS'
    for name in ('update-desktop.sh','install-uide.sh','tools/deploy.sh','web/updates.js','session/updates.py'):
        p=src/name
        p.parent.mkdir(parents=True,exist_ok=True)
        p.write_text(f'BUILD={target}\n')
    tar=root/'test.tar.gz'
    with tarfile.open(tar,'w:gz') as package:package.add(src,arcname='UIOS')
    raw=tar.read_bytes()
    meta=dict(schema=1,build=updates.BUILD,notes='Example',archive=dict(bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest()))
    events=[]
    def emit(k,v):events.append(v['status'])
    def test(action,end):
        updates.handle(action,emit)
        assert events[-1]==end,events
    def mock_fetch(path,limit):
        if path=='updates.json':return json.dumps(meta).encode()
        assert path==f'downloads/UIOS-{target}.tar.gz'
        return raw
    def install(p):
        (installed/'session/updates.py').write_bytes((p/'session/updates.py').read_bytes())
        return 0
    with patch.object(updates,'read_url',mock_fetch),patch.object(updates,'run_upgrade',side_effect=install) as run:
        test('install','error')
        test('check','current')
        meta['build']=target
        test('check','available')
        original=raw
        raw=bytes(len(raw))
        test('install','error')
        assert not run.called
        raw=original
        test('check','available')
        test('install','installed')
        assert run.call_count==1 and 'verifying' in events
        test('install','installed')
        assert run.call_count==1
    with tarfile.open(tar,'w:gz') as package:
        package.add(src,arcname='UIOS')
        package.addfile(tarfile.TarInfo('UIOS/../outside'),fileobj=io.BytesIO())
    try:updates.extract(tar,root/'tmp')
    except ValueError:pass
    else:raise AssertionError('Unexpected archive accepted')
    assert not (root/'tmp/outside').exists()
    print('Updater checks, integrity, unpack and install simulation PASS')
