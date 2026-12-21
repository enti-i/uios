"""Install published UIOS desktop builds from the project's stable GitHub channel."""
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import re
import subprocess
import tarfile
import threading
import urllib.request

CHANNEL='https://raw.githubusercontent.com/enti-i/uios/main/'
BUILD=502
BASE=Path('/usr/local/lib/uide')
MAX_PACKAGE=64*1024*1024
_lock=threading.Lock()
_offered=None
_completed=False

def read_url(path,limit):
    req=urllib.request.Request(CHANNEL+path,headers={'User-Agent':'UIOS-Updater/1','Cache-Control':'no-cache'})
    with urllib.request.urlopen(req,timeout=25) as response:
        if response.geturl()!=CHANNEL+path:
            raise ValueError('Unexpected update source')
        raw=response.read(limit+1)
        if len(raw)>limit:raise ValueError('Download exceeds the expected size')
        return raw

def release():
    data=json.loads(read_url('updates.json',16384))
    if (data.get('schema')!=1 or type(data.get('build')) is not int
            or not 1<=data['build']<=99999999 or not isinstance(data.get('notes'),str)
            or len(data['notes'])>700):
        raise ValueError('Unknown GitHub update format')
    archive=data['archive']
    if (type(archive['bytes']) is not int or not 0<archive['bytes']<=MAX_PACKAGE
            or not re.fullmatch('[a-f0-9]{64}',archive['sha256'])):
        raise ValueError('Invalid package metadata')
    return data

def extract(archive,folder):
    with tarfile.open(archive,'r:gz') as package:
        members=[]
        size=0
        for member in package:
            path=Path(member.name)
            size+=member.size
            if (not path.parts or path.parts[0]!='UIOS' or '..' in path.parts
                    or not (member.isfile() or member.isdir())
                    or len(members)>=10000 or size>180*1024*1024):
                raise ValueError('Unexpected file in update')
            members.append(member)
        package.extractall(folder,members=members,filter='data')
    root=folder/'UIOS'
    for name in ('update-desktop.sh','install-uide.sh','tools/deploy.sh','session/updates.py','web/updates.js'):
        if not (root/name).is_file():raise ValueError('Package incomplete')
    return root

def run_upgrade(root):
    # foot stays in the foreground. Credentials are only entered in the
    # standard terminal prompts of the managed installer.
    command='''/usr/bin/bash update-desktop.sh
result=$?
if [ "$result" != 0 ]; then
    echo "UIOS update failed. Press Enter to close."
    read -r line
fi
exit "$result"'''
    return subprocess.run(['/usr/bin/foot','--title=UIOS Update','/usr/bin/bash','-c',command],cwd=root).returncode

def install(data,report):
    if not (BASE/'.uide-installed').is_file():
        raise ValueError('A managed UIDE installation is required')
    build=data['build']
    if build<=BUILD:raise ValueError('This update is not newer')
    info=data['archive']
    report('downloading','Downloading build '+str(build)+' from GitHub…')
    raw=read_url('downloads/UIOS-'+str(build)+'.tar.gz',info['bytes'])
    if len(raw)!=info['bytes'] or hashlib.sha256(raw).hexdigest()!=info['sha256']:
        raise ValueError('Package verification failed. Check again later.')
    report('verifying','Checksum matched. Checking the package…')
    with TemporaryDirectory(prefix='uios-upgrade-') as name:
        folder=Path(name)
        archive=folder/'package.tar.gz'
        archive.write_bytes(raw)
        root=extract(archive,folder)
        if f'BUILD={build}' not in (root/'session/updates.py').read_text().splitlines():
            raise ValueError('Package version mismatch')
        report('installing','Follow the prompts in the UIOS Update terminal.')
        if run_upgrade(root)!=0:raise ValueError('Installation cancelled or failed. Check again to retry.')
        if f'BUILD={build}' not in (BASE/'session/updates.py').read_text().splitlines():
            raise ValueError('Could not confirm the installed build')

def handle(command,emit):
    global _offered,_completed
    if not _lock.acquire(blocking=False):return
    def report(status,message,**info):
        emit('uiUpdate',dict(status=status,message=message,**info))
    try:
        if _completed:
            report('installed','Update installed. Sign out and back in to finish.')
        elif command=='check':
            _offered=None
            info=release()
            if info['build']>BUILD:
                _offered=info
                report('available','New build available',build=info['build'],notes=info['notes'],size=info['archive']['bytes'])
            else:report('current','UIOS is up to date.')
        elif command=='install':
            if not _offered:raise ValueError('Check for updates first')
            data,_offered=_offered,None
            install(data,report)
            _completed=True
            report('installed','Installed build '+str(data['build'])+'. Sign out and back in to finish.')
        else:raise ValueError('Unknown update action')
    except (OSError,ValueError,TypeError,KeyError,AttributeError,tarfile.TarError,EOFError) as exc:
        msg=str(exc) if type(exc) is ValueError else 'Update unavailable. Check your connection, GitHub and the package.'
        report('error',msg)
    finally:_lock.release()
