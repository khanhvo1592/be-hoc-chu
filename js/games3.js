'use strict';
/* ===== Trò chơi bổ sung (đợt 2): Đoàn tàu chữ cái · Vỗ tay đếm tiếng · Giỏ dấu thanh · Chữ trốn trong từ ===== */

const wordAudio = w => w.sylls.map(syllItem);
function roundDots(total) { return h('span', { class: 'dots' }, Array.from({ length: total }, () => h('i'))); }
function diffOf(key, def, lo, hi) { const v = Store.profile().diff[key]; return Math.min(hi, Math.max(lo, v ?? def)); }
function setDiff(key, v) { Store.profile().diff[key] = v; Store.saveSoon(); }
function bump(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

/* ----- Đoàn tàu chữ cái: điền toa còn thiếu theo thứ tự bảng chữ cái ----- */
Screens.train = () => {
  const ORDER = LETTERS.map(l => l.ch), TOTAL = 6;
  let level = diffOf('train', 1, 1, 3), round = 0, wrongs = 0, busy = false, ans = null;
  const dots = roundDots(TOTAL);
  const track = h('div', { class: 'train' });
  const opts = h('div', { class: 'opts' });
  function build() {
    markRound(dots, round); wrongs = 0; busy = false;
    const len = 4, start = Math.floor(Math.random() * (ORDER.length - len + 1));
    const cars = ORDER.slice(start, start + len);
    const hole = level === 1 ? len - 1 : 1 + Math.floor(Math.random() * (len - 1));
    ans = cars[hole];
    track.innerHTML = '';
    track.append(h('span', { class: 'train-engine', 'aria-hidden': 'true' }, '🚂'));
    cars.forEach((c, i) => track.append(h('button', {
      class: 'train-car' + (i === hole ? ' hole' : ''), 'aria-label': i === hole ? 'Toa còn thiếu' : 'Chữ ' + c,
      onclick: () => { if (i !== hole) AudioEngine.play(L[c].ten); },
    }, i === hole ? '?' : c)));
    const n = level + 1;
    const near = ORDER.filter(c => c !== ans && Math.abs(ORDER.indexOf(c) - ORDER.indexOf(ans)) <= 3 && !cars.includes(c));
    const others = shuffle(near.length >= n - 1 ? near : ORDER.filter(c => c !== ans && !cars.includes(c))).slice(0, n - 1);
    opts.innerHTML = ''; opts.className = 'opts n' + n;
    shuffle([ans, ...others]).forEach(c => {
      const b = h('button', { class: 'opt card-pop', 'aria-label': 'Chữ ' + c, onclick: () => choose(b, c) }, h('span', { class: 'opt-letter' }, c));
      opts.append(b);
    });
    const seq = cars.filter((_, i) => i !== hole).map(c => L[c].ten);
    AudioEngine.setReplay([PROMPTS.tau_chu]);
    AudioEngine.play((round === 0 ? [PROMPTS.tau_chu] : []).concat(seq));
  }
  async function choose(b, c) {
    if (busy || b.disabled) return;
    if (c === ans) {
      busy = true;
      b.classList.add('good'); b.append(h('span', { class: 'mark' }, icon('check')));
      const hole = track.querySelector('.hole'); hole.textContent = ans; hole.classList.remove('hole'); hole.classList.add('filled');
      Store.record('L', ans, wrongs === 0);
      AudioEngine.sfx('good');
      if (wrongs === 0 && round % 2 === 1 && level < 3) level++; else if (wrongs >= 2 && level > 1) level--;
      setDiff('train', level);
      if (!REDUCED()) track.classList.add('go');
      await AudioEngine.play([L[ans].ten, praise()]);
      await wait(300);
      track.classList.remove('go');
      if (App.screen.name !== 'train') return;
      round++;
      if (round >= TOTAL) return finishActivity({ stars: 3 });
      build();
    } else {
      wrongs++; b.disabled = true; b.classList.add('bad'); b.append(h('span', { class: 'mark' }, icon('cross')));
      AudioEngine.sfx('soft');
      AudioEngine.play([NHAC.thu_lai]);
    }
  }
  setTimeout(build, 120);
  return h('main', { class: 'screen train-game' }, topBar({ title: dots }), track, opts);
};

/* ----- Vỗ tay đếm tiếng: nghe từ, chọn 1 hay 2 tiếng (nhận biết tiếng – nền của đánh vần) ----- */
Screens.count = () => {
  const TOTAL = 6;
  let round = 0, wrongs = 0, busy = false, w = null;
  const recentW = [];
  const dots = roundDots(TOTAL);
  const pic = h('button', { class: 'prompt-pic', 'aria-label': 'Nghe lại', onclick: () => AudioEngine.play(wordAudio(w), 60) });
  const sylls = h('div', { class: 'count-sylls', 'aria-live': 'polite' });
  const opts = h('div', { class: 'opts n2' });
  const clapBtn = k => h('button', { class: 'opt clap', 'aria-label': k + ' tiếng', onclick: e => choose(e.currentTarget, k) },
    h('span', { class: 'claps' }, Array.from({ length: k }, () => h('span', { class: 'emoji' }, '👏'))), h('span', { class: 'clap-num' }, k));
  function build() {
    markRound(dots, round); wrongs = 0; busy = false;
    // xen kẽ 1 và 2 tiếng cho bé không đoán theo thói quen
    const want = Math.random() < .5 ? 1 : 2;
    const cands = COUNT_WORDS.filter(x => x.sylls.length === want && !recentW.includes(x.emoji));
    w = pick(cands.length ? cands : COUNT_WORDS); recentW.push(w.emoji); if (recentW.length > 3) recentW.shift();
    pic.textContent = w.emoji;
    sylls.innerHTML = '';
    opts.innerHTML = ''; [1, 2].forEach(k => opts.append(clapBtn(k)));
    AudioEngine.setReplay(wordAudio(w));
    AudioEngine.play((round === 0 ? [PROMPTS.dem_tieng] : []).concat(wordAudio(w)), 60);
  }
  async function choose(b, k) {
    if (busy || b.disabled) return;
    if (k === w.sylls.length) {
      busy = true;
      b.classList.add('good'); b.append(h('span', { class: 'mark' }, icon('check')));
      AudioEngine.sfx('good');
      Store.record('S', w.word, wrongs === 0);
      // đọc chậm từng tiếng, mỗi tiếng sáng lên một ô
      sylls.innerHTML = '';
      const chips = w.sylls.map(s => h('span', { class: 'syl-chip' }, s));
      chips.forEach(c => sylls.append(c));
      for (let i = 0; i < chips.length; i++) {
        chips[i].classList.add('on');
        await AudioEngine.play(syllItem(w.sylls[i]));
        await wait(250);
      }
      await AudioEngine.play(praise());
      await wait(300);
      if (App.screen.name !== 'count') return;
      round++;
      if (round >= TOTAL) return finishActivity({ stars: 3 });
      build();
    } else {
      wrongs++; b.disabled = true; b.classList.add('bad');
      AudioEngine.sfx('soft');
      AudioEngine.play([NHAC.nghe_lai, ...wordAudio(w)], 400);
    }
  }
  setTimeout(build, 120);
  return h('main', { class: 'screen count-game' }, topBar({ title: dots }), pic, sylls, opts);
};

/* ----- Giỏ dấu thanh: đưa tiếng vào giỏ có dấu giống (phân loại, kéo thả hoặc chạm) ----- */
Screens.basket = () => {
  const TOTAL = 8;
  let m = diffOf('basket', 2, 2, 4), done = 0, wrongs = 0, busy = false, item = null, tonesIdx = [];
  const prog = roundDots(TOTAL);
  const cardBox = h('div', { class: 'basket-card-box' });
  const baskets = h('div', { class: 'baskets' });
  function setup() {
    tonesIdx = shuffle([1, 2, 3, 4, 5, 0]).slice(0, m);
    baskets.innerHTML = '';
    tonesIdx.forEach(ti => {
      const bk = h('button', { class: 'basket', 'data-drop': 'tone', 'data-ti': ti, 'aria-label': 'Giỏ ' + TONES[ti].name, onclick: () => drop(bk) },
        h('span', { class: 'basket-mark' }, toneSvg(TONES[ti].id, 44)), h('span', { class: 'emoji basket-ic' }, '🧺'), h('span', { class: 'basket-count' }, ''));
      bk._n = 0;
      baskets.append(bk);
    });
    next();
  }
  function next() {
    markRound(prog, done); wrongs = 0; busy = false;
    const ti = pick(tonesIdx);
    const bases = [{ c: 'm' }, ...VAN_CONS];
    const b = pick(bases);
    item = { ti, text: b.c === 'm' ? withTone('ma', TONES[ti]) : vanText(b, ti), audio: b.c === 'm' ? TONES[ti].sample : vanFile(b, ti) };
    cardBox.innerHTML = '';
    const card = h('div', { class: 'drag-tile basket-card card-pop', role: 'button', 'aria-label': 'Tiếng ' + item.text }, item.text);
    draggable(card, { onDrop: t => drop(t), onTap: () => AudioEngine.play(item.audio) });
    cardBox.append(card);
    AudioEngine.setReplay([item.audio]);
    AudioEngine.play((done === 0 ? [PROMPTS.gio_dau] : []).concat([item.audio]));
  }
  async function drop(bk) {
    if (busy || !item || !bk.dataset.ti) return;
    const ti = +bk.dataset.ti;
    if (ti === item.ti) {
      busy = true;
      bk._n++; bk.querySelector('.basket-count').textContent = bk._n;
      cardBox.innerHTML = '';
      pulse(bk);
      Store.record('T', TONES[ti].id, wrongs === 0);
      AudioEngine.sfx('good');
      await AudioEngine.play([item.audio, TONES[ti].file]);
      done++;
      if (App.screen.name !== 'basket') return;
      if (done >= TOTAL) {
        const perfect = !baskets.dataset.miss;
        if (perfect && m < 4) m++; else if (+baskets.dataset.miss >= 3 && m > 2) m--;
        setDiff('basket', m);
        await AudioEngine.play(praise());
        return finishActivity({ stars: 3 });
      }
      if (done % 3 === 0) await AudioEngine.play(praise());
      next();
    } else {
      wrongs++; baskets.dataset.miss = (+baskets.dataset.miss || 0) + 1;
      bump(bk); AudioEngine.sfx('soft');
      AudioEngine.play([NHAC.thu_lai, item.audio]);
      if (wrongs >= 2) [...baskets.children].forEach(x => { if (+x.dataset.ti === item.ti) x.classList.add('hint'); });
    }
  }
  setTimeout(setup, 120);
  return h('main', { class: 'screen basket-game' }, topBar({ title: prog }), cardBox, baskets);
};

/* ----- Chữ trốn trong từ: nghe âm, tìm chữ đó trong từ (nhận chữ trong ngữ cảnh đọc) ----- */
Screens.hide = () => {
  const TOTAL = 6;
  let level = diffOf('hide', 1, 1, 3), round = 0, wrongs = 0, busy = false, w = null, target = null;
  const recentW = [];
  const dots = roundDots(TOTAL);
  const pic = h('button', { class: 'prompt-pic small', 'aria-label': 'Nghe từ', onclick: () => AudioEngine.play(wordAudio(w), 60) });
  const ear = h('button', { class: 'prompt-ear small', 'aria-label': 'Nghe lại chữ cần tìm', onclick: () => AudioEngine.replay() }, icon('ear'));
  const wordEl = h('div', { class: 'hide-word' });
  function build() {
    markRound(dots, round); wrongs = 0; busy = false;
    const pool = letterPool();
    let cands = COUNT_WORDS.filter(x => !recentW.includes(x.word) && (level === 3 ? x.sylls.length === 2 : x.sylls.length === 1 && (level === 2 ? x.word.length >= 3 : x.word.length <= 3)));
    if (!cands.length) cands = COUNT_WORDS;
    const withPool = cands.filter(x => [...stripTone(x.word)].some(c => pool.includes(c)));
    w = pick(withPool.length ? withPool : cands); recentW.push(w.word); if (recentW.length > 4) recentW.shift();
    const letters = [...new Set([...stripTone(w.word)].filter(c => L[c]))];
    const inPool = letters.filter(c => pool.includes(c));
    target = pick(inPool.length ? inPool : letters);
    pic.textContent = w.emoji;
    wordEl.innerHTML = '';
    [...w.word].forEach((ch, i) => {
      if (ch === ' ') return wordEl.append(h('span', { class: 'hide-gap' }));
      const base = stripTone(ch);
      const b = h('button', { class: 'hide-ch', 'aria-label': 'Chữ ' + base, onclick: () => choose(b, base) }, ch);
      wordEl.append(b);
    });
    AudioEngine.setReplay([L[target].am]);
    AudioEngine.play((round === 0 ? [PROMPTS.chu_tron] : []).concat([L[target].am]));
  }
  async function choose(b, base) {
    if (busy || b.classList.contains('bad')) return;
    if (base === target) {
      busy = true;
      wordEl.querySelectorAll('.hide-ch').forEach(x => { if (stripTone(x.textContent) === target) x.classList.add('good'); });
      Store.record('L', target, wrongs === 0);
      AudioEngine.sfx('good');
      if (wrongs === 0 && round % 2 === 1 && level < 3) level++; else if (wrongs >= 2 && level > 1) level--;
      setDiff('hide', level);
      await AudioEngine.play([L[target].am, ...wordAudio(w), praise()], 200);
      await wait(300);
      if (App.screen.name !== 'hide') return;
      round++;
      if (round >= TOTAL) return finishActivity({ stars: 3 });
      build();
    } else {
      wrongs++; b.classList.add('bad'); bump(b);
      AudioEngine.sfx('soft');
      AudioEngine.play([L[base] ? L[base].am : null, NHAC.thu_lai, L[target].am].filter(Boolean));
      if (wrongs >= 2) wordEl.querySelectorAll('.hide-ch').forEach(x => { if (stripTone(x.textContent) === target) x.classList.add('hint'); });
    }
  }
  setTimeout(build, 120);
  return h('main', { class: 'screen hide-game' }, topBar({ title: dots }), h('div', { class: 'hide-top' }, ear, pic), wordEl);
};
