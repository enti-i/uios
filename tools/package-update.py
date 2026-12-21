"""Build the stable channel from a reviewed Git index and a clean source tree."""
from pathlib import Path
import hashlib,json,os,re,subprocess,sys,tarfile,gzip
root=Path(__file__).resolve().parents[1]
os.chdir(root)
notes=sys.argv[1]
if not 1<=len(notes)<=700:raise SystemExit('Provide a short release note.')
build=int(re.search(r'^BUILD=(\d+)$',Path('session/updates.py').read_text(),re.M)[1])
if f'const UIOS_BUILD={build};' not in Path('web/updates.js').read_text():raise SystemExit('Update both build numbers.')
out=Path('downloads')
out.mkdir(exist_ok=True)
def metadata(path):
    return {'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
subprocess.run([sys.executable,'tools/preview.py'],check=True)
subprocess.run(['bash','install-uide.sh','--check'],check=True,stdout=subprocess.DEVNULL)
archive=out/f'UIOS-{build}.tar.gz'
def normalize(info):
    info.mtime=0
    info.uid=info.gid=0
    info.uname=info.gname=''
    if not info.isfile():raise ValueError(info.name)
    return info
paths=subprocess.check_output(['git','ls-files','-z']).decode().split(chr(0))
with archive.open('wb') as stream,gzip.GzipFile(filename='',mode='wb',fileobj=stream,mtime=0,compresslevel=6) as compressed:
    with tarfile.open(fileobj=compressed,mode='w|') as package:
        for path in sorted(paths):
            if not path or path.startswith(('downloads/','.git')) or path in ('updates.json','preview.html'):continue
            package.add(path,arcname='UIOS/'+path,filter=normalize,recursive=False)
manifest={'schema':1,'build':build,'notes':notes,'archive':metadata(archive),'preview':metadata(Path('preview.html'))}
manifest['preview']['revision']=int(re.search(r'const PREVIEW_REVISION=(\d+);',Path('web/updates.js').read_text())[1])
Path('updates.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
(out/'SHA256SUMS').write_text(''.join(f"{metadata(p)['sha256']}  {p.name}\n" for p in sorted(out.glob('*.tar.gz'))))
print(archive,manifest['archive'])
