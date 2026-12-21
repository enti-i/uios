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
