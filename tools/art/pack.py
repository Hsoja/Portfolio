"""Frames -> three sprite atlases (characters 1-8, characters 9-16, desks + plant)."""
from PIL import Image, ImageFilter
import os
P = ['ana', 'leo', 'mia', 'omar', 'sofi', 'teo', 'lucia', 'diego', 'nina', 'hugo', 'vale', 'bruno', 'bibo', 'nova', 'canela', 'pixel']
D = P[:12]
CW, CH, COLS, PER = 132, 180, 16, 53

def finish(p):
    """crisper colours plus a thin dark rim so the figure reads on any floor."""
    im = Image.open('hd/' + p + '.png').convert('RGBA'); a = im.getchannel('A')
    rgb = im.convert('RGB').filter(ImageFilter.UnsharpMask(radius=1.3, percent=80, threshold=2))
    im = rgb.convert('RGBA'); im.putalpha(a)
    fat = a.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.6))
    base = Image.new('RGBA', im.size, (30, 18, 14, 0)); base.putalpha(fat.point(lambda v: int(v * .72)))
    base.alpha_composite(im); return base

def save(im, name):
    im.save(name, 'WEBP', quality=82, method=6, alpha_quality=88); print(name, im.size, os.path.getsize(name))

for i in range(2):
    atlas = Image.new('RGBA', (COLS * CW, -(-8 * PER // COLS) * CH), (0, 0, 0, 0))
    for n, name in enumerate(P[i * 8:i * 8 + 8]):
        frames = [f'{name}_{d}_{f}' for d in range(5) for f in list(range(8)) + ['i']]
        if n + i * 8 < 14:                      # dogs do not talk
            frames += [f'{name}_{d}_t{k}' for d in (1, 2) for k in range(4)]
        for k, f in enumerate(frames):
            c = n * PER + k; atlas.paste(finish(f), ((c % COLS) * CW, (c // COLS) * CH))
    save(atlas, f'atlas{i + 1}.webp')
atlas = Image.new('RGBA', (8 * 216, 6 * 204 + 120), (0, 0, 0, 0))
for n, name in enumerate(D):
    for f in range(4):
        c = n * 4 + f; atlas.paste(finish(f'desk_{name}_{f}'), ((c % 8) * 216, (c // 8) * 204))
atlas.paste(finish('plant'), (0, 6 * 204))
save(atlas, 'atlas3.webp')
