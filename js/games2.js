'use strict';
/* ===== Trò chơi bổ sung: Lật thẻ tìm đôi · Tìm chữ khác · Xếp chữ thành từ ===== */

function markRound(dots, i) { [...dots.children].forEach((d, k) => d.className = k < i ? 'past' : k === i ? 'on' : ''); }

/* ----- Lật thẻ tìm đôi (trí nhớ + nhận mặt chữ): thẻ chữ ↔ thẻ hình có chữ đó ở đầu ----- */
Screens.memory = () => {
  const p = Store.profile();
  let pairs = Math.min(6, Math.max(2, p.diff.memory || 3));
  let open = [], matched = 0, flips = 0, busy = false;
  const board = h('div', { class: 'mem-board' });
  function build() {
    const pool = letterPool();
    const byFirst = {};
    shuffle(FIRST_WORDS).forEach(w => { if (!byFirst[w.first]) byFirst[w.first] = w; });
    let firsts = shuffle(Object.keys(byFirst).filter(f => pool.includes(f)));
    if (firsts.length < pairs) firsts = firsts.concat(shuffle(Object.keys(byFirst).filter(f => !firsts.includes(f))));
    const words = firsts.slice(0, pairs).map(f => byFirst[f]);
    const cards = shuffle(words.flatMap(w => [{ k: w.first, face: w.first, kind: 'letter', audio: L[w.first].am }, { k: w.first, face: w.emoji, kind: 'pic', audio: w.audio }]));
    board.innerHTML = ''; open = []; matched = 0; flips = 0; busy = false;
    board.className = 'mem-board c' + (cards.length <= 6 ? 3 : cards.length <= 8 ? 4 : cards.length <= 9 ? 3 : 4);
    cards.forEach(c => {
      const el = h('button', { class: 'mem-card', 'aria-label': 'Thẻ úp', onclick: () => flip(el, c) },
        h('span', { class: 'mem-back', 'aria-hidden': 'true' }, '?'),
        h('span', { class: 'mem-face ' + c.kind }, c.face));
      board.append(el);
    });
  }
  async function flip(el, c) {
    if (busy || el.classList.contains('up')) return;
    el.classList.add('up'); el.setAttribute('aria-label', c.kind === 'letter' ? 'Chữ ' + c.face : 'Hình');
    AudioEngine.play(c.audio);
    open.push({ el, c });
    if (open.length < 2) return;
    flips++;
    const [a, b] = open; open = [];
    if (a.c.k === b.c.k) {
      [a.el, b.el].forEach(x => { x.classList.add('done'); x.append(h('span', { class: 'pair-badge' }, icon('check'))); });
      Store.record('L', a.c.k, true);
      AudioEngine.sfx('good');
      matched++;
      if (matched === pairs) {
        busy = true;
        await AudioEngine.play([L[a.c.k].am, praise()]);
        await wait(400);
        if (App.screen.name !== 'memory') return;
        if (flips <= pairs + 1 && pairs < 6) pairs++; else if (flips > pairs * 3 && pairs > 2) pairs--;
        p.diff.memory = pairs; Store.saveSoon();
        return finishActivity({ stars: 3 });
      }
      await wait(250);
      AudioEngine.play(L[a.c.k].am);
    } else {
      busy = true;
      await wait(1100);
      [a.el, b.el].forEach(x => { x.classList.remove('up'); x.setAttribute('aria-label', 'Thẻ úp'); });
      busy = false;
    }
  }
  AudioEngine.setReplay(PROMPTS.lat_the);
  setTimeout(() => { build(); say('lat_the'); }, 120);
  return h('main', { class: 'screen memory' }, topBar({}), board);
};

/* ----- Tìm chữ khác (phân biệt mặt chữ dễ nhầm: b/d, p/q, ă/â …) ----- */
Screens.odd = () => {
  const p = Store.profile();
  let k = Math.min(12, Math.max(4, p.diff.odd || 6)), round = 0, wrongs = 0, busy = false, odd = null;
  const TOTAL = 6;
  const dots = h('span', { class: 'dots' }, Array.from({ length: TOTAL }, () => h('i')));
  const grid = h('div', { class: 'odd-grid' });
  const lastPairs = [];
  function build() {
    markRound(dots, round);
    const pool = letterPool();
    let cands = VISUAL_PAIRS.filter(pr => (pool.includes(pr[0]) || pool.includes(pr[1])) && !lastPairs.includes(pr));
    if (!cands.length) cands = VISUAL_PAIRS.filter(pr => !lastPairs.includes(pr));
    const pr = pick(cands); lastPairs.push(pr); if (lastPairs.length > 3) lastPairs.shift();
    const [same, o] = Math.random() < .5 ? pr : [pr[1], pr[0]];
    odd = o; wrongs = 0; busy = false;
    const pos = Math.floor(Math.random() * k);
    grid.innerHTML = '';
    grid.className = 'odd-grid c' + (k <= 4 ? 2 : k <= 9 ? 3 : 4);
    for (let i = 0; i < k; i++) {
      const ch = i === pos ? odd : same;
      const b = h('button', { class: 'odd-cell card-pop', 'aria-label': 'Chữ ' + ch, onclick: () => tap(b, ch) }, ch);
      grid.append(b);
    }
    AudioEngine.setReplay(PROMPTS.chu_khac);
    if (round === 0) say('chu_khac');
  }
  async function tap(b, ch) {
    if (busy || b.disabled) return;
    if (ch === odd) {
      busy = true;
      b.classList.add('good'); b.append(h('span', { class: 'mark' }, icon('check')));
      Store.record('L', odd, wrongs === 0);
      AudioEngine.sfx('good');
      if (wrongs === 0 && k < 12) k += 2; else if (wrongs >= 2 && k > 4) k -= 2;
      p.diff.odd = k; Store.saveSoon();
      await AudioEngine.play([L[odd].am, praise()]);
      await wait(300);
      if (App.screen.name !== 'odd') return;
      round++;
      if (round >= TOTAL) return finishActivity({ stars: 3 });
      build();
    } else {
      wrongs++;
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      AudioEngine.sfx('soft');
      if (wrongs >= 2) [...grid.children].forEach(x => { if (x.textContent === odd) x.classList.add('hint'); });
      AudioEngine.play([NHAC.thu_lai]);
    }
  }
  setTimeout(build, 120);
  return h('main', { class: 'screen odd' }, topBar({ title: dots }), grid);
};

/* ----- Xếp chữ thành từ (ghép âm thành tiếng, chuẩn bị đánh vần) ----- */
Screens.spell = () => {
  const p = Store.profile();
  let extra = Math.min(3, Math.max(0, p.diff.spell ?? 1)), round = 0, w = null, tries = 0, busy = false;
  const TOTAL = 5;
  const recentW = [];
  const dots = h('span', { class: 'dots' }, Array.from({ length: TOTAL }, () => h('i')));
  const pic = h('button', { class: 'prompt-pic', 'aria-label': 'Nghe từ', onclick: () => AudioEngine.play(w.audio) });
  const slots = h('div', { class: 'spell-slots' });
  const bank = h('div', { class: 'tile-row spell-bank' });
  function build() {
    markRound(dots, round);
    const cands = SPELL_WORDS.filter(x => !recentW.includes(x.word));
    w = pick(cands.length ? cands : SPELL_WORDS); recentW.push(w.word); if (recentW.length > 4) recentW.shift();
    tries = 0; busy = false;
    pic.textContent = w.emoji;
    const letters = [...w.word];
    const others = shuffle(LETTERS.map(l => l.ch).filter(c => !letters.includes(c))).slice(0, extra);
    slots.innerHTML = ''; bank.innerHTML = '';
    letters.forEach(() => slots.append(h('button', { class: 'slot spell-slot', 'aria-label': 'Ô trống', onclick: e => unplace(e.currentTarget) })));
    shuffle(letters.concat(others)).forEach(ch => {
      const t = h('button', { class: 'drag-tile spell-tile', 'aria-label': 'Chữ ' + ch, onclick: () => place(t, ch) }, ch);
      bank.append(t);
    });
    AudioEngine.setReplay([w.audio]);
    AudioEngine.play((round === 0 ? [PROMPTS.xep_chu] : []).concat([w.audio]));
  }
  function place(t, ch) {
    if (busy || t.classList.contains('used')) return;
    const s = [...slots.children].find(x => !x.dataset.ch);
    if (!s) return;
    s.dataset.ch = ch; s.textContent = ch; s.classList.add('filled'); s._tile = t;
    t.classList.add('used');
    AudioEngine.play(L[ch].am);
    if ([...slots.children].every(x => x.dataset.ch)) check();
  }
  function unplace(s) {
    if (busy || !s.dataset.ch) return;
    s._tile.classList.remove('used');
    delete s.dataset.ch; s.textContent = ''; s.classList.remove('filled', 'bad'); s._tile = null;
  }
  async function check() {
    const letters = [...w.word];
    const wrong = [...slots.children].filter((s, i) => s.dataset.ch !== letters[i]);
    if (!wrong.length) {
      busy = true;
      slots.classList.add('good');
      Store.record('W', w.word, tries === 0);
      AudioEngine.sfx('good');
      if (tries === 0 && extra < 3) extra++; else if (tries >= 2 && extra > 0) extra--;
      p.diff.spell = extra; Store.saveSoon();
      await AudioEngine.play([w.audio, praise()]);
      await wait(400);
      if (App.screen.name !== 'spell') return;
      slots.classList.remove('good');
      round++;
      if (round >= TOTAL) return finishActivity({ stars: 3 });
      build();
    } else {
      tries++;
      busy = true;
      wrong.forEach(s => { s.classList.add('bad', 'shake'); });
      AudioEngine.sfx('soft');
      await AudioEngine.play([NHAC.thu_lai, w.audio]);
      busy = false;
      wrong.forEach(s => { s.classList.remove('shake'); unplace(s); });
      if (tries >= 2) { // gợi ý: điền sẵn chữ đầu còn trống
        const i = [...slots.children].findIndex(s => !s.dataset.ch);
        const t = [...bank.children].find(x => !x.classList.contains('used') && x.textContent === letters[i]);
        if (i >= 0 && t) place(t, letters[i]);
      }
    }
  }
  setTimeout(build, 120);
  return h('main', { class: 'screen spell' }, topBar({ title: dots }), pic, slots, bank);
};
