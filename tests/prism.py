from pathlib import Path
import subprocess,sys,tempfile,ctypes as ct,struct
with tempfile.TemporaryDirectory() as d:
    root=Path(d)/'UIDE-Prism'
    subprocess.run([sys.executable,'tools/prism.py',root],check=True)
    lib=ct.CDLL('libXcursor.so.1')
    lib.XcursorFilenameLoadImages.argtypes=[ct.c_char_p,ct.c_int]
    lib.XcursorFilenameLoadImages.restype=ct.POINTER(ct.c_int)
    lib.XcursorImagesDestroy.argtypes=[ct.c_void_p]
    files=list((root/'cursors').iterdir())
    assert len(files)>65
    for f in files:
        assert f.is_file()
        if f.is_symlink():continue
        for size in (24,32,40,48,64):
            data=lib.XcursorFilenameLoadImages(bytes(f),size)
            assert data and data[0]==(12 if f.name in ['wait','progress'] else 1)
            lib.XcursorImagesDestroy(data)
    print('Prism PASS',len(files),'names')
