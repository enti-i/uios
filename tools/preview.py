"""Rebuild the portable preview from the same web assets used by the Linux shell."""
from pathlib import Path
from base64 import b64encode
from hashlib import sha256
import json,re
root=Path(__file__).resolve().parents[1]
web=root/'web'
def data(path,mime):
    return 'data:'+mime+';base64,'+b64encode(path.read_bytes()).decode()
icons={p.stem:data(p,'image/svg+xml') for p in (web/'icons').glob('*.svg')}
html=(web/'index.html').read_text()
css=(web/'uide-style.css').read_text().replace('url(Flow.jpg) center','var(--wall) center')
# A large data URI exceeds the CSS custom-property length limit in Chromium.
css=css.replace('url(Flow.jpg)','none')
wall=data(web/'Flow.jpg','image/jpeg').split(',')[1]
css+='\n'+(web/'vendor/xterm.css').read_text()
scripts=[]
hashes=[]
for filename in re.findall(r'<script defer src="([^"]+)"></script>',html):
    code=(web/filename).read_text()
    if filename=='studio.js':
        for name in ['Aurora','Ember']:
            encoded=data(web/(name+'.jpg'),'image/jpeg').split(',')[1]
            code=code.replace("'"+name+".jpg'", "URL.createObjectURL(new Blob([Uint8Array.from(atob('"+encoded+"'),c=>c.charCodeAt(0))],{type:'image/jpeg'}))")
    if filename=='shell.js':
        code=code.replace('const native=window.webkit?.messageHandlers?.uide;', 'const native=null;')
        code=code.replace('const native=null;', '''const native=null;
const flowURL=URL.createObjectURL(new Blob([Uint8Array.from(atob("'''+wall+'''"), c=>c.charCodeAt(0))], {type:'image/jpeg'}));
document.documentElement.style.setProperty('--wall','url('+flowURL+')');''')
        code=code.replace('const icon=k=>', 'const embeddedIcons='+json.dumps(icons,sort_keys=True)+';\nconst icon=k=>')
        code=code.replace("`icons/${k==='File manager'?'Files':k}.svg`","embeddedIcons[k==='File manager'?'Files':k]").replace("'icons/App.svg'","embeddedIcons.App")
        assert 'const native=null;' in code and '`icons/' not in code
    code=re.sub(r'(?im)^//# sourceMappingURL=.*$','',code)
    code=re.sub(r'(?i)</script',r'<\\/script',code)+'\n'
    hashes.append("'sha256-"+b64encode(sha256(code.encode()).digest()).decode()+"'")
    scripts.append('<script>'+code+'</script>')
html=html[:html.index('<link rel=')]+ '<style>'+css+'</style>'+html[html.index('</head>'):]
html=html.replace("script-src 'self'",'script-src '+' '.join(hashes)).replace('</body>', ''.join(scripts)+'</body>')
html=html.replace('UIOS · UIDE 4 • WebDE','UIOS · UIDE 4 RC5 · Interactive preview')
(root/'preview.html').write_text(html)
