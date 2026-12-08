'use strict';
/* ===== Các màn hình của bé ===== */
const Screens = {};

/* ---------- Màn chào ---------- */
Screens.splash = () => {
  const d = Store.data, profiles = Object.values(d.profiles);
  const start = id => {
    AudioEngine.unlock();
    if (id) Store.setActive(id);
    App.started = true;
    App.go('map', {}, { reset: true });
    setTimeout(() => say('chao'), 250);
  };
  const progress = h('div', { class: 'load-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${App.loadPct}%` }));
  App.onLoadProgress = pct => { const i = progress.firstChild; if (i) i.style.width = pct + '%'; if (pct >= 100) progress.classList.add('done'); };
  if (App.loadPct >= 100) progress.classList.add('done');
  return h('main', { class: 'screen splash' },
    h('button', { class: 'corner-gear', 'aria-label': 'Khu vực ba mẹ', onclick: () => parentGate(() => App.go('parent')) }, icon('gear')),
    h('div', { class: 'splash-hero' }, chick(170), h('h1', { class: 'app-name' }, 'Bé Học Chữ')),
    profiles.length > 1
      ? h('div', { class: 'profile-pick' }, profiles.map(p =>
        h('button', { class: 'btn profile-btn' + (p.id === d.active ? ' active' : ''), onclick: () => start(p.id), 'aria-label': p.name },
          h('span', { class: 'emoji' }, p.animal), h('span', { class: 'pname' }, p.name))))
      : h('button', { class: 'btn play-big', 'aria-label': 'Bắt đầu', onclick: () => start() }, icon('play')),
    progress,
  );
};

/* ---------- Bản đồ 6 chặng ---------- */
Screens.map = () => {
  const p = Store.profile();
  AudioEngine.setReplay(PROMPTS.chon_chang);
  const nodes = STAGES.map((s, i) => {
    const locked = s.n > p.unlocked;
    const isCur = s.n === p.unlocked;
    const passed = p.tests[s.n] && p.tests[s.n].passed;
    const ic = s.icon === 'tone' ? toneSvg('sac', 52) : h('span', { class: 'emoji' }, s.icon);
    return h('div', { class: 'map-row ' + (i % 2 ? 'right' : 'left') },
      h('button', {
        class: 'stage-node' + (locked ? ' locked' : '') + (isCur ? ' current' : ''),
        style: `--c:${s.color}`, 'aria-label': `Chặng ${s.n}: ${s.title}` + (locked ? ' (chưa mở)' : ''),
        onclick: () => {
          if (locked) { AudioEngine.sfx('soft'); say('khoa'); return; }
          App.go('stage', { n: s.n });
        },
      },
        ic, h('span', { class: 'node-num' }, s.n),
        locked ? h('span', { class: 'node-lock' }, icon('lock')) : null,
        passed ? h('span', { class: 'node-done', 'aria-label': 'Đã qua' }, icon('check')) : null,
      ),
      h('span', { class: 'node-label' }, s.title),
      isCur ? h('div', { class: 'map-chick' }, chick(64)) : null,
    );
  });
  return h('main', { class: 'screen map' },
    h('header', { class: 'topbar' },
      h('button', { class: 'btn icon-btn avatar', 'aria-label': 'Đổi bé', onclick: () => App.go('splash', {}, { reset: true }) }, h('span', { class: 'emoji' }, p.animal)),
      h('div', { class: 'topbar-title' }, starBadge()),
      h('div', { class: 'topbar-right' },
        h('button', { class: 'btn icon-btn', 'aria-label': 'Trò chơi', onclick: () => App.go('games') }, icon('game')),
        h('button', { class: 'btn icon-btn', 'aria-label': 'Bộ sưu tập', onclick: () => App.go('stickers') }, icon('book')),
        h('button', { class: 'btn icon-btn replay', 'aria-label': 'Nghe lại', onclick: () => AudioEngine.replay() }, icon('speaker')),
      ),
    ),
    h('div', { class: 'map-path' }, nodes),
    h('button', { class: 'corner-gear bottom', 'aria-label': 'Khu vực ba mẹ', onclick: () => parentGate(() => App.go('parent')) }, icon('gear')),
  );
};

/* ---------- Trong một chặng ---------- */
function tile({ icon: ic, label, onclick, cls = '' }) {
  return h('button', { class: 'tile ' + cls, onclick, 'aria-label': label },
    typeof ic === 'string' ? h('span', { class: 'tile-ic' }, ic) : h('span', { class: 'tile-ic' }, ic),
    h('span', { class: 'tile-label' }, label));
}
function gameOn(id) { return Store.profile().cfg.games[id] !== false; }
function openGame(id) {
  if (id === 'case') return App.go('match', { mode: 'case' });
  if (['match', 'bubble', 'memory', 'odd', 'spell', 'train', 'count', 'basket', 'hide', 'shoot'].includes(id)) return App.go(id);
  startQuiz(id);
}

Screens.stage = ({ n }) => {
  const s = STAGES[n - 1];
  AudioEngine.setReplay(PROMPTS.chon_bai);
  const tiles = [];
  const testTile = () => tile({ icon: icon('trophy'), label: 'Kiểm tra vui', cls: 'test', onclick: () => n === 2 ? startWriteTest() : startQuiz('test' + n, { test: true, stage: n }) });
  if (n === 1) {
    GROUPS.forEach(g => tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, g.label), label: 'Chữ ' + g.label, onclick: () => App.go('cards', { list: g.letters, idx: 0 }) })));
    if (gameOn('listen')) tiles.push(tile({ icon: '🎧', label: 'Nghe chọn chữ', onclick: () => startQuiz('listen') }));
    if (gameOn('case')) tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, 'A – a'), label: 'Nối chữ hoa – chữ thường', onclick: () => openGame('case') }));
    if (gameOn('memory')) tiles.push(tile({ icon: '🃏', label: 'Lật thẻ tìm đôi', onclick: () => openGame('memory') }));
    if (gameOn('shoot')) tiles.push(tile({ icon: '🎯', label: 'Bắn bóng chữ', onclick: () => openGame('shoot') }));
    if (gameOn('train')) tiles.push(tile({ icon: '🚂', label: 'Đoàn tàu chữ cái', onclick: () => openGame('train') }));
  } else if (n === 2) {
    tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, '| — ( )'), label: 'Nét cơ bản', onclick: () => App.go('write', { items: STROKES.nets.map(x => ({ type: 'net', id: x.id })), idx: 0 }) }));
    GROUPS.forEach(g => tiles.push(tile({ icon: h('span', { class: 'tile-letters hand' }, g.label), label: 'Viết ' + g.label, onclick: () => App.go('write', { items: g.letters.map(ch => ({ type: 'letter', ch })), idx: 0 }) })));
    if (gameOn('odd')) tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, 'b b d'), label: 'Tìm chữ khác', onclick: () => openGame('odd') }));
  } else if (n === 3) {
    tiles.push(tile({ icon: h('span', { class: 'tile-tones' }, toneSvg('huyen', 34), toneSvg('sac', 34), toneSvg('hoi', 34)), label: 'Học dấu', onclick: () => App.go('toneLearn') }));
    tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, 'mà'), label: 'Kéo dấu lên chữ', onclick: () => App.go('toneDrag') }));
    tiles.push(tile({ icon: '🎧', label: 'Nghe chọn dấu', onclick: () => startQuiz('tonePick') }));
    if (gameOn('basket')) tiles.push(tile({ icon: '🧺', label: 'Giỏ dấu thanh', onclick: () => openGame('basket') }));
  } else if (n === 4) {
    tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, 'b + a'), label: 'Ghép vần', onclick: () => App.go('van') }));
    tiles.push(tile({ icon: '🎧', label: 'Nghe chọn tiếng', onclick: () => startQuiz('vanPick') }));
    if (gameOn('count')) tiles.push(tile({ icon: '👏', label: 'Vỗ tay đếm tiếng', onclick: () => openGame('count') }));
  } else if (n === 5) {
    tiles.push(tile({ icon: '📖', label: 'Đọc từ', onclick: () => startQuiz('read') }));
    if (gameOn('match')) tiles.push(tile({ icon: '🔗', label: 'Nối chữ với hình', onclick: () => App.go('match') }));
    if (gameOn('first')) tiles.push(tile({ icon: '🔍', label: 'Tìm chữ đầu', onclick: () => startQuiz('first') }));
    if (gameOn('fill')) tiles.push(tile({ icon: '🧩', label: 'Điền chữ còn thiếu', onclick: () => startQuiz('fill') }));
    if (gameOn('spell')) tiles.push(tile({ icon: h('span', { class: 'tile-letters' }, 'c·a·m'), label: 'Xếp chữ thành từ', onclick: () => openGame('spell') }));
    if (gameOn('hide')) tiles.push(tile({ icon: '🕵️', label: 'Chữ trốn trong từ', onclick: () => openGame('hide') }));
  } else if (n === 6) {
    tiles.push(tile({ icon: '💪', label: 'Ôn chữ hay quên', onclick: () => startQuiz('review') }));
    if (gameOn('bubble')) tiles.push(tile({ icon: '🎈', label: 'Bắt bóng chữ', onclick: () => App.go('bubble') }));
  }
  tiles.push(testTile());
  return h('main', { class: 'screen stage', style: `--c:${s.color}` },
    topBar({ title: h('span', { class: 'stage-title' }, h('span', { class: 'stage-num' }, s.n), s.title), right: [starBadge()] }),
    h('div', { class: 'tile-grid' }, tiles),
  );
};

/* ---------- Thẻ chữ ---------- */
function highlightWord(word, ch) {
  const plain = stripTone(word); const k = plain.indexOf(ch);
  if (k < 0) return word;
  return [word.slice(0, k), h('b', { class: 'hl' }, word[k]), word.slice(k + 1)];
}
Screens.cards = ({ list, idx }) => {
  const l = L[list[idx]];
  const isNew = Store.markSeen(l.ch);
  if (isNew && Object.keys(Store.profile().seen).length % 5 === 0) Store.addStars(1);
  AudioEngine.setReplay([l.am, l.wordAudio]);
  setTimeout(() => AudioEngine.play(idx === 0 ? [PROMPTS.the_chu, l.am, l.wordAudio] : [l.am, l.wordAudio]), 150);
  const go = d => {
    const ni = idx + d;
    if (ni < 0) return;
    if (ni >= list.length) return finishActivity({ stars: 2 });
    App.go('cards', { list, idx: ni }, { replace: true });
  };
  return h('main', { class: 'screen cards' },
    topBar({ title: h('span', { class: 'dots' }, list.map((c, i) => h('i', { class: i === idx ? 'on' : i < idx ? 'past' : '' }))) }),
    h('div', { class: 'letter-card card-pop' },
      h('button', { class: 'big-letter', 'aria-label': 'Nghe âm chữ ' + l.ch, onclick: () => AudioEngine.play(l.am) },
        h('span', { class: 'up' }, l.up), h('span', { class: 'lo' }, l.ch)),
      h('button', { class: 'word-pic', 'aria-label': 'Nghe từ ' + l.word, onclick: () => AudioEngine.play(l.wordAudio) },
        h('span', { class: 'emoji' }, l.emoji), h('span', { class: 'word' }, highlightWord(l.word, l.ch))),
    ),
    h('div', { class: 'card-actions' },
      h('button', { class: 'btn act', 'aria-label': 'Nghe âm', onclick: () => AudioEngine.play(l.am) }, icon('ear'), h('small', null, 'âm')),
      h('button', { class: 'btn act', 'aria-label': 'Nghe tên chữ', onclick: () => AudioEngine.play(l.ten) }, h('span', { class: 'act-letter' }, l.ch), h('small', null, 'tên chữ')),
      h('button', { class: 'btn act', 'aria-label': 'Nghe từ', onclick: () => AudioEngine.play(l.wordAudio) }, icon('pic'), h('small', null, 'từ')),
    ),
    h('nav', { class: 'card-nav' },
      h('button', { class: 'btn nav-btn', 'aria-label': 'Chữ trước', disabled: idx === 0, onclick: () => go(-1) }, icon('back')),
      h('button', { class: 'btn nav-btn primary', 'aria-label': 'Chữ tiếp theo', onclick: () => go(1) }, icon('next')),
    ),
  );
};

/* ---------- Tập viết ---------- */
function startWriteTest() {
  const items = shuffle(LETTERS.map(l => l.ch)).slice(0, 5).map(ch => ({ type: 'letter', ch }));
  App.go('write', { items, idx: 0, test: true, results: [] });
}
Screens.write = ({ items, idx = 0, test = false, results = [] }) => {
  const item = items[idx];
  const net = item.type === 'net' ? STROKES.nets.find(x => x.id === item.id) : null;
  const strokes = net ? net.strokes : STROKES.letters[item.ch];
  const intro = idx === 0 ? [PROMPTS.tap_viet] : [];
  const letterAudio = item.type === 'letter' ? [L[item.ch].am] : [];
  AudioEngine.setReplay([...letterAudio, PROMPTS.tap_viet]);
  setTimeout(() => AudioEngine.play([...letterAudio, ...intro]), 150);

  const canvas = h('canvas', { class: 'write-canvas', 'aria-label': 'Ô viết chữ' });
  const box = h('div', { class: 'write-box' }, canvas);
  const result = h('div', { class: 'write-result', 'aria-live': 'polite' });
  const nextBtn = h('button', { class: 'btn nav-btn primary hidden', 'aria-label': 'Tiếp theo', onclick: () => goNext() }, icon('next'));
  let cur = 0, errs = [], tries = 0, user = null, done = false, size = 300, dpr = 1, demoT = 0, raf = 0;
  const ctx = canvas.getContext('2d');
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  function resize() {
    const avail = Math.min(box.clientWidth || 320, window.innerHeight - 250, 480);
    size = Math.max(220, avail); dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr; canvas.height = size * dpr;
    canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
    draw();
  }
  const S = v => v * size / 100;
  function path(pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(S(p[0]), S(p[1])) : ctx.moveTo(S(p[0]), S(p[1]))); }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = css('--paper'); ctx.fillRect(0, 0, size, size);
    // ô ly
    ctx.lineWidth = 1;
    for (let y = 10; y <= 100; y += 5) {
      ctx.strokeStyle = (y === 40 || y === 70) ? css('--grid-strong') : css('--grid');
      ctx.lineWidth = (y === 40 || y === 70) ? 2 : (y % 10 === 0 ? 1 : .5);
      ctx.beginPath(); ctx.moveTo(0, S(y)); ctx.lineTo(size, S(y)); ctx.stroke();
    }
    ctx.strokeStyle = css('--grid'); ctx.lineWidth = 1;
    for (let x = 10; x < 100; x += 15) { ctx.beginPath(); ctx.moveTo(S(x), 0); ctx.lineTo(S(x), size); ctx.stroke(); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // chữ mờ
    ctx.strokeStyle = css('--ghost'); ctx.lineWidth = S(9);
    strokes.forEach(s => { path(s); ctx.stroke(); });
    // nét đã xong
    ctx.strokeStyle = css('--ink-stroke'); ctx.lineWidth = S(5);
    strokes.slice(0, cur).forEach(s => { path(s); ctx.stroke(); });
    if (!done && strokes[cur]) {
      const s = strokes[cur];
      ctx.strokeStyle = css('--primary'); ctx.lineWidth = S(2.2); ctx.setLineDash([S(2.5), S(2.5)]);
      path(s); ctx.stroke(); ctx.setLineDash([]);
      drawArrow(s);
      // điểm bắt đầu + số thứ tự nét
      ctx.fillStyle = css('--good'); ctx.beginPath(); ctx.arc(S(s[0][0]), S(s[0][1]), S(4.2), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${S(5)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(cur + 1), S(s[0][0]), S(s[0][1]) + 0.5);
      // chấm chạy minh hoạ
      if (!user && !REDUCED() && strokeLen(s) > 6) {
        const pts = resample(s, 60), k = Math.floor(demoT * 59);
        const p = pts[Math.min(59, Math.max(0, k))];
        ctx.fillStyle = css('--primary'); ctx.globalAlpha = .85;
        ctx.beginPath(); ctx.arc(S(p[0]), S(p[1]), S(3), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
    }
    if (user && user.length) { ctx.strokeStyle = css('--ink-stroke'); ctx.lineWidth = S(5); path(user); ctx.stroke(); }
  }
  function drawArrow(s) {
    if (strokeLen(s) < 6) return;
    const pts = resample(s, 40), a = pts[Math.min(39, 26)], b = pts[Math.min(39, 29)];
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save(); ctx.translate(S(b[0]), S(b[1])); ctx.rotate(ang);
    ctx.fillStyle = css('--primary'); ctx.beginPath(); ctx.moveTo(S(4), 0); ctx.lineTo(-S(3), -S(3.5)); ctx.lineTo(-S(3), S(3.5)); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function loop(t) {
    demoT = ((t || 0) % 2200) / 1600; if (demoT > 1) demoT = 1;
    if (!user) draw();
    raf = requestAnimationFrame(loop);
  }
  const pt = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * 100 / r.width, (e.clientY - r.top) * 100 / r.height]; };
  canvas.addEventListener('pointerdown', e => { if (done) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId); user = [pt(e)]; draw(); });
  canvas.addEventListener('pointermove', e => { if (!user) return; e.preventDefault(); const p = pt(e); const l = user[user.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.7) { user.push(p); draw(); } });
  const up = () => {
    if (!user) return;
    const u = user; user = null;
    const res = matchStroke(u, strokes[cur]);
    if (res.ok) { errs.push(res.err); cur++; tries = 0; AudioEngine.sfx('good'); }
    else {
      tries++;
      if (tries >= 3) { errs.push(14); cur++; tries = 0; AudioEngine.play(NHAC.co_len); }
      else { AudioEngine.sfx('soft'); AudioEngine.play(res.reversed ? PROMPTS.theo_mui_ten : NHAC.thu_lai); }
    }
    draw();
    if (cur >= strokes.length) finish();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  function finish() {
    done = true; draw();
    const avg = errs.reduce((a, b) => a + b, 0) / errs.length;
    const stars = avg < 7 ? 3 : avg < 10 ? 2 : 1;
    if (item.type === 'letter') Store.setWriting(item.ch, stars);
    results = results.concat(stars);
    const words = ['Cố lên nhé', 'Giống rồi', 'Rất giống'];
    result.innerHTML = '';
    result.append(h('div', { class: 'rating r' + stars }, [1, 2, 3].map(i => icon('star', i <= stars ? 'gold' : 'dim'))), h('span', { class: 'rating-word' }, words[stars - 1]));
    AudioEngine.play([stars >= 2 ? praise() : NHAC.co_len, ...letterAudio]);
    if (test) setTimeout(goNext, 1800);
    else nextBtn.classList.remove('hidden');
  }
  function goNext() {
    if (!App.screen || App.screen.name !== 'write') return;
    if (idx + 1 < items.length) return App.go('write', { items, idx: idx + 1, test, results }, { replace: true });
    if (test) {
      const pct = results.filter(s => s >= 2).length / results.length;
      const unlocked = Store.setTest(2, pct);
      return finishActivity({ stars: 3, passed: pct >= 0.8, unlocked, test: true });
    }
    finishActivity({ stars: 2 });
  }
  App.onCleanup(() => cancelAnimationFrame(raf));
  App.onCleanup(() => window.removeEventListener('resize', resize));
  window.addEventListener('resize', resize);
  requestAnimationFrame(() => { resize(); raf = requestAnimationFrame(loop); });

  const label = net ? net.name : item.ch;
  return h('main', { class: 'screen write' },
    topBar({ title: h('span', { class: 'dots' }, items.map((c, i) => h('i', { class: i === idx ? 'on' : i < idx ? 'past' : '' }))) }),
    h('div', { class: 'write-head' },
      item.type === 'letter'
        ? h('button', { class: 'write-model', 'aria-label': 'Nghe chữ ' + label, onclick: () => AudioEngine.play(letterAudio) }, item.ch)
        : h('div', { class: 'write-model small' }, label),
      result),
    box,
    h('nav', { class: 'card-nav' },
      h('button', { class: 'btn nav-btn', 'aria-label': 'Viết lại', onclick: () => { cur = 0; errs = []; tries = 0; done = false; user = null; result.innerHTML = ''; nextBtn.classList.add('hidden'); draw(); } }, icon('eraser')),
      nextBtn),
  );
};

/* ---------- Dấu thanh: học ---------- */
Screens.toneLearn = () => {
  AudioEngine.setReplay(PROMPTS.hoc_dau);
  setTimeout(() => say('hoc_dau'), 150);
  return h('main', { class: 'screen tones' },
    topBar({}),
    h('div', { class: 'tone-grid' }, TONES.map(t =>
      h('button', { class: 'tone-card', 'aria-label': t.name, onclick: e => { pulse(e.currentTarget); Store.record('T', t.id, true); AudioEngine.play([t.file, t.sample]); } },
        toneSvg(t.id, 56), h('span', { class: 'tone-syl' }, withTone('ma', t)), h('small', null, t.name)))),
  );
};
function pulse(el) { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }

/* ---------- Dấu thanh: kéo dấu lên chữ ---------- */
Screens.toneDrag = () => {
  const bases = [{ c: 'm', key: 'ma' }, ...VAN_CONS];
  let base = bases[0], tone = 0;
  const text = () => base.c === 'm' ? withTone('ma', TONES[tone]) : vanText(base, tone);
  const audio = () => base.c === 'm' ? TONES[tone].sample : vanFile(base, tone);
  const syl = h('div', { class: 'syl-text' }, text());
  const zone = h('div', { class: 'drop-zone big', 'data-drop': 'syl', role: 'button', 'aria-label': 'Ô chữ, chạm để nghe', onclick: () => AudioEngine.play(audio()) }, syl);
  const apply = i => {
    tone = i; syl.textContent = text(); pulse(zone);
    AudioEngine.sfx('pop'); AudioEngine.play([TONES[i].file, audio()]);
    AudioEngine.setReplay([audio()]);
  };
  const toneTiles = TONES.map((t, i) => {
    const el = h('div', { class: 'drag-tile tone-tile', role: 'button', 'aria-label': t.name }, toneSvg(t.id, 40));
    draggable(el, { onDrop: () => apply(i), onTap: () => apply(i) });
    return el;
  });
  const chips = h('div', { class: 'chips' }, bases.map(b => h('button', {
    class: 'chip' + (b === base ? ' on' : ''), 'aria-label': 'Chữ ' + b.c + 'a',
    onclick: e => { base = b; tone = 0; syl.textContent = text(); chips.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); pulse(zone); AudioEngine.play(audio()); },
  }, b.c + 'a')));
  AudioEngine.setReplay(PROMPTS.keo_dau);
  setTimeout(() => AudioEngine.play([PROMPTS.keo_dau, audio()]), 150);
  return h('main', { class: 'screen tone-drag' }, topBar({}), chips, zone, h('div', { class: 'tile-row' }, toneTiles));
};

/* ---------- Ghép vần ---------- */
Screens.van = () => {
  let cons = null, vowel = null, tone = 0;
  const slotC = h('div', { class: 'slot', 'data-drop': 'c', 'aria-label': 'Ô phụ âm' });
  const slotV = h('div', { class: 'slot', 'data-drop': 'v', 'aria-label': 'Ô nguyên âm' });
  const slotT = h('div', { class: 'slot tone', 'data-drop': 't', 'aria-label': 'Ô dấu' });
  const result = h('button', { class: 'van-result', 'aria-label': 'Nghe đánh vần', onclick: () => spell() });
  const consAm = c => c.c === 'ch' ? PROMPTS.am_ch : L[c.c].am;
  function spell() {
    if (!cons || !vowel) return;
    const seq = [consAm(cons), L.a.am, vanFile(cons, 0)];
    if (tone > 0) seq.push(TONES[tone].file, vanFile(cons, tone));
    AudioEngine.setReplay(seq);
    AudioEngine.play(seq, 260);
  }
  function update(changed) {
    slotC.innerHTML = ''; slotV.innerHTML = ''; slotT.innerHTML = '';
    if (cons) slotC.append(cons.c); if (vowel) slotV.append('a');
    slotT.append(toneSvg(TONES[tone].id, 36));
    slotC.classList.toggle('filled', !!cons); slotV.classList.toggle('filled', !!vowel); slotT.classList.toggle('filled', tone > 0);
    if (changed) pulse(changed);
    if (cons && vowel) {
      result.textContent = vanText(cons, tone); result.classList.add('show');
      Store.record('V', vanText(cons, tone), true);
      spell();
    } else {
      result.textContent = ''; result.classList.remove('show');
      AudioEngine.play(cons && !vowel ? consAm(cons) : (!cons && vowel ? L.a.am : null));
    }
  }
  const mk = (label, kind, setter, aria) => {
    const el = h('div', { class: 'drag-tile', role: 'button', 'aria-label': aria }, label);
    draggable(el, {
      onTap: () => { AudioEngine.sfx('pop'); setter(); update(kind === 'c' ? slotC : kind === 'v' ? slotV : slotT); },
      onDrop: t => {
        if (t.dataset.drop === kind) { AudioEngine.sfx('pop'); setter(); update(t); }
        else { AudioEngine.sfx('soft'); AudioEngine.play(NHAC.thu_lai); }
      },
    });
    return el;
  };
  const consTiles = VAN_CONS.map(c => mk(c.c, 'c', () => { cons = c; }, 'Chữ ' + c.c));
  const vTiles = [mk('a', 'v', () => { vowel = 'a'; }, 'Chữ a')];
  const tTiles = TONES.map((t, i) => mk(toneSvg(t.id, 32), 't', () => { tone = i; }, t.name));
  AudioEngine.setReplay(PROMPTS.ghep_van);
  setTimeout(() => say('ghep_van'), 150);
  setTimeout(() => update(), 0);
  return h('main', { class: 'screen van' },
    topBar({ right: [h('button', { class: 'btn icon-btn', 'aria-label': 'Xoá', onclick: () => { cons = null; vowel = null; tone = 0; update(); } }, icon('eraser'))] }),
    h('div', { class: 'slots' }, slotC, h('span', { class: 'plus' }, '+'), slotV, h('span', { class: 'plus' }, '+'), slotT),
    result,
    h('div', { class: 'tile-row cons' }, consTiles),
    h('div', { class: 'tile-row' }, vTiles, h('span', { class: 'sep' }), tTiles),
  );
};

/* ---------- Trò chơi, bộ sưu tập ---------- */
Screens.games = () => {
  AudioEngine.setReplay(PROMPTS.tro_choi);
  setTimeout(() => say('tro_choi'), 150);
  const p = Store.profile();
  const list = GAMES.filter(g => p.cfg.games[g.id] !== false);
  const open = openGame;
  return h('main', { class: 'screen games' },
    topBar({ right: [starBadge()] }),
    list.length ? h('div', { class: 'tile-grid' }, list.map(g => tile({ icon: g.icon, label: g.title, onclick: () => open(g.id) })))
      : h('p', { class: 'empty' }, 'Ba mẹ đã tắt các trò chơi.'),
  );
};
Screens.stickers = () => {
  const p = Store.profile();
  AudioEngine.setReplay(PROMPTS.bo_suu_tap);
  setTimeout(() => say('bo_suu_tap'), 150);
  const toNext = STARS_PER_STICKER - (p.stars % STARS_PER_STICKER);
  return h('main', { class: 'screen stickers' },
    topBar({ right: [starBadge()] }),
    h('div', { class: 'next-sticker', 'aria-label': `Còn ${toNext} sao nữa có bạn mới` },
      Array.from({ length: STARS_PER_STICKER }, (_, i) => icon('star', i < STARS_PER_STICKER - toNext ? 'gold' : 'dim'))),
    h('div', { class: 'sticker-grid' }, STICKERS.map(s => {
      const has = p.stickers.includes(s);
      return h('button', { class: 'sticker' + (has ? '' : ' locked'), 'aria-label': has ? 'Bạn thú' : 'Chưa có', onclick: e => { if (has) { AudioEngine.sfx('pop'); pulse(e.currentTarget); } } }, has ? s : '?');
    })),
  );
};

/* ---------- Màn khen thưởng ---------- */
function finishActivity({ stars = 2, passed = null, unlocked = false, test = false }) {
  const got = Store.addStars(stars);
  App.go('reward', { stars, passed, unlocked, test, got }, { replace: true });
}
Screens.reward = ({ stars, passed, unlocked, test, got }) => {
  const seq = [praise()];
  if (test && passed === false) seq.push(PROMPTS.on_them);
  if (unlocked) seq.push(PROMPTS.mo_khoa);
  if (got && got.length) seq.push(PROMPTS.tang_qua);
  AudioEngine.setReplay(seq);
  setTimeout(() => { AudioEngine.sfx('star'); AudioEngine.play(seq, 300); }, 200);
  const el = h('main', { class: 'screen reward' },
    h('div', { class: 'reward-box card-pop' },
      chick(140),
      h('div', { class: 'reward-stars' }, Array.from({ length: stars }, (_, i) => h('span', { style: `animation-delay:${i * .15}s` }, icon('star', 'gold')))),
      unlocked ? h('div', { class: 'reward-unlock' }, '🔓') : null,
      got && got.length ? h('div', { class: 'reward-sticker' }, got.join(' ')) : null,
    ),
    h('nav', { class: 'card-nav' },
      h('button', { class: 'btn nav-btn primary', 'aria-label': 'Tiếp tục', onclick: () => App.back() }, icon('next')),
    ),
  );
  setTimeout(() => confetti(el), 100);
  return el;
};
