"""Convert an extracted Material Design Rounded Dark Cursors / Dark folder to Xcursor."""
from pathlib import Path
from struct import pack,unpack_from
from prism import names
import sys
credit="""Material Design Rounded Dark Cursors
Pack attribution (archive name): Arteffect10520
Busy and Working animations (embedded IART): Jepri Creations - rosea92
Linux Xcursor conversion for UIOS / UIDE
"""
mapping=dict(zip('Pointer beam precision link move unavailable vert horz dgn1 dgn2 alternate handwriting person pin help busy working'.split(),
                 'arrow text crosshair pointer move not-allowed ns-resize ew-resize nwse-resize nesw-resize up_arrow pencil person pin help wait progress'.split()))
def encode(data):
    frames=[data]
    delay=0
    if data.startswith(b'RIFF'):
        delay=round(unpack_from('<I',data,data.index(b'anih')+36)[0]*1000/60)
        frames=[]
        pos=data.index(b'fram')+4
        while data[pos:pos+4]==b'icon':
            n=unpack_from('<I',data,pos+4)[0]
            frames.append(data[pos+8:pos+8+n])
            pos+=8+n+n%2
        if len(frames)!=21:raise ValueError('Unexpected animation')
    images=[]
    for frame in frames:
        for i in range(unpack_from('<H',frame,4)[0]):
            w,h,x,y,n,p=unpack_from('<BB2xHHII',frame,6+16*i)
            if not (0<=x<w and 0<=y<h and unpack_from('<H',frame,p+14)[0]==32):raise ValueError('Unsupported image')
            pixels=bytearray()
            for row in reversed(range(h)):
                for col in range(w):
                    b,g,r,a=unpack_from('4B',frame,p+40+4*(row*w+col))
                    pixels.extend(((b*a+127)//255,(g*a+127)//255,(r*a+127)//255,a))
            images.append((w,h,x,y,pixels))
    toc=bytearray(b'Xcur'+pack('<III',16,65536,len(images)))
    body=bytearray()
    for w,h,x,y,pixels in sorted(images,key=lambda item:item[0]):
        toc.extend(pack('<III',0xfffd0002,w,16+12*len(images)+len(body)))
        body.extend(pack('<9I',36,0xfffd0002,w,1,w,h,x,y,delay)+pixels)
    return toc+body
def build(src,target):
    folder=target/'cursors'
    folder.mkdir(parents=True)
    (target/'CREDITS.txt').write_text(credit)
    (target/'index.theme').write_text('[Icon Theme]\nName=Material Rounded Dark · Arteffect10520\nComment=Animations by Jepri Creations - rosea92\nInherits=Adwaita\n')
    files={p.stem.lower():p for p in src.iterdir() if p.suffix.lower() in ('.cur','.ani')}
    for name,key in mapping.items():
        (folder/key).write_bytes(encode(files[name.lower()].read_bytes()))
        for alias in names.get(key,'').split():(folder/alias).symlink_to(key)
    for key in ('grab','grabbing'):
        for alias in [key]+names[key].split():(folder/alias).symlink_to('move')
    (folder/'question_arrow').symlink_to('help')
if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]))
