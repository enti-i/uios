from pathlib import Path
import tempfile,subprocess,shutil
with tempfile.TemporaryDirectory() as d:
    root=Path(d)
    shutil.copytree('branding',root/'branding')
    for folder in ('themes/spinner','themes/old','etc','proc'):
        (root/folder).mkdir(parents=True)
    (root/'themes/old/old.plymouth').touch()
    (root/'themes/spinner/entry.png').write_text('fixture')
    (root/'etc/mkinitcpio.conf').write_text('HOOKS=(base plymouth filesystems)')
    (root/'proc/cmdline').write_text('quiet splash')
    selected=root/'theme'
    selected.write_text('old')
    script=root/'branding/boot.sh'
    src=script.read_text().replace('$EUID','0').replace('/usr/share/plymouth/themes',d+'/themes').replace('/var/lib/uios-boot',d+'/state').replace('/etc/',d+'/etc/').replace('/proc/',d+'/proc/')
    script.write_text(src.replace('set -euo pipefail','''set -euo pipefail
mkinitcpio(){ if [[ $1 == -L ]];then echo plymouth;else echo rebuilt;fi; }
plymouth-set-default-theme(){ if (( $# ));then echo "$1" > '''+str(selected)+''';else cat '''+str(selected)+''';fi; }
'''))
    subprocess.run(['bash',script],check=True)
    assert selected.read_text().strip()=='uios'
    assert (root/'themes/uios/entry.png').exists()
    subprocess.run(['bash',script,'--restore'],check=True)
    assert selected.read_text().strip()=='old'
    print('Boot simulation PASS')
