'use strict';
/* ===== Bắn bóng chữ =====
   Bông có một viên đạn mang chữ. Bé CHẠM vào quả bóng cùng chữ trên trần (không cần ngắm, không vuốt).
   Trúng: quả bóng vỡ cùng các quả dính liền có cùng chữ. Trượt: đạn nảy về, gợi ý, bắn lại.
   Không đồng hồ, bóng không tụt xuống, không thua. Hết bóng là thắng.
   Cấp 1: đạn ghi chữ giống hệt · Cấp 2: chỉ nghe âm (đạn có hình cái tai) · Cấp 3: đạn ghi chữ HOA, bắn chữ thường. */
Screens.shoot = () => {
  let level = diffOf('shoot', 1, 1, 3), wrongs = 0, missTotal = 0, busy = false, ball = null, bubbles = [], unit = 64, first = true;
  const field = h('div', { class: 'shoot-field' });
  const barrel = h('div', { class: 'shoot-barrel' });
  const ballEl = h('button', { class: 'shoot-ball', 'aria-label': 'Viên đạn, chạm để nghe lại', onclick: () => ball && AudioEngine.play(L[ball].am) });
  const left = h('span', { class: 'shoot-left', 'aria-live': 'polite' });
  const base = h('div', { class: 'shoot-base' }, barrel, ballEl, h('div', { class: 'shoot-chick' }, chick(70)), left);

  function build() {
    const W = field.clientWidth || 340;
    unit = Math.min(80, Math.floor(W / 5.2));
    const rows = level + 1, types = level + 2;
    const pool = letterPool();
    let letters = shuffle(pool).slice(0, types);
    if (letters.length < types) letters = letters.concat(shuffle(LETTERS.map(l => l.ch).filter(c => !letters.includes(c))).slice(0, types - letters.length));
    field.innerHTML = ''; bubbles = []; missTotal = 0;
    field.style.height = (rows * unit * 0.9 + unit * 0.3) + 'px';
    const offX = (W - 5 * unit) / 2;
    for (let r = 0; r < rows; r++) {
      const cols = r % 2 ? 4 : 5;
      for (let c = 0; c < cols; c++) {
        // ưu tiên dính cụm: 50% lấy lại chữ của quả bên trái
        const prev = bubbles[bubbles.length - 1];
        const ch = c > 0 && prev && Math.random() < .5 ? prev.ch : pick(letters);
        const x = c + (r % 2 ? 1 : .5), y = r * .9 + .5;
        const b = { ch, x, y, alive: true };
        b.el = h('button', {
          class: 'shoot-bubble card-pop', 'aria-label': 'Bóng chữ ' + ch,
          style: `width:${unit - 6}px;height:${unit - 6}px;left:${offX + x * unit - (unit - 6) / 2}px;top:${y * unit - (unit - 6) / 2}px;--c:${['#ff8a00', '#2a9d8f', '#e76f51', '#6a4c93', '#1982c4'][letters.indexOf(ch) % 5]};font-size:${Math.round(unit * .5)}px`,
          onclick: () => shoot(b),
        }, ch);
        bubbles.push(b); field.append(b.el);
      }
    }
    // đảm bảo mỗi loại chữ có mặt (để đạn luôn có đích)
    nextBall();
  }
  const alive = () => bubbles.filter(b => b.alive);
  function nextBall() {
    wrongs = 0; busy = false;
    const rest = alive();
    left.textContent = rest.length;
    if (!rest.length) return;
    const chars = [...new Set(rest.map(b => b.ch))];
    ball = pick(chars);
    ballEl.innerHTML = '';
    ballEl.classList.remove('fly');
    if (level === 2) ballEl.append(icon('ear')); else ballEl.append(level === 3 ? L[ball].up : ball);
    ballEl.classList.remove('card-pop'); void ballEl.offsetWidth; ballEl.classList.add('card-pop');
    AudioEngine.setReplay([L[ball].am]);
    AudioEngine.play((first ? [PROMPTS.ban_bong] : []).concat([L[ball].am]));
    first = false;
  }
  function cluster(b) {
    const out = [b], seen = new Set([b]);
    for (let i = 0; i < out.length; i++) {
      for (const n of alive()) {
        if (!seen.has(n) && n.ch === b.ch && Math.hypot(n.x - out[i].x, n.y - out[i].y) < 1.2) { seen.add(n); out.push(n); }
      }
    }
    return out;
  }
  function fly(target, back) {
    const a = ballEl.getBoundingClientRect(), t = target.getBoundingClientRect();
    const dx = (t.left + t.width / 2) - (a.left + a.width / 2), dy = (t.top + t.height / 2) - (a.top + a.height / 2);
    barrel.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`;
    if (REDUCED() || !ballEl.animate) return Promise.resolve();
    const frames = back
      ? [{ transform: 'translate(0,0)' }, { transform: `translate(${dx * .85}px,${dy * .85}px)`, offset: .5 }, { transform: 'translate(0,0)' }]
      : [{ transform: 'translate(0,0)' }, { transform: `translate(${dx}px,${dy}px)` }];
    return ballEl.animate(frames, { duration: back ? 600 : 320, easing: 'ease-in' }).finished.catch(() => {});
  }
  async function shoot(b) {
    if (busy || !b.alive) return;
    busy = true;
    if (b.ch === ball) {
      AudioEngine.sfx('tap');
      await fly(b.el, false);
      ballEl.innerHTML = '';
      const group = cluster(b);
      group.forEach((g, i) => { g.alive = false; setTimeout(() => { g.el.classList.add('popped'); AudioEngine.sfx('pop'); }, i * 90); });
      Store.record('L', ball, wrongs === 0);
      const done = !alive().length;
      left.textContent = alive().length;
      await AudioEngine.play(group.length >= 3 || done ? [L[ball].am, praise()] : [L[ball].am]);
      await wait(200);
      if (App.screen.name !== 'shoot') return;
      if (done) {
        if (missTotal <= 1 && level < 3) level++; else if (missTotal >= 4 && level > 1) level--;
        setDiff('shoot', level);
        return finishActivity({ stars: 3 });
      }
      nextBall();
    } else {
      wrongs++; missTotal++;
      AudioEngine.sfx('soft');
      bump(b.el);
      await fly(b.el, true);
      if (wrongs >= 2) alive().filter(x => x.ch === ball).forEach(x => { x.el.classList.remove('hint'); void x.el.offsetWidth; x.el.classList.add('hint'); });
      busy = false;
      AudioEngine.play([NHAC.thu_lai, L[ball].am]);
    }
  }
  setTimeout(build, 150);
  return h('main', { class: 'screen shoot-game' }, topBar({}), field, base);
};
