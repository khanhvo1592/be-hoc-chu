#!/usr/bin/env python3
"""Ghép video giới thiệu từ kết quả của tools/record.mjs.
python3 tools/assemble.py <thư mục quay> <file mp4 xuất>
Khung 1080x1920: màn hình app ở giữa, phụ đề ở dưới, tiếng là chính các file giọng thu đã phát."""
import json, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont

REC, OUT = sys.argv[1], sys.argv[2]
APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
meta = json.load(open(os.path.join(REC, 'meta.json')))
W, H, FPS = 1080, 1920, 30
BG = (255, 243, 214)
APP_H = 1490; APP_W = round(780 * APP_H / 1688); APP_X = (W - APP_W) // 2; APP_Y = 50
CAP_Y = APP_Y + APP_H + 30

frames = meta['frames']; t0 = frames[0]['t']; t_end = meta['tEnd']

# 1. danh sách khung hình theo thời lượng thật
with open(os.path.join(REC, 'frames.txt'), 'w') as f:
    for i, fr in enumerate(frames):
        nxt = frames[i + 1]['t'] if i + 1 < len(frames) else t_end
        f.write(f"file 'frames/{fr['file']}'\nduration {max(nxt - fr['t'], 0.001):.4f}\n")
    f.write(f"file 'frames/{frames[-1]['file']}'\n")

# 2. nền + phụ đề dạng ảnh PNG
def font(size, bold=True):
    for p, idx in [('/System/Library/Fonts/Avenir Next.ttc', 2 if bold else 0), ('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 0)]:
        try: return ImageFont.truetype(p, size, index=idx)
        except Exception: pass
    return ImageFont.load_default()

bg = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(bg)
d.rounded_rectangle([APP_X - 10, APP_Y - 10, APP_X + APP_W + 10, APP_Y + APP_H + 10], 46, fill=(43, 33, 64))
bg.save(os.path.join(REC, 'bg.png'))

caps = []
for i, c in enumerate(meta['captions']):
    img = Image.new('RGBA', (W, H - CAP_Y), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    lines = c['text'].split('\n')
    sizes = [50, 40]
    y = 22 if len(lines) > 1 else 70
    for j, line in enumerate(lines):
        f = font(sizes[min(j, 1)], bold=(j == 0))
        w = dr.textlength(line, font=f)
        dr.text(((W - w) / 2, y), line, font=f, fill=(43, 33, 64) if j == 0 else (110, 90, 70))
        y += sizes[min(j, 1)] + 26
    p = os.path.join(REC, f'cap{i:02d}.png'); img.save(p)
    caps.append((p, c['start'] - t0, (c.get('end') or t_end) - t0))

# 3. lệnh ffmpeg
args = ['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', str(FPS), '-i', os.path.join(REC, 'bg.png'),
        '-f', 'concat', '-safe', '0', '-i', os.path.join(REC, 'frames.txt')]
for p, _, _ in caps: args += ['-loop', '1', '-framerate', str(FPS), '-i', p]
audio = [a for a in meta['audio'] if a['t'] >= t0 - 0.05]
for a in audio: args += ['-i', os.path.join(APP, a['f'])]
dur = t_end - t0
fc = [f'[1:v]fps={FPS},scale={APP_W}:{APP_H}:flags=lanczos[app]', f'[0:v][app]overlay={APP_X}:{APP_Y}[v0]']
last = 'v0'
for i, (_, s, e) in enumerate(caps):
    k = 2 + i
    fade = f"[{k}:v]format=rgba,fade=in:st={max(s,0):.2f}:d=0.25:alpha=1,fade=out:st={max(e-0.25,0):.2f}:d=0.25:alpha=1[c{i}]"
    fc.append(fade)
    fc.append(f"[{last}][c{i}]overlay=0:{CAP_Y}:enable='between(t,{s:.2f},{e:.2f})'[v{i+1}]")
    last = f'v{i+1}'
base = 2 + len(caps)
alabels = []
for i, a in enumerate(audio):
    start = max(a['t'] - t0, 0); length = (a['e'] or t_end) - a['t']
    fc.append(f"[{base+i}:a]atrim=0:{length:.3f},adelay={int(start*1000)}|{int(start*1000)},aresample=44100[a{i}]")
    alabels.append(f'[a{i}]')
fc.append(''.join(alabels) + f"amix=inputs={len(alabels)}:normalize=0:dropout_transition=0,apad,atrim=0:{dur:.3f},afade=out:st={dur-1.2:.2f}:d=1.2[aout]")
fc.append(f"[{last}]fade=in:st=0:d=0.4,fade=out:st={dur-0.8:.2f}:d=0.8,format=yuv420p[vout]")
with open(os.path.join(REC, 'filter.txt'), 'w') as f: f.write(';\n'.join(fc))
args += ['-/filter_complex', os.path.join(REC, 'filter.txt'), '-map', '[vout]', '-map', '[aout]',
         '-t', f'{dur:.3f}', '-r', str(FPS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
         '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT]
r = subprocess.run(args, capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr[-3000:])
print(f'Xong: {OUT} ({dur:.1f} giây, {len(caps)} phụ đề, {len(audio)} đoạn tiếng)')
