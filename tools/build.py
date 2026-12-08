#!/usr/bin/env python3
"""Tạo precache.js (danh sách file để chạy offline) và icon app.

Chạy lại mỗi khi sửa code hoặc thêm file giọng thu:
    python3 tools/build.py
"""
import hashlib
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {'tools', '.git', 'node_modules'}
SKIP_FILES = {'sw.js', 'precache.js', '.DS_Store', 'README.md', 'danh_sach_file.csv'}


def make_icons():
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print('Bỏ qua icon (chưa có Pillow)')
        return
    os.makedirs(os.path.join(ROOT, 'icons'), exist_ok=True)

    def draw(size, pad_ratio, bg='#ffb703', rounded=True):
        S = 1024
        im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        if rounded:
            d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=bg)
        else:
            d.rectangle([0, 0, S, S], fill=bg)
        k = (1 - 2 * pad_ratio)  # thu nhỏ hình gà vào vùng an toàn
        cx, cy = S / 2, S / 2 + S * .03

        def c(x, y):  # toạ độ gốc 120x124 -> ảnh
            return (cx + (x - 60) * S / 124 * k, cy + (y - 66) * S / 124 * k)

        def ell(x0, y0, x1, y1, fill):
            a, b = c(x0, y0), c(x1, y1)
            d.ellipse([a[0], a[1], b[0], b[1]], fill=fill)
        ell(7, 55, 27, 89, '#f7c21b'); ell(93, 55, 113, 89, '#f7c21b')
        ell(16, 22, 104, 110, '#ffd23f')
        ell(33, 64, 87, 104, '#ffe680')
        ell(38, 47, 52, 61, '#2b2140'); ell(68, 47, 82, 61, '#2b2140')
        ell(45, 49, 50, 54, '#ffffff'); ell(75, 49, 80, 54, '#ffffff')
        ell(28.5, 62.5, 41.5, 75.5, '#ff9aa2'); ell(78.5, 62.5, 91.5, 75.5, '#ff9aa2')
        d.polygon([c(52, 64), c(68, 64), c(60, 73)], fill='#ff8a00')
        w = int(6 * S / 124 * k)
        d.line([c(58, 22), c(55, 12)], fill='#f4a300', width=w)
        d.line([c(58, 22), c(64, 13)], fill='#f4a300', width=w)
        return im.resize((size, size), Image.LANCZOS)

    draw(192, .08).save(os.path.join(ROOT, 'icons/icon-192.png'))
    draw(512, .08).save(os.path.join(ROOT, 'icons/icon-512.png'))
    draw(512, .2, rounded=False).save(os.path.join(ROOT, 'icons/icon-maskable-512.png'))
    draw(180, .1, rounded=False).convert('RGB').save(os.path.join(ROOT, 'icons/apple-touch-icon.png'))


def build_precache():
    files, h = [], hashlib.sha256()
    for base, dirs, names in os.walk(ROOT):
        dirs[:] = sorted(x for x in dirs if x not in SKIP_DIRS and not x.startswith('.'))
        for n in sorted(names):
            if n in SKIP_FILES or n.startswith('.'):
                continue
            p = os.path.join(base, n)
            rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
            files.append(rel)
            h.update(rel.encode())
            with open(p, 'rb') as f:
                h.update(f.read())
    with open(os.path.join(ROOT, 'sw.js'), 'rb') as f:
        h.update(f.read())
    total = sum(os.path.getsize(os.path.join(ROOT, f)) for f in files)
    out = ('// Tự sinh bởi tools/build.py – đừng sửa tay.\n'
           f'self.PRECACHE_HASH = {json.dumps(h.hexdigest()[:10])};\n'
           f'self.PRECACHE = {json.dumps(["./"] + files, ensure_ascii=False, indent=0)};\n')
    with open(os.path.join(ROOT, 'precache.js'), 'w', encoding='utf-8') as f:
        f.write(out)
    print(f'precache.js: {len(files)} file, {total / 1024 / 1024:.1f} MB, hash {h.hexdigest()[:10]}')


if __name__ == '__main__':
    if '--no-icons' not in sys.argv:
        make_icons()
    build_precache()
