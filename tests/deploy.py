"""Simulate deploy and an interrupted upgrade without touching system directories."""
from pathlib import Path
import tempfile,subprocess,os
with tempfile.TemporaryDirectory() as d:
    tmp=Path(d)
    (tmp/'var').mkdir()
    script=Path('tools/deploy.sh').read_text()
    script=script.replace('/usr/local/',d+'/usr/local/').replace('/usr/share/',d+'/usr/share/').replace('/var/backups',d+'/var/backups')
    mock='''sudo(){
      if [[ $1 == update-desktop-database ]];then return 0;fi
      if [[ -n ${FAIL_TEST:-} && $1 == install && $3 == player/start && $4 == *bin/uide-player ]];then return 9;fi
      command "$@"
    }
'''
    test=tmp/'run'
    test.write_text(script.replace('set -euo pipefail','set -euo pipefail\n'+mock))
    base=tmp/'usr/local/lib/uide'
    bin=tmp/'usr/local/bin'
    # Existing managed Sway desktop.
    base.mkdir(parents=True)
    (base/'.uide-installed').touch()
    (base/'preserve').write_text('previous')
    bin.mkdir()
    (bin/'uide-session').write_text('old')
    run=['bash',str(test)]
    failed=subprocess.run(run,env=dict(os.environ,FAIL_TEST='yes'))
    assert failed.returncode!=0
    assert (bin/'uide-session').read_text()=='old' and (base/'preserve').read_text()=='previous'
    assert not (base/'browser').exists()
    for _ in range(2):
        subprocess.run(run,check=True)
        for f in ['session/start-sway','session/lab/start','session/lab/bridge.py','browser/orbit.py','player/start','player/pulse.lua']:
            assert (base/f).is_file()
        for f in ['uide-browser','uide-player','uide-session']:
            assert os.access(bin/f,os.X_OK)
        assert (base/'preserve').read_text()=='previous'
        assert (tmp/'usr/share/icons/UIDE-Prism/cursors/pointer').is_file()
        assert 'lab/start' in (bin/'uide-session').read_text()
        assert 'DesktopNames=labwc' in (tmp/'usr/share/wayland-sessions/uide.desktop').read_text()
    print('Deploy and rollback PASS')
