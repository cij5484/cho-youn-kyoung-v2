"""One small file per Korean typeface with only the characters the V2 and Classic sources contain.
Run after adding text with new characters (tests/font-characters.test.ts says when):
  pip install fonttools brotli; python3 scripts/subset-fonts.py <folder with serif.ttf and sans.ttf>
serif.ttf, sans.ttf: ofl/notoserifkr/NotoSerifKR[wght].ttf and ofl/notosanskr/NotoSansKR[wght].ttf of github.com/google/fonts."""
import sys
from pathlib import Path
from fontTools import subset

root = Path(__file__).resolve().parent.parent
sources = [root / 'src', root.parent / 'cho-youn-kyoung' / 'src']
characters = {chr(code) for code in range(32, 127)}
for folder in sources:
    for path in folder.rglob('*'):
        if path.suffix in ('.ts', '.tsx', '.css', '.json'):
            characters |= {c for c in path.read_text('utf8') if ord(c) > 31}
(root / 'src/fonts/characters.txt').write_text(''.join(sorted(characters)), 'utf8')
for name in ('serif', 'sans'):
    options = subset.Options(); options.flavor = 'woff2'
    options.layout_features = ['ccmp', 'kern', 'liga', 'locl', 'mark', 'mkmk']
    font = subset.load_font(str(Path(sys.argv[1]) / f'{name}.ttf'), options)
    missing = sorted(c for c in characters if ord(c) not in font.getBestCmap())
    subsetter = subset.Subsetter(options); subsetter.populate(unicodes=map(ord, characters)); subsetter.subset(font)
    target = root / f'src/fonts/noto-{name}-kr.woff2'
    subset.save_font(font, str(target), options)
    print(target.name, target.stat().st_size, 'not in this typeface:', ''.join(missing))
