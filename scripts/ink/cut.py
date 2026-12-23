"""Cuts one generated sheet into its painted parts: grey ink plus a cover mask (what hides the picture behind).
python scripts/ink/cut.py <sheet> ... -> .cache/ink-parts/<sheet>-<n>.png (LA) and check.png to look at. numpy and Pillow only."""
import sys,os,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
# sheet: (how it covers, how far apart two strokes of one part may lie in px, least share of ink to count, how many)
#  land: everything under its skyline; body: everything inside its outline; plant: only where there is ink
HERE=os.path.dirname(os.path.abspath(__file__)); PARTS=os.path.join(HERE,'../../.cache/ink-parts'); os.makedirs(PARTS,exist_ok=True)
SHEETS={}; LEAK=.5; REACH={}; SKYLINE={}; SEAL={} # an outline the brush left open
exec(open(f'{HERE}/sheets.py',encoding='utf-8').read())
def pic(a): return Image.fromarray(a.round().clip(0,255).astype('uint8')).copy()
def blur(a,r): return np.asarray(pic(a*255).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
def grow(m,r):
    im=pic(m*255.)
    while r>0: s=min(r,3); im=im.filter(ImageFilter.MaxFilter(2*s+1)); r-=s
    return np.asarray(im)>127
def shrink(m,r): return ~grow(~m,r)
def label(m):
    """4-connected parts, on a quarter-size mask"""
    h,w=m.shape; lab=np.zeros((h,w),int); n=0
    for y,x in zip(*np.nonzero(m)):
        if lab[y,x]: continue
        n+=1; lab[y,x]=n; todo=[(y,x)]
        while todo:
            a,b=todo.pop()
            for p,q in ((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=p<h and 0<=q<w and m[p,q] and not lab[p,q]: lab[p,q]=n; todo.append((p,q))
    return lab,n
def clean(im):
    g=np.asarray(im.convert('L')).astype(float)
    white=np.percentile(g,90); g=g*(255/max(white,1))
    return np.where(g>250,255,np.where(g>236,236+(g-236)*19/14,g)).clip(0,255)
def split(g,reach,least,count):
    ink=g<INK.get(NAME[0],232); S=4; h,w=g.shape
    small=ink[:h//S*S,:w//S*S].reshape(h//S,S,w//S,S).any((1,3)); lab,n=label(grow(small,max(1,round(reach/S))))
    lab=np.kron(lab,np.ones((S,S),int)); lab=np.pad(lab,((0,h-lab.shape[0]),(0,w-lab.shape[1])))
    size=np.bincount(lab[ink],minlength=n+1); size[0]=0
    keep=[i for i in np.argsort(-size)[:count] if size[i]>least*ink.sum()]; boxes=[]
    for k in keep: ys,xs=np.nonzero(lab==k); boxes.append((k,(ys.min(),ys.max()+1,xs.min(),xs.max()+1)))
    rows=[]
    for k,b in sorted(boxes,key=lambda kb:kb[1][0]+kb[1][1]):
        c=(b[0]+b[1])/2
        for r in rows:
            if r['a']<c<r['b']: r['m'].append((k,b)); r['a']=min(r['a'],b[0]); r['b']=max(r['b'],b[1]); break
        else: rows.append({'a':b[0],'b':b[1],'m':[(k,b)]})
    return lab,[m for r in rows for m in sorted(r['m'],key=lambda kb:kb[1][2])]
def cover_of(g,kind,gap=3,seal=(),reach=9):
    h,w=g.shape; ink=255-g
    if kind=='plant': return smooth(6,95,ink)
    solid=ink>34
    if kind=='tree': # small gaps inside a stroke are covered, the air between branches is not
        P=10; shut=shrink(grow(np.pad(solid,P),5),5); shut=(shut&grow(shrink(shut,4),5))[P:-P,P:-P] # twigs hide nothing
        return np.maximum(smooth(.42,.7,blur(shut.astype(float),2.4))*.96,smooth(6,95,ink))
    if kind=='body':
        P=16; shut=shrink(grow(np.pad(ink>FAINT.get(NAME[0],14),P),gap*2),gap*2); im=pic(shut*255.); ImageDraw.floodfill(im,(0,0),128)
        full=(np.asarray(im)!=128)[P:-P,P:-P]; full=shrink(full,2)|solid
        return np.maximum(blur(full.astype(float),.8),smooth(6,95,ink))
    # land: from the skyline down; the foot is the lowest ink nearby, where the mist takes over
    top=np.where(solid.any(0),solid.argmax(0),h).astype(float); pale=ink>10
    foot=np.where(pale.any(0),h-1-pale[::-1].argmax(0),0).astype(float); xs=np.arange(w)
    k=max(3,w//reach)|1; foot=np.pad(foot,k//2,mode='edge'); foot=np.lib.stride_tricks.sliding_window_view(foot,k).max(1)
    k=max(3,w//13)|1; foot=np.convolve(np.pad(foot,k//2,mode='edge'),np.hanning(k+2)[1:-1]/np.hanning(k+2).sum(),'valid')
    y=np.arange(h)[:,None]; under=smooth(-.5,1.5,y-top[None]); fade=1-smooth(0,1,(y-(foot[None]-.17*h))/(.17*h))
    if kind!='wall':
        # The sky may also come in under a branch: whatever is reached from above through bare paper, without passing the mist at the foot.
        P=gap+3; wall=grow(np.pad(ink>18,P),gap); lines=pic(wall*255.); [ImageDraw.Draw(lines).line([(x+P,y+P) for x,y in line],255,3) for line in seal]; wall=np.asarray(lines)>127; ys=np.arange(h+2*P)[:,None]-P
        wall|=ys>np.pad(foot,P,mode='edge')[None]-.2*h; wall[:P-gap]=False
        im=pic(wall*255.); ImageDraw.floodfill(im,(0,0),128)
        for x in range(0,w+2*P,7):
            if im.getpixel((x,0))==0: ImageDraw.floodfill(im,(x,0),128)
        sky=grow(np.asarray(im)==128,gap)[P:-P,P:-P]&(ink<18); below=y>foot[None]-.2*h
        # Beside the mist the sky goes on straight down from where it was last seen.
        last=np.where(below[:,:],0,sky); edge=np.clip((foot-.2*h).astype(int),0,h-1); down=sky[np.maximum(edge-2,0),np.arange(w)]
        open_=np.where(below,down[None],sky); lost=(under*fade)[open_&(y>=top[None])].sum()/max(1,(under*fade).sum())
        print('   sky under branches',round(float(lost),3),end='; ')
        if lost<LEAK: under=np.where(open_,0,1.)*(y>=0)
        else: print('leak, skyline kept',end='')
    # In the mist nothing has an edge.
    crisp=blur(under,.7); soft=blur(np.pad(under,((0,0),(40,40)))*1.,16)[:,40:-40]; low=smooth(-.06*h,.03*h,y-(foot[None]-.2*h))
    return np.maximum((crisp*(1-low)+soft*low)*fade,smooth(6,95,ink)*.9)
def snow_of(g,line):
    """Snow is bare paper under a drawn skyline. The wash painted behind it goes: the scene has a sky of its own. Twigs stay."""
    h,w=g.shape; xs,ys=zip(*line); top=np.interp(np.arange(w),xs,ys,left=h,right=h)[None]; y=np.arange(h)[:,None]
    below=blur((y>=top-1).astype(float),.7); ink=255-g; ink=ink*np.maximum(below,smooth(60,105,ink))
    x=np.arange(w)[None]; side=smooth(0,.17*w,np.minimum(x-xs[0],xs[-1]-x)); slope=1-(1-side)*smooth(0,.12*h,y-top) # its flanks run out into the snowfall
    cover=below*slope*(1-smooth(.3,.95,(y-top)/np.maximum(h*.98-top,1)))
    return 255-ink,np.maximum(cover,smooth(6,95,ink)*.9)
NAME=['']; INK=dict(far1=246,cranes=246,geese=246,people=244); FAINT={}
def run(name):
    NAME[0]=name
    kind,reach,least,count,*more=SHEETS[name]; gap=more[0] if more else 3
    g=clean(Image.open(f'{HERE}/sheets/{name}.webp')); lab,found=split(g,reach,least,count); out=[]
    for n,(k,b) in enumerate(found,1):
        pad=6; y0,y1=max(0,b[0]-pad),min(g.shape[0],b[1]+pad); x0,x1=max(0,b[2]-pad),min(g.shape[1],b[3]+pad)
        part=np.where(lab[y0:y1,x0:x1]==k,g[y0:y1,x0:x1],255.)
        if f'{name}-{n}' in SKYLINE: part,c=snow_of(part,SKYLINE[f'{name}-{n}'])
        else: c=cover_of(part,kind[n-1] if isinstance(kind,tuple) else kind,gap,SEAL.get(f'{name}-{n}',()),REACH.get(f'{name}-{n}',9))
        out.append((f'{name}-{n}',part,c))
        Image.merge('LA',[pic(part),pic(c*255)]).save(f'{PARTS}/{name}-{n}.png')
    return out
if __name__=='__main__':
    tiles=[]
    for name in sys.argv[1:]:
        for f in glob.glob(f'{PARTS}/{name}-*.png'): os.remove(f)
        for text,part,c in run(name):
            # on a coloured ground, so that what covers and what lets through can be told apart: ink lies over it, cover hides it
            ground=np.array([150,190,210.])[None,None]; light=ground*(1-c[...,None])+255*c[...,None]
            t=Image.fromarray((light*(part/255)[...,None]).clip(0,255).astype('uint8')); size=t.size; t.thumbnail((560,420)); ImageDraw.Draw(t).text((6,6),f'{text} {size[0]}x{size[1]}',fill=(180,0,0)); tiles.append(t)
    W=3; rows=[tiles[i:i+W] for i in range(0,len(tiles),W)]
    s=Image.new('RGB',(W*566,sum(max(t.height for t in r)+6 for r in rows)),(255,255,255)); y=0
    for r in rows:
        for i,t in enumerate(r): s.paste(t,(i*566,y))
        y+=max(t.height for t in r)+6
    s.save(f'{PARTS}/check.png'); print(s.size)
