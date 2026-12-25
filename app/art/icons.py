"""Makes every icon and start picture of the app from art/icon.png.   python3 art/icons.py  (needs pillow)"""
import os
from PIL import Image, ImageDraw, ImageFilter
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
R, X, DARK = 'android/app/src/main/res', 'ios/App/App/Assets.xcassets', (10, 9, 13)
src = Image.open('art/icon.png').convert('RGB'); fit = lambda n, i=src: i.resize((n, n), Image.LANCZOS)
def cut(n, r):  # the picture with round corners (r = 0.5: a circle)
    m = Image.new('L', (n * 4, n * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), int(n * 4 * r), fill=255); i = fit(n).convert('RGBA'); i.putalpha(m.resize((n, n), Image.LANCZOS)); return i
fit(512).save('art/play-icon-512.png', optimize=True); fit(1024).save(f'{X}/AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
back = Image.blend(fit(432).filter(ImageFilter.GaussianBlur(40)), Image.new('RGB', (432, 432), DARK), .45)
for d, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    out = f'{R}/mipmap-{d}/ic_launcher'; a, b = int(48 * k), int(108 * k)
    cut(a, .22).save(out + '.png', optimize=True); cut(a, .5).save(out + '_round.png', optimize=True); fit(b, back).save(out + '_back.png', optimize=True)
    # phones show the middle 72 of 108 parts, cut to a circle or another round shape: the whole picture stands there
    n = round(73 * k); f = Image.new('RGBA', (b, b), (0, 0, 0, 0)); f.paste(fit(n), ((b - n) // 2,) * 2); f.save(out + '_foreground.png', optimize=True)
def start(p, size, n):  # the picture shown while the game starts
    o = Image.open(p); i = Image.new(o.mode, o.size, (0, 0, 0, 0) if o.mode == 'RGBA' and size == 'clear' else DARK); c = cut(n, .22); i.paste(c, ((o.width - n) // 2, (o.height - n) // 2), c); i.save(p, optimize=True)
w = Image.open(f'{R}/drawable-nodpi/splash_icon.png').width; start(f'{R}/drawable-nodpi/splash_icon.png', 'clear', round(w * .5))
for e in ('', '-1', '-2'): start(f'{X}/Splash.imageset/splash-2732x2732{e}.png', 'dark', 760)
