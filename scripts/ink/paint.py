"""Paints one sheet after another through the Codex CLI: python scripts/ink/paint.py <name> ... ; skips what is already in sheets/"""
import glob,os,shutil,subprocess,sys,time
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))
CODEX=os.environ.get('CODEX') or shutil.which('codex')
HOME=os.path.expanduser('~/.codex/generated_images')
STYLE=("A high-resolution museum scan of a genuine 18th-century Korean (Joseon) ink painting on absorbent mulberry paper, with the paper itself removed so that only the ink is left on PURE WHITE #FFFFFF. "
 "Painted fast and loosely with a soft wet goat-hair brush: first broad, watery, pale grey washes that pool, bleed and leave soft tide marks, then darker strokes laid over them while still damp, and last a few accents of deep black. "
 "Rich range of ink from almost transparent grey to black; soft blurred edges where water spread, dry streaky 'flying white' where the brush ran out. Imperfect, unplanned, economical, much left out. "
 "It must NOT look like pencil, pen, engraving, etching, woodcut, stamp, charcoal, vector, 3D render, photograph or modern digital illustration; no even hatching, no uniform fine lines, no hard outline all around. "
 "Black ink only, no colour, no paper texture, no text, no calligraphy, no seal, no frame, no cast shadow, nothing behind the objects. ")
APART="Each stands alone with wide empty white space around it; they never touch each other or the edge of the picture. "
FADE="The lower part of each one gets paler and melts into white mist, without any base line. "
ART={}
exec(open(f'{HERE}/art.py',encoding='utf-8').read())
for name in sys.argv[1:]:
    out=f'{HERE}/sheets/{name}.webp'
    if os.path.exists(out): continue
    t=time.time(); before=set(glob.glob(HOME+'/*/*.png'))
    size,text=ART[name]
    p=("Use your built-in image generation tool exactly once to make one image ("+{'wide':'landscape 3:2','tall':'portrait 2:3','square':'square'}[size]+", highest quality). Then stop and answer with the single word done. Run no shell commands, write no files.\n\nThe picture: "+STYLE+text)
    r=subprocess.run([CODEX,'exec','--skip-git-repo-check','--ephemeral','-s','read-only','-C',os.getcwd(),p],stdin=subprocess.DEVNULL,capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=900)
    new=sorted(set(glob.glob(HOME+'/*/*.png'))-before,key=os.path.getmtime)
    if new: Image.open(new[-1]).convert('L').save(out,quality=86,method=6)
    print(name,r.returncode,bool(new),round(time.time()-t),'s','' if new else (r.stdout or '')[-300:]+(r.stderr or '')[-300:],flush=True)
