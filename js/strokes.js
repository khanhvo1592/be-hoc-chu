'use strict';
/* ===== Nét viết chữ thường trên ô ly (toạ độ 0..100). Dòng kẻ đậm: 40 (đầu chữ nhỏ) và 70 (chân chữ). ===== */
const STROKES = (() => {
  const arc = (cx, cy, rx, ry, a0, a1) => {
    const n = Math.max(8, Math.round(Math.abs(a1 - a0) / 8)), p = [];
    for (let k = 0; k <= n; k++) {
      const a = (a0 + (a1 - a0) * k / n) * Math.PI / 180;
      p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return p;
  };
  const line = (x1, y1, x2, y2) => [[x1, y1], [x2, y2]];
  const cat = (...parts) => parts.reduce((acc, p) => {
    if (!acc.length) return p.slice();
    const l = acc[acc.length - 1], f = p[0];
    return acc.concat(Math.hypot(l[0] - f[0], l[1] - f[1]) < 0.6 ? p.slice(1) : p);
  }, []);
  const hat = cx => [[cx - 7, 35], [cx, 27], [cx + 7, 35]];
  const oShape = arc(48, 55, 14, 15, -50, -410);
  const oFull = arc(50, 55, 14, 15, -60, -420);
  const aL = [oShape, line(62, 40, 62, 70)];
  const eL = [cat(line(36, 55, 64, 55), arc(50, 55, 14, 15, 0, -320))];
  const uL = [cat(line(36, 40, 36, 57), arc(50, 57, 14, 13, 180, 0)), line(64, 40, 64, 70)];
  const dL = [oShape, line(62, 15, 62, 70)];
  const letters = {
    'a': aL,
    'ă': [...aL, arc(48, 29, 7, 5, 180, 0)],
    'â': [...aL, hat(48)],
    'b': [line(36, 15, 36, 70), arc(50, 55, 14, 15, 180, 540)],
    'c': [arc(52, 55, 14, 15, -40, -320)],
    'd': dL,
    'đ': [...dL, line(54, 26, 70, 26)],
    'e': eL,
    'ê': [...eL, hat(50)],
    'g': [oShape, cat(line(62, 40, 62, 86), arc(52, 86, 10, 7, 0, 160))],
    'h': [line(36, 15, 36, 70), cat(arc(50, 55, 14, 13, 180, 360), line(64, 55, 64, 70))],
    'i': [line(50, 40, 50, 70), line(50, 29, 50, 30)],
    'k': [line(36, 15, 36, 70), [[62, 40], [37, 57], [63, 70]]],
    'l': [line(50, 15, 50, 70)],
    'm': [line(28, 40, 28, 70), cat(arc(38, 52, 10, 11, 180, 360), line(48, 52, 48, 70)), cat(arc(58, 52, 10, 11, 180, 360), line(68, 52, 68, 70))],
    'n': [line(36, 40, 36, 70), cat(arc(50, 55, 14, 13, 180, 360), line(64, 55, 64, 70))],
    'o': [oFull],
    'ô': [oFull, hat(50)],
    'ơ': [oFull, line(62, 45, 71, 37)],
    'p': [line(36, 40, 36, 92), arc(50, 55, 14, 15, 180, 540)],
    'q': [oShape, line(62, 40, 62, 92)],
    'r': [line(38, 40, 38, 70), arc(52, 53, 14, 11, 180, 300)],
    's': [cat(arc(50, 48, 12, 8, -20, -270), arc(50, 63, 12, 7, -90, 160))],
    't': [line(48, 24, 48, 70), line(39, 40, 58, 40)],
    'u': uL,
    'ư': [...uL, line(64, 42, 72, 36)],
    'v': [[[35, 40], [50, 70], [65, 40]]],
    'x': [line(36, 40, 64, 70), line(64, 40, 36, 70)],
    'y': [line(36, 40, 51, 68), line(66, 40, 44, 92)],
  };
  const nets = [
    { id: 'ngang', name: 'Nét ngang', strokes: [line(25, 55, 75, 55)] },
    { id: 'so', name: 'Nét sổ thẳng', strokes: [line(50, 25, 50, 85)] },
    { id: 'xien1', name: 'Nét xiên phải', strokes: [line(35, 30, 65, 82)] },
    { id: 'xien2', name: 'Nét xiên trái', strokes: [line(65, 30, 35, 82)] },
    { id: 'mocnguoc', name: 'Nét móc ngược', strokes: [cat(line(42, 30, 42, 68), arc(52, 68, 10, 12, 180, 0))] },
    { id: 'mocxuoi', name: 'Nét móc xuôi', strokes: [cat(arc(48, 46, 10, 12, 180, 360), line(58, 46, 58, 82))] },
    { id: 'congtrai', name: 'Nét cong trái', strokes: [arc(54, 55, 18, 22, -40, -320)] },
    { id: 'congphai', name: 'Nét cong phải', strokes: [arc(46, 55, 18, 22, 220, 500)] },
    { id: 'tron', name: 'Nét cong kín', strokes: [arc(50, 55, 18, 22, -60, -420)] },
  ];
  return { letters, nets };
})();

/* ----- So khớp nét ----- */
function strokeLen(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
function resample(p, n) {
  if (p.length < 2) return Array.from({ length: n }, () => p[0] || [0, 0]);
  const total = strokeLen(p), step = total / (n - 1), out = [p[0].slice()];
  let acc = 0, prev = p[0];
  for (let i = 1; i < p.length && out.length < n; i++) {
    let cur = p[i], d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
    while (acc + d >= step && out.length < n) {
      const t = (step - acc) / d;
      const q = [prev[0] + t * (cur[0] - prev[0]), prev[1] + t * (cur[1] - prev[1])];
      out.push(q); prev = q; d = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]); acc = 0;
    }
    acc += d; prev = cur;
  }
  while (out.length < n) out.push(p[p.length - 1].slice());
  return out;
}
function meanDist(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); return s / a.length; }
// Trả về {ok, err, reversed}
function matchStroke(user, tpl) {
  if (!user.length) return { ok: false, err: 99 };
  if (strokeLen(tpl) < 6) { // chấm
    const c = tpl[0];
    const d = Math.min(...user.map(u => Math.hypot(u[0] - c[0], u[1] - c[1])));
    return { ok: d < 12, err: Math.min(d, 15) };
  }
  if (strokeLen(user) < strokeLen(tpl) * 0.35) return { ok: false, err: 30 };
  const N = 32, u = resample(user, N), t = resample(tpl, N);
  const fwd = meanDist(u, t), rev = meanDist(u.slice().reverse(), t);
  const reversed = rev < fwd * 0.6 && fwd > 12;
  return { ok: fwd < 13 && !reversed, err: fwd, reversed };
}
