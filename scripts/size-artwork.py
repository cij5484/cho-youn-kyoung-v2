"""Smaller copies of the album and poster art, for screens that show it small. Run after adding a work."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent / 'src'
albums = ['ji-young-hee', 'yeongsan', 'pyeongjo', 'han-beom-su']
fronts = [f'{"works" if a == "han-beom-su" else "home"}/assets/{a}-front' for a in albums]
backs = [f'home/assets/{a}-back' for a in albums[:3]] + ['album-detail/assets/hanbeomsu-back']
inside = [f'album-detail/assets/{a}-{part}' for a in ('jyh', 'yeongsan', 'pyeongjo', 'hanbeomsu')
          for part in ('cd-label', 'interior-booklet', 'interior-tray', 'booklet-02', 'booklet-04')] + ['album-detail/assets/hanbeomsu-booklet-01']
posters = ['home/assets/sanjo-poster', 'works/assets/haegeum-recital-poster', 'home/assets/pulgo-yeokda-poster']

for names, widths in ((fronts, (320, 640, 1080)), (backs + inside, (640, 1080)), (posters, (640, 1080))):
    for name in names:
        source = root / f'{name}.webp'
        if not source.exists():
            continue
        image = Image.open(source)
        for width in widths:
            target = root / 'sized' / f'{source.stem}-{width}.webp'
            image.resize((width, round(image.height * width / image.width)), Image.LANCZOS).save(target, quality=84, method=6)
            print(target.name, source.stat().st_size // 1000, '->', target.stat().st_size // 1000)
