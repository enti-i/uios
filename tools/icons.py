"""Generate Prism and Ink app art from the vendored Lucide paths (ISC)."""
from pathlib import Path
import json
web=Path(__file__).resolve().parents[1]/'web'
symbols=json.JSONDecoder().raw_decode((web/'symbols.js').read_text().split('=',1)[1])[0]
names=json.loads((web/'built.json').read_text())+['Start','App']
marks='folder-open image clapperboard file-text globe notebook-pen calendar-days terminal settings calculator clock list-checks activity cloud-sun wifi headphones bluetooth palette scan-line panels-top-left shopping-bag sparkles pipette arrow-left-right bot timer earth type kanban hard-drive layers file-diff panels-top-left boxes'.split()
colors='f49a19 178bea 903ddf 1380ce 0e9fa8 ee7918 e44961 334363 4774a8 2276d4 6860c8 12916c'.split()
for i,(name,mark) in enumerate(zip(names,marks,strict=True)):
    paths=symbols[mark]
    if name=='Start':paths='<path d="M4 4v11l8 5 8-5V4M9 2v10l3 2 3-2V2"/>'
    color='#'+colors[(i-1 if name in ('Start','App') else i)%len(colors)]
    for pack in ['Prism','Ink']:
        ink=pack=='Ink'
        bg='<circle cx="32" cy="32" r="30" fill="#fafcff" stroke="#b3c5df" stroke-width="2"/>' if ink else f'<defs><linearGradient id="a" x2=".35" y2="1"><stop stop-color="{color}"/><stop offset="1" stop-color="#202978"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="16" fill="url(#a)"/><path d="M2 32V18A16 16 0 0 1 18 2h28a16 16 0 0 1 16 16Q38 11 2 41" fill="#fff" opacity=".19"/>'
        stroke='#162947' if ink else '#fff'
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{bg}<g transform="translate(11 11) scale(1.75)" fill="none" stroke="{stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{paths}</g></svg>'
        (web/'icons'/(pack+'-'+name+'.svg')).write_text(svg+'\n')
