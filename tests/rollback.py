from pathlib import Path
import tempfile,subprocess
with tempfile.TemporaryDirectory() as td:
 d=Path(td)
 for n in ('usr/bin','etc/pam.d','etc/systemd/system','usr/local/lib/uide/login','usr/lib/systemd/system'):(d/n).mkdir(parents=True,exist_ok=True)
 for n in ('usr/bin/greetd','etc/pam.d/greetd','usr/local/lib/uide/login/launch','usr/local/lib/uide/.uide-installed','usr/lib/systemd/system/old.service','usr/lib/systemd/system/greetd.service'):
  (d/n).touch();(d/n).chmod(0o755)
 alias=d/'etc/systemd/system/display-manager.service'
 old=d/'usr/lib/systemd/system/old.service'
 alias.symlink_to(old)
 f=Path('login/switch').read_text().replace('$EUID','0').replace('id greeter','true')
 for path in ['/var/lib','/usr/local','/usr/bin','/etc/']:f=f.replace(path,td+path)
 f=f.replace('set -euo pipefail','''set -euo pipefail
systemctl(){
 case "$*" in
 "get-default") echo graphical.target ;;
 *FragmentPath*) echo '''+td+'''/usr/lib/systemd/system/greetd.service ;;
 *ExecStart*) echo /usr/local/lib/uide/login/greetd.toml ;;
 esac
}
''')
 (d/'test').write_text(f)
 for arg in ['--replace','--restore']:
  subprocess.run(['bash',str(d/'test'),arg],check=True)
  assert alias.resolve().name==('greetd.service' if arg=='--replace' else 'old.service')
 print('Mock recovery PASS')
