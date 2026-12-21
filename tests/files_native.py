"""Run with the system Python and PyGObject."""
import sys,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'session'))
import services as s
with tempfile.TemporaryDirectory() as d:
    s.HOME=root=Path(d)
    folder=root/'Documents'
    folder.mkdir()
    (folder/'note.txt').write_text('A'*5000)
    (folder/'.secret.txt').write_text('hidden')
    (root/'link.txt').symlink_to(folder/'note.txt')
    assert [f['path'] for f in s.latest_files()]==['Documents/note.txt']
    assert s.file_peek('Documents')['text']=='note.txt'
    assert s.file_peek('Documents/note.txt')['text']=='A'*4096+'…'
    for name in ['link.txt','../outside','/etc/passwd']:
        try:s.file_peek(name)
        except ValueError:continue
        raise AssertionError(name)
    for i in range(10):(folder/str(i)).touch()
    assert len(s.latest_files())==8
    print('Local file previews and recent files OK')
    (folder/'next.txt').write_text('one')
    emitted=[]
    for k,v in [('usage',10),('pair',[11,['Documents/note.txt','Documents/next.txt']])]:
        s.service(k,v,lambda _,data:emitted.append(data))
    usage,pair=emitted
    assert usage['total']==5003 and usage['count']==12 and usage['rows'][0]['name']=='note.txt'
    assert pair['rows'][1]['text']=='one'
    assert 'error' in s.read_pair([12,['link.txt','Documents/next.txt']])
    (folder/'next.txt').write_bytes(b'a'*65537)
    assert 'error' in s.read_pair([13,['Documents/note.txt','Documents/next.txt']])
    s.find_files([14,'NOTE','Documents'],lambda _,data:emitted.append(data))
    assert emitted[-1][1][0]['size']==5000
    print('Storage, Compare and recursive search OK')
