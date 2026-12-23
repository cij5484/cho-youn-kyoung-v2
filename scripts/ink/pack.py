"""Packs the parts one album needs into a single picture: src/landscape/assets/ink-<album>.webp and its places in parts.json.
python scripts/ink/pack.py [album ...]   (cut.py first)"""
import sys,os,json,re,hashlib
import numpy as np
from PIL import Image
from cut import HERE,PARTS as PARTS_
SIZE=2048; PAD=6; QUALITY=62
exec(open(f'{HERE}/albums.py',encoding='utf-8').read())
# Each album gets exactly the parts its scenes name.
_,*blocks=re.split(r"'album:(\w+):[^']+'",open(f'{HERE}/../../src/landscape/scenes.ts',encoding='utf-8').read()); ALBUMS={}
for album,text in zip(blocks[::2],blocks[1::2]): ALBUMS.setdefault(album,set()).update(set(re.findall(r"'([\w-]+)'",text))-{'phrase','energy','onsets'})
out=f'{HERE}/../../src/landscape/assets'; table=json.load(open(f'{out}/parts.json')) if os.path.exists(f'{out}/parts.json') else {}
def load(source):
    im=Image.open(f'{PARTS_}/{source}.png'); a=np.asarray(im).astype(float); return a[...,0],a[...,1]
def frames(names):
    """Three pictures of one bird side by side, each with its body in the same place."""
    cells=[load(n) for n in names]; mid=[]
    for g,c in cells:
        ink=(255-g)*(c/255); ys,xs=np.nonzero(c>90); body=np.bincount(ys,weights=ink[ys,xs]*0+1,minlength=g.shape[0]); mid.append(((xs.min()+xs.max())/2,float(np.average(np.arange(g.shape[0]),weights=body**2))))
    left=max(m[0] for m in mid); right=max(g.shape[1]-m[0] for (g,_),m in zip(cells,mid)); up=max(m[1] for m in mid); down=max(g.shape[0]-m[1] for (g,_),m in zip(cells,mid))
    w,h=int(left+right)+6,int(up+down)+6; G=np.full((h,w*3),255.); C=np.zeros((h,w*3))
    for i,((g,c),m) in enumerate(zip(cells,mid)): x=i*w+int(left-m[0])+3; y=int(up-m[1])+3; G[y:y+g.shape[0],x:x+g.shape[1]]=g; C[y:y+c.shape[0],x:x+c.shape[1]]=c
    return G,C
def lay(sizes):
    """Each part goes where its foot comes to lie highest; None when the sheet is full."""
    line=np.zeros(SIZE+PAD,int); places={}
    for name,w,h in sorted(sizes,key=lambda i:-max(i[2]*1.5,i[1])):
        span=np.lib.stride_tricks.sliding_window_view(line,w+PAD)[::2]; tops=span.max(1); waste=tops*(w+PAD)-span.sum(1)
        x=int(np.argmin(tops+waste/h*.6))*2; y=int(tops[x//2])
        if y+h>SIZE: return None
        places[name]=[x,y,w,h]; line[x:x+w+PAD]=y+h+PAD
    return places
for album in sys.argv[1:] or ALBUMS:
    whole={}
    for name in sorted(ALBUMS[album]):
        source,k=PARTS[name]; first=source[0] if isinstance(source,tuple) else source
        if not os.path.exists(f'{PARTS_}/{first}.png'): print(album,'has no',name,'yet'); continue
        whole[name]=(k,*(frames(source) if isinstance(source,tuple) else load(source)))
    share=1.
    while (places:=lay([(n,round(g.shape[1]*k*share),round(g.shape[0]*k*share)) for n,(k,g,c) in whole.items()])) is None: share-=.02
    G=np.full((SIZE,SIZE),255.); C=np.zeros((SIZE,SIZE))
    for name,(x,y,w,h) in places.items():
        k,g,c=whole[name]; G[y:y+h,x:x+w],C[y:y+h,x:x+w]=[np.asarray(Image.fromarray(a.round().astype('uint8')).resize((w,h),Image.LANCZOS)) for a in (g,c)]
    used=max(p[1]+p[3] for p in places.values()); H=min(SIZE,(used+63)//64*64); print(album,'at',round(share,2),'filled',round(sum(p[2]*p[3] for p in places.values())/SIZE/H,2))
    im=Image.merge('RGBA',[Image.fromarray(G[:H].round().astype('uint8'))]*3+[Image.fromarray(C[:H].round().astype('uint8'))]); path=f'{out}/ink-{album}.webp'
    im.save(path,quality=QUALITY,alpha_quality=70,method=6,exact=True)
    table[album]={'size':[SIZE,H],'parts':places}
    print(album,len(places),'parts, used',used,'px,',os.path.getsize(path),'bytes')
json.dump(table,open(f'{out}/parts.json','w',newline='\n'),separators=(',',':')); open(f'{out}/parts.json','a',newline='\n').write('\n')
manifest=[item for item in json.load(open(f'{out}/manifest.json',encoding='utf-8')) if not item['file'].startswith('ink')]
for album in sorted(table):
    data=open(f'{out}/ink-{album}.webp','rb').read()
    manifest.append({'file':f'ink-{album}.webp','source':'generated:scripts/ink/sheets','sha256':hashlib.sha256(data).hexdigest(),'width':table[album]['size'][0],'height':table[album]['size'][1],'bytes':len(data),'lifecycle':'provisional',
     'provenance':'generated-image (Codex CLI); not a scan or photograph of a real painting','processing':f'Painted parts cut out with scripts/ink/cut.py and laid on one sheet with scripts/ink/pack.py; WebP quality {QUALITY}'})
open(f'{out}/manifest.json','w',encoding='utf-8',newline='\n').write(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
