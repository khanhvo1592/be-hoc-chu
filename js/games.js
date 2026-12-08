'use strict';
/* ===== Trò chơi, câu đố, kiểm tra. Không đồng hồ, không trừ điểm; sai thì gợi ý và thử lại. ===== */

function letterPool(def) {
  const p = Store.profile();
  if (p.cfg.focus) { const g = GROUPS.find(x => x.id === p.cfg.focus); if (g) return g.letters; }
  return def || LETTERS.map(l => l.ch);
}
const recent = [];
function pickTarget(pool, weightFn) {
  let cands = pool.filter(x => !recent.includes(x));
  if (!cands.length) cands = pool.slice();
  const w = cands.map(c => weightFn ? weightFn(c) : 1), tot = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot, t = cands[0];
  for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) { t = cands[i]; break; } }
  recent.push(t); if (recent.length > Math.min(3, pool.length - 1)) recent.shift();
  return t;
}
const letterWeight = ch => ({ weak: 4, new: 2, seen: 2, learning: 2, known: 1 })[Store.letterState(ch)] || 1;
function distractors(target, n, universe, hard) {
  const conf = hard && CONFUSE[target] ? shuffle(CONFUSE[target].filter(c => universe.includes(c) && c !== target)) : [];
  const rest = shuffle(universe.filter(c => c !== target && !conf.includes(c)));
  return conf.slice(0, Math.max(0, n - 2)).concat(rest).slice(0, n - 1);
}
const letterView = ch => h('span', { class: 'opt-letter' }, ch);
const earButton = () => h('button', { class: 'prompt-ear', 'aria-label': 'Nghe lại', onclick: () => AudioEngine.replay() }, icon('ear'));
const wordUsable = w => w.sylls.every(s => { const it = syllItem(s); return typeof it === 'string' || AudioEngine.opts.tts || !AudioEngine.isMissing(it.file); });

/* ----- Các loại câu hỏi ----- */
const GEN = {
  listen(n, pool) {
    const t = pickTarget(pool, letterWeight);
    const opts = shuffle([t, ...distractors(t, n, LETTERS.map(l => l.ch), n >= 4)]);
    return { promptView: earButton(), prompt: [L[t].am], options: opts.map(c => ({ key: c, view: letterView(c) })), answer: t, stat: ['L', t] };
  },
  tonePick(n) {
    const bases = [{ c: 'm' }, ...VAN_CONS], b = pick(bases), ti = Math.floor(Math.random() * 6);
    const au = b.c === 'm' ? TONES[ti].sample : vanFile(b, ti);
    const txt = b.c === 'm' ? withTone('ma', TONES[ti]) : vanText(b, ti);
    const others = shuffle(TONES.map((_, i) => i).filter(i => i !== ti)).slice(0, Math.min(5, n - 1));
    const view = h('div', { class: 'prompt-col' }, earButton(), h('div', { class: 'prompt-syl hidden-tone' }, b.c + 'a'));
    return {
      promptView: view, prompt: [au], answer: TONES[ti].id, stat: ['T', TONES[ti].id], onCorrect: [TONES[ti].file, au],
      reveal: () => { const s = view.querySelector('.prompt-syl'); s.textContent = txt; s.classList.remove('hidden-tone'); },
      options: shuffle([ti, ...others]).map(i => ({ key: TONES[i].id, view: h('span', { class: 'opt-tone' }, toneSvg(TONES[i].id, 46)), label: TONES[i].name })),
    };
  },
  vanPick(n) {
    const v = pick(VANS);
    const sameCons = VANS.filter(x => x.cons === v.cons && x !== v), sameTone = VANS.filter(x => x.tone === v.tone && x !== v);
    const pool = n <= 3 ? sameTone : shuffle(sameCons).slice(0, 2).concat(sameTone);
    const opts = [v, ...shuffle(pool).filter((x, i, a) => a.indexOf(x) === i).slice(0, n - 1)];
    return { promptView: earButton(), prompt: [v.file], answer: v.text, stat: ['V', v.text], options: shuffle(opts).map(x => ({ key: x.text, view: h('span', { class: 'opt-word' }, x.text) })) };
  },
  read(n) {
    const usable = READ_WORDS.filter(wordUsable);
    const w = pick(usable.filter(x => !recent.includes(x.word)).length ? usable.filter(x => !recent.includes(x.word)) : usable);
    recent.push(w.word); if (recent.length > 4) recent.shift();
    const others = shuffle(usable.filter(x => x.emoji !== w.emoji)).slice(0, n - 1);
    const view = h('div', { class: 'read-word' }, w.sylls.map(s => h('button', { class: 'syl-btn', 'aria-label': 'Nghe ' + s, onclick: e => { pulse(e.currentTarget); AudioEngine.play(syllItem(s)); } }, s)));
    return {
      promptView: view, prompt: [], replay: [PROMPTS.doc_tu], answer: w.word, stat: ['W', w.word], onCorrect: w.sylls.map(syllItem),
      options: shuffle([w, ...others]).map(x => ({ key: x.word, view: h('span', { class: 'opt-emoji' }, x.emoji) })),
    };
  },
  first(n, pool) {
    const cand = FIRST_WORDS.filter(w => pool.includes(w.first));
    const w = pick(cand.length >= 2 ? cand : FIRST_WORDS);
    const opts = shuffle([w.first, ...distractors(w.first, n, LETTERS.map(l => l.ch), n >= 4)]);
    return {
      promptView: h('button', { class: 'prompt-pic', 'aria-label': 'Nghe từ', onclick: () => AudioEngine.play(w.audio) }, w.emoji),
      prompt: [w.audio], answer: w.first, stat: ['L', w.first], onCorrect: [L[w.first].am, w.audio],
      options: opts.map(c => ({ key: c, view: letterView(c) })),
    };
  },
  fill(n, pool) {
    const base = FIRST_WORDS.filter(w => w.word.length >= 2);
    const cand = base.filter(w => pool.includes(w.first));
    const w = pick(cand.length >= 2 ? cand : base);
    const opts = shuffle([w.first, ...distractors(w.first, n, LETTERS.map(l => l.ch), n >= 4)]);
    const wordEl = h('div', { class: 'fill-word' }, h('span', { class: 'blank' }, '?'), w.word.slice(1));
    return {
      promptView: h('div', { class: 'prompt-col' }, h('button', { class: 'prompt-pic', 'aria-label': 'Nghe từ', onclick: () => AudioEngine.play(w.audio) }, w.emoji), wordEl),
      prompt: [w.audio], answer: w.first, stat: ['L', w.first], onCorrect: [w.audio],
      reveal: () => { const b = wordEl.querySelector('.blank'); b.textContent = w.word[0]; b.classList.add('filled'); },
      options: opts.map(c => ({ key: c, view: letterView(c) })),
    };
  },
};

const QUIZ = {
  listen: { intro: NHAC.chon_chu, total: 6, gen: (n) => GEN.listen(n, letterPool()) },
  review: {
    intro: PROMPTS.on_tap, total: 8, gen: (n) => {
      let pool = Store.weakLetters();
      if (pool.length < 3) {
        const p = Store.profile();
        const scored = LETTERS.map(l => { const s = p.stats['L:' + l.ch] || { c: 0, w: 0 }; return [l.ch, s.c - 2 * s.w]; }).sort((a, b) => a[1] - b[1]);
        pool = [...new Set(pool.concat(scored.slice(0, 6).map(x => x[0])))];
      }
      return GEN.listen(n, pool);
    },
  },
  tonePick: { intro: PROMPTS.chon_dau, total: 6, gen: n => GEN.tonePick(n) },
  vanPick: { intro: PROMPTS.chon_van, total: 6, gen: n => GEN.vanPick(n) },
  read: { intro: PROMPTS.doc_tu, total: 6, gen: n => GEN.read(n) },
  first: { intro: PROMPTS.chu_dau, total: 6, gen: n => GEN.first(n, letterPool()) },
  fill: { intro: PROMPTS.dien_chu, total: 6, gen: n => GEN.fill(n, letterPool()) },
  test1: { intro: PROMPTS.kiem_tra, total: 10, gen: n => GEN.listen(n, LETTERS.map(l => l.ch)) },
  test3: { intro: PROMPTS.kiem_tra, total: 10, gen: n => GEN.tonePick(n) },
  test4: { intro: PROMPTS.kiem_tra, total: 10, gen: n => GEN.vanPick(n) },
  test5: { intro: PROMPTS.kiem_tra, total: 10, gen: (n, i) => i % 2 ? GEN.first(n, LETTERS.map(l => l.ch)) : GEN.read(n) },
  test6: {
    intro: PROMPTS.kiem_tra, total: 12, gen: (n, i) => {
      const all = LETTERS.map(l => l.ch);
      return [() => GEN.listen(n, all), () => GEN.tonePick(n), () => GEN.vanPick(n), () => GEN.read(n), () => GEN.first(n, all), () => GEN.fill(n, all)][i % 6]();
    },
  },
};

function startQuiz(id, { test = false, stage = null } = {}) { App.go('quiz', { id, test, stage }); }

Screens.quiz = ({ id, test, stage }) => {
  const def = QUIZ[id], p = Store.profile();
  let n = test ? 4 : (p.diff[id] || 3);
  let qi = 0, firstTry = 0, streak = 0, wrongRun = 0, q = null, triedWrong = false, busy = false;
  const dots = h('span', { class: 'dots' }, Array.from({ length: def.total }, () => h('i')));
  const promptBox = h('section', { class: 'prompt-box' });
  const optsBox = h('section', { class: 'opts' });
  const el = h('main', { class: 'screen quiz' }, topBar({ title: dots }), promptBox, optsBox);

  function next() {
    if (qi >= def.total) return finish();
    q = def.gen(n, qi); triedWrong = false; busy = false;
    [...dots.children].forEach((d, i) => d.className = i < qi ? 'past' : i === qi ? 'on' : '');
    promptBox.innerHTML = ''; promptBox.append(q.promptView);
    optsBox.innerHTML = '';
    optsBox.className = 'opts n' + q.options.length;
    q.options.forEach(o => {
      const b = h('button', { class: 'opt card-pop', 'aria-label': o.label || o.key, onclick: () => choose(o, b) }, o.view);
      optsBox.append(b);
    });
    AudioEngine.setReplay(q.replay || q.prompt);
    AudioEngine.play((qi === 0 && def.intro ? [def.intro] : []).concat(q.prompt));
  }
  async function choose(o, b) {
    if (busy || b.disabled) return;
    const ok = o.key === q.answer;
    if (ok) {
      busy = true;
      b.classList.add('good'); b.append(h('span', { class: 'mark' }, icon('check')));
      optsBox.querySelectorAll('.opt').forEach(x => { if (x !== b) x.classList.add('fade'); });
      if (q.stat && !triedWrong) Store.record(q.stat[0], q.stat[1], true);
      if (!triedWrong) { firstTry++; streak++; } else streak = 0;
      wrongRun = 0;
      if (!test && streak >= 3 && n < 6) { n++; streak = 0; p.diff[id] = n; Store.saveSoon(); }
      if (q.reveal) q.reveal();
      AudioEngine.sfx('good');
      const t0 = Date.now();
      await AudioEngine.play([...(q.onCorrect || []), praise()]);
      const left = 900 - (Date.now() - t0); if (left > 0) await wait(left);
      if (App.screen.name !== 'quiz' || !el.isConnected) return;
      qi++; next();
    } else {
      triedWrong = true; streak = 0; wrongRun++;
      b.disabled = true; b.classList.add('bad'); b.append(h('span', { class: 'mark' }, icon('cross')));
      if (q.stat) Store.record(q.stat[0], q.stat[1], false);
      AudioEngine.sfx('soft');
      if (!test && wrongRun >= 2) {
        wrongRun = 0;
        if (n > 2) { n--; p.diff[id] = n; Store.saveSoon(); }
        const right = [...optsBox.children].find((x, i) => q.options[i].key === q.answer);
        if (right) right.classList.add('hint');
        AudioEngine.play([NHAC.nghe_lai, ...(q.prompt.length ? q.prompt : q.replay || [])]);
      } else {
        AudioEngine.play([pick([NHAC.thu_lai, NHAC.co_len]), ...q.prompt]);
      }
    }
  }
  function finish() {
    const pct = firstTry / def.total;
    if (test && stage) {
      const unlocked = Store.setTest(stage, pct);
      return finishActivity({ stars: 3, passed: pct >= 0.8, unlocked, test: true });
    }
    finishActivity({ stars: firstTry >= def.total - 1 ? 3 : 2 });
  }
  setTimeout(next, 120);
  return el;
};

/* ----- Nối chữ với hình ----- */
Screens.match = ({ mode = 'pic' } = {}) => {
  const p = Store.profile();
  const isCase = mode === 'case', dkey = isCase ? 'case' : 'match';
  let n = Math.min(5, Math.max(2, p.diff[dkey] || 3)), round = 0, mistakes = 0, sel = null, done = 0;
  const ROUNDS = 3;
  const left = h('div', { class: 'match-col' }), right = h('div', { class: 'match-col' });
  const roundDots = h('span', { class: 'dots' }, Array.from({ length: ROUNDS }, () => h('i')));
  const shapes = ['●', '▲', '■', '◆', '★'];
  function build() {
    [...roundDots.children].forEach((d, i) => d.className = i < round ? 'past' : i === round ? 'on' : '');
    const pool = letterPool();
    let words;
    if (isCase) {
      let chs = shuffle(pool);
      if (chs.length < n) chs = chs.concat(shuffle(LETTERS.map(l => l.ch).filter(c => !chs.includes(c))));
      words = chs.slice(0, n).map(ch => ({ first: ch, left: L[ch].up, right: ch, audio: L[ch].am }));
    } else {
      const byFirst = {};
      shuffle(FIRST_WORDS).forEach(w => { if (!byFirst[w.first]) byFirst[w.first] = w; });
      let firsts = shuffle(Object.keys(byFirst).filter(f => pool.includes(f)));
      if (firsts.length < n) firsts = firsts.concat(shuffle(Object.keys(byFirst).filter(f => !firsts.includes(f))));
      words = firsts.slice(0, n).map(f => ({ ...byFirst[f], left: f, right: byFirst[f].emoji }));
    }
    left.innerHTML = ''; right.innerHTML = ''; sel = null; done = 0; mistakes = 0;
    shuffle(words).forEach(w => left.append(h('button', { class: 'match-item letter', 'aria-label': 'Chữ ' + w.left, onclick: e => tap(e.currentTarget, 'L', w) }, w.left)));
    shuffle(words).forEach(w => right.append(h('button', { class: 'match-item ' + (isCase ? 'letter' : 'pic'), 'aria-label': isCase ? 'Chữ ' + w.right : 'Hình', onclick: e => tap(e.currentTarget, 'P', w) }, w.right)));
  }
  function tap(btn, side, w) {
    if (btn.classList.contains('paired')) return;
    AudioEngine.play(side === 'L' || isCase ? L[w.first].am : w.audio);
    if (!sel || sel.side === side) {
      if (sel) sel.btn.classList.remove('sel');
      sel = { btn, side, w }; btn.classList.add('sel'); return;
    }
    const a = sel; sel = null; a.btn.classList.remove('sel');
    if (a.w.first === w.first) {
      const shape = shapes[done % shapes.length];
      [a.btn, btn].forEach(x => { x.classList.add('paired'); x.append(h('span', { class: 'pair-badge' }, shape)); });
      Store.record('L', w.first, true);
      AudioEngine.sfx('good');
      done++;
      if (done === n) {
        AudioEngine.play([praise()]).then(async () => {
          await wait(400);
          if (App.screen.name !== 'match') return;
          if (mistakes === 0 && n < 5) n++; else if (mistakes >= 2 && n > 2) n--;
          p.diff[dkey] = n; Store.saveSoon();
          round++;
          if (round >= ROUNDS) return finishActivity({ stars: 3 });
          build();
        });
      } else AudioEngine.play(side === 'L' || isCase ? L[w.first].am : w.audio);
    } else {
      mistakes++;
      Store.record('L', (a.side === 'L' ? a.w : w).first, false);
      [a.btn, btn].forEach(x => { x.classList.remove('shake'); void x.offsetWidth; x.classList.add('shake'); });
      AudioEngine.sfx('soft'); AudioEngine.play(NHAC.thu_lai);
    }
  }
  const intro = isCase ? 'hoa_thuong' : 'noi_hinh';
  AudioEngine.setReplay(PROMPTS[intro]);
  setTimeout(() => { build(); say(intro); }, 120);
  return h('main', { class: 'screen match' }, topBar({ title: roundDots }), h('div', { class: 'match-board' }, left, right));
};

/* ----- Bắt bóng chữ ----- */
Screens.bubble = () => {
  const p = Store.profile();
  let n = Math.min(8, Math.max(4, p.diff.bubble || 5)), round = 0, target = null, wrongs = 0, busy = false;
  const TOTAL = 6;
  const field = h('div', { class: 'bubble-field' + (REDUCED() ? ' still' : '') });
  const targetEl = h('button', { class: 'bubble-target', 'aria-label': 'Nghe lại chữ cần bắt', onclick: () => AudioEngine.replay() });
  const dots = h('span', { class: 'dots' }, Array.from({ length: TOTAL }, () => h('i')));
  const colors = ['#ff8a00', '#2a9d8f', '#e76f51', '#6a4c93', '#1982c4', '#d1495b', '#3a86ff', '#8ac926'];
  function build() {
    [...dots.children].forEach((d, i) => d.className = i < round ? 'past' : i === round ? 'on' : '');
    target = pickTarget(letterPool(), letterWeight); wrongs = 0; busy = false;
    targetEl.textContent = target;
    const others = distractors(target, n - 1, LETTERS.map(l => l.ch), n >= 6);
    const letters = shuffle([target, target, ...others]);
    field.innerHTML = '';
    const cols = Math.ceil(Math.sqrt(letters.length * 1.4));
    letters.forEach((ch, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const b = h('button', {
        class: 'bubble', 'aria-label': 'Bóng chữ ' + ch,
        style: `--x:${(col + .5) * 100 / cols}%;--row:${row};--d:${7 + Math.random() * 5}s;--delay:${-Math.random() * 6}s;--c:${pick(colors)}`,
        onclick: () => tap(b, ch),
      }, ch);
      field.append(b);
    });
    AudioEngine.setReplay([L[target].am]);
    AudioEngine.play((round === 0 ? [PROMPTS.bat_bong] : []).concat([L[target].am]));
  }
  async function tap(b, ch) {
    if (busy || b.classList.contains('popped')) return;
    if (ch === target) {
      busy = true; b.classList.add('popped'); AudioEngine.sfx('pop');
      Store.record('L', ch, wrongs === 0);
      if (wrongs === 0 && n < 8) n++;
      await AudioEngine.play([praise()]);
      await wait(300);
      if (App.screen.name !== 'bubble') return;
      round++;
      p.diff.bubble = n; Store.saveSoon();
      if (round >= TOTAL) return finishActivity({ stars: 3 });
      build();
    } else {
      wrongs++;
      Store.record('L', target, false);
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      AudioEngine.sfx('soft');
      if (wrongs >= 2 && n > 4) n--;
      AudioEngine.play([NHAC.thu_lai, L[target].am]);
    }
  }
  setTimeout(build, 120);
  return h('main', { class: 'screen bubble-game' }, topBar({ title: dots }), targetEl, field);
};
