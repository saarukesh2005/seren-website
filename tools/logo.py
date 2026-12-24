"""Turn the final logo (vector PDF, project files: brand/SEREN_FINAL_LOGO_20261030.pdf) into src/brand-sprite.svg.
Usage: python3 tools/logo.py <logo.pdf>   (needs pymupdf)"""
import pymupdf, re, sys
d=pymupdf.open(sys.argv[1]);p=d[0]
f=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
def path(items,ox=0,oy=0):
    out='';last=None
    for it in items:
        k=it[0]
        if k=='re':
            r=it[1];out+=f'M{f(r.x0-ox)} {f(r.y0-oy)}H{f(r.x1-ox)}V{f(r.y1-oy)}H{f(r.x0-ox)}Z';last=None;continue
        P=[it[1],it[2]] if k=='l' else list(it[1:5])
        if last is None or abs(P[0]-last)>.02: out+=f'M{f(P[0].x-ox)} {f(P[0].y-oy)}'
        out+=('L' if k=='l' else 'C')+' '.join(f'{f(q.x-ox)} {f(q.y-oy)}' for q in P[1:]);last=P[-1]
    return out
sym=[x for x in p.get_drawings() if x.get('fill') and x['rect'].y1<405 and x['rect'].width<500]
hx=lambda c:'#%02x%02x%02x'%tuple(round(v*255) for v in c)
g={'arc':[],'dot':[],'s':[]}
for x in sym:
    r=x['rect'];c=((r.x0+r.x1)/2,(r.y0+r.y1)/2)
    k='dot' if r.x0>615 and r.x1<692 and r.y1<166 else 'arc' if (r.y1<160 and r.width>150) or r.x0>690 and r.y1<330 and r.y0<250 else 's'
    g[k].append(x);print(k,[round(v) for v in r],hx(x['fill']),file=sys.stderr)
OX,OY=520,50
paint=lambda x,c:f'<path fill="{c or hx(x["fill"])}" d="{path(x["items"],OX,OY)}"/>'
colour=''.join(f'<g class="m-{k}">'+''.join(paint(x,None) for x in g[k])+'</g>' for k in ('arc','dot','s'))
one=''.join(path(x['items'],OX,OY) for k in g for x in g[k])
# one symbol per letter of the wordmark, from the logo's own outlines (glyph units, 1000 = 1 em, y up)
svg=p.get_svg_image(text_as_path=True)
gl={k:re.search(rf'id="font_3_{i}" d="([^"]+)"',svg)[1] for k,i in (('s',4),('e',1),('r',3),('n',2))}
def k1000(d):  # scale the outline to whole numbers
    return re.sub(r'-?\d*\.?\d+(?:e-?\d+)?',lambda m:' '+str(round(float(m[0])*1000)),d).replace('  ',' ')
adv={'s':747,'e':755,'r':870,'n':775}
out='<symbol id="mark" viewBox="0 0 345 352"><path fill="currentColor" d="'+one+'"/></symbol>\n'
out+='<symbol id="mark-colour" viewBox="0 0 345 352">'+colour+'</symbol>\n'
for k in gl: out+=f'<symbol id="wl-{k}" viewBox="0 0 {adv[k]} 790"><path fill="currentColor" transform="translate(0 770) scale(1 -1)" d="{k1000(gl[k])}"/></symbol>\n'
open('src/brand-sprite.svg','w').write(out);print(len(out),file=sys.stderr)
