import os,json
from pathlib import Path
from gi.repository import GLib
from services import HOME,local,change
def directory():
    p=Path(GLib.get_user_special_dir(GLib.UserDirectory.DIRECTORY_DESKTOP) or HOME/'Desktop')
    if p==HOME:raise ValueError('Desktop folder is disabled in XDG')
    p=local(str(p.relative_to(HOME)))
    p.mkdir(parents=True,exist_ok=True)
    return p

def update(kind,name,target,valid):
    p=directory()
    if name in ('','.','..') or '/' in name or not name.strip():raise ValueError('Choose a valid name')
    if kind=='link':
        if target not in valid:raise ValueError('Unknown app')
        with (p/(name+'.uide')).open('x') as out:json.dump({'app':target},out)
    elif kind in ('folder','file','trash'):
        change(dict(kind=kind,folder=str(p.relative_to(HOME)),paths=[str((p/name).relative_to(HOME))],name=name))
    else:raise ValueError('Invalid desktop operation')

def items():
    result=[]
    for f in directory().iterdir():
        try:
            link=''
            if not f.is_symlink() and f.suffix=='.uide' and f.is_file() and f.stat().st_size<2048:
                try:
                    d=json.loads(f.read_text())
                    if isinstance(d,dict) and isinstance(d.get('app'),str):link=d['app']
                except (ValueError,OSError):pass
            result.append(dict(name=f.name,path=str(f.relative_to(HOME)),dir=f.is_dir(),link=link,symlink=f.is_symlink()))
        except OSError:pass
    return sorted(result,key=lambda f:(not f['dir'],f['name'].casefold()))
