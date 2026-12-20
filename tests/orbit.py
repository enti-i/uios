from pathlib import Path
import tempfile,sys
sys.path.insert(0,'browser')
from orbit_data import Library,address,download_path,web_url
assert address('example.org')=='https://example.org'
assert address(' a b ')=='https://duckduckgo.com/?q=a+b'
assert address('https://example.org/#a')=='https://example.org/#a'
assert address('http://localhost:9000')=='http://localhost:9000'
for bad in ['javascript:evil()','file:///etc/passwd','data:text/html,test','https://me:password@test.org','https://localhost:999999','http://[']:
    assert not web_url(bad)
    try:address(bad)
    except ValueError:pass
    else:raise AssertionError(bad)
with tempfile.TemporaryDirectory() as d:
    p=Path(d)
    f=download_path(p,'../../movie.mkv')
    assert f.parent==p
    f.touch()
    assert download_path(p,'../../movie.mkv')!=f
    db=Library(p/'db')
    u='https://archlinux.org/'
    db.visit(u,'Arch')
    db.toggle(u,'Arch')
    db.visit('https://example.org/','Example')
    assert len(db.items(False))==2
    db.clear()
    assert db.items(False)==[] and db.starred(u)
    assert Library(p/'db').items(True)==[(u,'Arch')]
    assert not Library(':memory:').items(True)
print('Orbit storage, URL and filename checks PASS')
