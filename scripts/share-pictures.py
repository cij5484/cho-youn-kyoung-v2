"""The 1200 x 630 pictures shown when a page's address is shared. Run after changing a cover, a poster or the portrait."""
from pathlib import Path
from PIL import Image, ImageFilter

root = Path(__file__).resolve().parent.parent
out = root / 'src/seo/share'
out.mkdir(exist_ok=True)
W, H = 1200, 630


def save(image, name):
    image.save(out / f'{name}.jpg', quality=86, optimize=True, progressive=True)


portrait = Image.open(root / 'src/home/assets/artist-portrait.jpg').convert('RGB')
save(portrait.crop((0, 480, 1800, 1425)).resize((W, H), Image.LANCZOS), 'cho-youn-kyoung')

# Some apps cut the picture to a square: the work stands whole in the middle.
for name, source, height in (
    ('ji-young-hee', 'src/home/assets/ji-young-hee-front.webp', 500),
    ('yeongsan', 'src/home/assets/yeongsan-front.webp', 500),
    ('pyeongjo', 'src/home/assets/pyeongjo-front.webp', 500),
    ('han-beom-su', 'src/works/assets/han-beom-su-front.webp', 500),
    ('pulgo-yeokda', 'src/home/assets/pulgo-yeokda-poster.webp', 580),
    ('sanjo-gil', 'src/home/assets/sanjo-poster.webp', 580),
    ('haegeum-recital', 'src/works/assets/haegeum-recital-poster.webp', 580),
):
    work = Image.open(root / source).convert('RGB')
    work = work.resize((round(work.width * height / work.height), height), Image.LANCZOS)
    x, y = (W - work.width) // 2, (H - height) // 2
    shadow = Image.new('L', (W, H))
    shadow.paste(105, (x + 4, y + 12, x + work.width - 4, y + height + 8))
    picture = Image.new('RGB', (W, H), '#e6dfd2')
    picture.paste('#2a241c', mask=shadow.filter(ImageFilter.GaussianBlur(16)))
    picture.paste(work, (x, y))
    save(picture, name)
