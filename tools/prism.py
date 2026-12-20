"""Generate UIDE Prism Xcursor files, with premultiplied BGRA and per-size hotspots."""
import sys,struct,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter

names = {
 'arrow':'left_ptr default top_left_arrow left-arrow right_ptr',
 'pointer':'hand1 hand2 hand pointing_hand link 9d800788f1b08800ae810202380a0822',
 'text':'xterm ibeam vertical-text',
 'crosshair':'cross tcross plus cell',
 'move':'fleur size_all all-scroll',
 'grab':'openhand open_hand dnd-copy copy',
 'grabbing':'closedhand closed_hand dnd-move',
 'not-allowed':'forbidden no-drop crossed_circle dnd-none',
 'wait':'watch busy',
 'progress':'left_ptr_watch half-busy 08e8e1c95fe2fc01f976f1e063a24ccd',
 'ew-resize':'size_hor sb_h_double_arrow col-resize h_double_arrow e-resize w-resize left_side right_side',
 'ns-resize':'size_ver sb_v_double_arrow row-resize v_double_arrow n-resize s-resize top_side bottom_side',
 'nwse-resize':'size_fdiag top_left_corner bottom_right_corner nw-resize se-resize',
 'nesw-resize':'size_bdiag top_right_corner bottom_left_corner ne-resize sw-resize',
}
ink='#f8fbff'
ice='#16171d'
aqua='#272a32'
blue='#343943'
def draw(name,size,frame):
    k=6
    scale=size*k/32
    im=Image.new('RGBA',(size*k,size*k))
    pen=ImageDraw.Draw(im)
    def points(xy):
        return [(round(x*scale),round(y*scale)) for x,y in xy]
    def line(p,w,c):
        pen.line(points(p),fill=c,width=max(1,round(w*scale)),joint='curve')
    def shape(p,c=ice):
        pen.polygon(points(p),fill=c)
        line(p+[p[0],p[1]],1.55,ink)
        for x,y in p:oval(x,y,.76,ink)
    def oval(x,y,r,c):
        pen.ellipse(points([(x-r,y-r),(x+r,y+r)]),fill=c)
    hot=(16,16)
    if name in ('arrow','progress'):
        hot=(4,3)
        shape([(4,4),(5,3),(6,3),(25,18),(25,20),(16,21),(11,28),(9,28),(8,27),(4,6)])
        pen.polygon(points([(7,6),(22,18),(15,19),(10,25)]),fill=blue)
        pen.polygon(points([(7,6),(15,19),(10,25)]),fill=aqua)
    if name in ('pointer','grab','grabbing'):
        high=4 if name=='pointer' else 11 if name=='grab' else 15
        hot=(12,high) if name=='pointer' else (16,16)
        shape([(9.5,18),(9.5,high+1),(11,high-1),(13,high-1),(14.5,high+1),(14.5,14),
               (16,high if name!='pointer' else 12),(18,high if name!='pointer' else 12),
               (19,14),(21,13),(23,14),(24,16),(26,16),(27,18),(26,24),(23,29),(12,29),
               (4,19),(4,17),(6,16),(9.5,19)])
        line([(14.5,14),(14.5,18)],1.2,ink)
        line([(19,14),(19,18)],1.2,ink)
        line([(23,15),(23,19)],1.2,ink)
        line([(13,26),(23,26)],2.5,blue)
    if name in ('wait','progress'):
        x,y,r=(23,21,6.7) if name=='progress' else (16,16,11.5)
        oval(x,y,r+1,blue)
        oval(x,y,r,ice)
        oval(x,y,r-1,ice)
        for t in range(24):
            a=math.pi*(frame/6-t/16)
            oval(x+math.cos(a)*(r-2.1),y+math.sin(a)*(r-2.1),1.6,(26,231-t*7,255))
        if name=='wait':oval(x,y,r-4,ice)
    if name=='not-allowed':
        oval(16,16,12,ink)
        oval(16,16,10.6,ice)
        oval(16,16,8,ink)
        oval(16,16,7,(0,0,0,0))
        for w,c in [(5,ink),(3,'#ff616a')]:line([(10,10),(22,22)],w,c)
    if name in ('text','crosshair','move') or name.endswith('resize'):
        paths=[]
        if name=='text':paths=[[(16,4),(16,28)],[(10,4),(22,4)],[(10,28),(22,28)]]
        elif name=='crosshair':paths=[[(16,3),(16,29)],[(3,16),(29,16)]]
        else:
            angles={'move':[0,90],'ns-resize':[90],'ew-resize':[0],'nwse-resize':[45],'nesw-resize':[-45]}
            for angle in angles[name]:
                a=math.radians(angle)
                for side in (-1,1):
                    for path in [[(0,0),(12,0)],[(7,-5),(12,0),(7,5)]]:
                        paths.append([(16+side*(x*math.cos(a)-y*math.sin(a)),16+side*(x*math.sin(a)+y*math.cos(a))) for x,y in path])
        for w,c in [(4.5,ink),(2,ice)]:
            for path in paths:line(path,w,c)
        if name!='text':oval(16,16,1.5,ice)
    shadow=Image.new('RGBA',im.size,(0,18,60))
    shadow.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(1.05*scale)).point(lambda a:a*.45))
    shadow.alpha_composite(im)
    image=shadow.resize((size,size),Image.Resampling.LANCZOS)
    return image,tuple(round(t*size/32) for t in hot)

def pack(*ints):
    return struct.pack('<'+'I'*len(ints),*ints)
def build(target):
    folder=target/'cursors'
    folder.mkdir(parents=True,exist_ok=True)
    (target/'index.theme').write_text('[Icon Theme]\nName=UIDE Prism\nInherits=Adwaita\n')
    for name,aliases in names.items():
        count=12 if name in ('wait','progress') else 1
        toc,body=bytearray(),bytearray()
        sizes=[24,32,40,48,64]
        total=count*len(sizes)
        tag=0xfffd0002
        for size in sizes:
            for frame in range(count):
                im,(x,y)=draw(name,size,frame)
                toc.extend(pack(tag,size,16+12*total+len(body)))
                body.extend(pack(36,tag,size,1,size,size,x,y,70 if count>1 else 0))
                for r,g,b,a in (im.get_flattened_data() if hasattr(im,'get_flattened_data') else im.getdata()):
                    body.extend(((b*a+127)//255,(g*a+127)//255,(r*a+127)//255,a))
        (folder/name).write_bytes(b'Xcur'+pack(16,0x10000,total)+toc+body)
        for alias in aliases.split():
            (folder/alias).symlink_to(name)
if __name__=='__main__':build(Path(sys.argv[1]))
