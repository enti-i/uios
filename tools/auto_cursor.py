"""Look for the original pack locally. Use only a verified copy of the input."""
import ctypes as c
import hashlib, os, shutil, tempfile, subprocess
from pathlib import Path
from material import build
from prism import build as fallback

digest='6707d1fe6cd403ea174fbff5057a00c59b4e001da9cdc9beae9028a08577f487'
def original():
    dirs=[Path(__file__).resolve().parents[1],Path.home()/'Downloads']
    if shutil.which('xdg-user-dir'):
        path=subprocess.run(['xdg-user-dir','DOWNLOAD'],capture_output=True,text=True).stdout.strip()
        if path:dirs.append(Path(path))
    for folder in dict.fromkeys(dirs):
        for p in folder.glob('*.rar'):
            try:
                if p.stat().st_size>16000000:continue
                raw=p.read_bytes()
                if hashlib.sha256(raw).hexdigest()==digest:return raw
            except OSError:continue

def extract(raw,out):
    lib=c.CDLL('libarchive.so.13')
    lib.archive_read_new.restype=c.c_void_p
    lib.archive_entry_pathname.restype=c.c_char_p
    a=c.c_void_p(lib.archive_read_new())
    try:
        lib.archive_read_support_format_all(a)
        if lib.archive_read_open_memory(a,c.c_char_p(raw),c.c_size_t(len(raw)))!=0:raise ValueError('RAR')
        entry=c.c_void_p()
        while lib.archive_read_next_header(a,c.byref(entry))==0:
            name=Path(lib.archive_entry_pathname(entry).decode()).name
            if name.endswith(('.cur','.ani')):
                with (out/name).open('xb') as f:
                    if lib.archive_read_data_into_fd(a,f.fileno()):raise ValueError(name)
    finally:lib.archive_read_free(a)


def retain_material(dest, src=Path('/usr/share/icons/UIDE-Prism')):
    """Reuse an intact Material theme after the downloaded archive is removed."""
    from material import mapping, names, credit
    if not (src/'CREDITS.txt').is_file():
        return False
    images={}
    checksum=hashlib.sha256()
    for key in sorted(mapping.values()):
        p=src/'cursors'/key
        if p.is_symlink() or not p.is_file() or p.stat().st_size>4*1024*1024:
            return False
        images[key]=p.read_bytes()
        checksum.update(hashlib.sha256(images[key]).digest())
    if checksum.hexdigest()!='e4640552f970d30ed16e0a55e9203b34d416fa01f78b7c8f08b9eeb4a15ace9e':
        return False
    # Regenerate aliases from the known mapping, never copy arbitrary links.
    folder=dest/'cursors'
    folder.mkdir(parents=True)
    (dest/'CREDITS.txt').write_text(credit)
    (dest/'index.theme').write_text('[Icon Theme]\nName=Material Rounded Dark · Arteffect10520\nComment=Animations by Jepri Creations - rosea92\nInherits=Adwaita\n')
    for key,data in images.items():
        (folder/key).write_bytes(data)
        for alias in names.get(key,'').split():
            (folder/alias).symlink_to(key)
    for key in ('grab','grabbing'):
        for alias in [key]+names[key].split():
            (folder/alias).symlink_to('move')
    (folder/'question_arrow').symlink_to('help')
    return True

def install(dest):
    raw=original()
    if raw:
        with tempfile.TemporaryDirectory() as d:
            extract(raw,Path(d))
            build(Path(d),dest)
        print('Material Rounded Dark installed. Arteffect10520 / Jepri Creations - rosea92')
    elif retain_material(dest):
        print('Keeping the installed Material Rounded Dark cursors.')
    else:
        fallback(dest)
        print('No matching RAR found. Using built-in Prism.')
if __name__=='__main__':
    import sys
    install(Path(sys.argv[1]))
