'use strict';
/* ===== Tiện ích giao diện ===== */
const $ = (s, r = document) => r.querySelector(s);
const REDUCED = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
const svgEl = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

const ICON = {
  home: '<svg viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M14.5 5 7.5 12l7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M9.5 5l7 7-7 7"/></svg>',
  speaker: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M4.5 3.5v4.5H9"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  cross: '<svg viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" stroke="none"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.4l6-.7z" fill="currentColor" stroke-linejoin="round"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5.5c3-1.5 5.5-1.5 8 .5 2.5-2 5-2 8-.5v13c-3-1.5-5.5-1.5-8 .5-2.5-2-5-2-8-.5z"/><path d="M12 6v13"/></svg>',
  game: '<svg viewBox="0 0 24 24"><rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="16" cy="11.2" r="1.1" fill="currentColor"/><circle cx="18" cy="13.8" r="1.1" fill="currentColor"/></svg>',
  ear: '<svg viewBox="0 0 24 24"><path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a2.5 2.5 0 0 1-5 0"/><path d="M10 9.5a2 2 0 0 1 4 0"/></svg>',
  pic: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M7.5 4.5h9v5a4.5 4.5 0 0 1-9 0z" fill="currentColor"/><path d="M7.5 6.5H4.5a3 3 0 0 0 3 4M16.5 6.5h3a3 3 0 0 1-3 4M12 14v3.5M8.5 20h7"/></svg>',
  eraser: '<svg viewBox="0 0 24 24"><path d="M5 12.5l7-7 6.5 6.5-7 7H8z"/><path d="M9 20h10"/></svg>',
};
const icon = (name, cls = '') => svgEl(`<span class="ic ${cls}" aria-hidden="true">${ICON[name]}</span>`);

// Nhân vật đồng hành: gà Bông (tự vẽ)
function chick(size = 120, mood = 'happy') {
  const eyes = mood === 'sleep'
    ? '<path d="M39 55q6 5 12 0M69 55q6 5 12 0" stroke="#2b2140" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    : '<circle cx="45" cy="54" r="7" fill="#2b2140"/><circle cx="75" cy="54" r="7" fill="#2b2140"/><circle cx="47.5" cy="51.5" r="2.4" fill="#fff"/><circle cx="77.5" cy="51.5" r="2.4" fill="#fff"/>';
  return svgEl(`<svg class="chick ${mood}" viewBox="0 0 120 124" width="${size}" height="${size}" aria-hidden="true">
  <ellipse cx="60" cy="118" rx="32" ry="5" fill="rgba(0,0,0,.13)"/>
  <path d="M58 22c-3-9 5-14 9-7M58 22c-1-10-9-12-11-5" stroke="#f4a300" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M50 108v8M70 108v8M45 116h10M65 116h10" stroke="#ff8a00" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="17" cy="72" rx="10" ry="17" fill="#f7c21b" transform="rotate(22 17 72)"/>
  <ellipse cx="103" cy="72" rx="10" ry="17" fill="#f7c21b" transform="rotate(-22 103 72)"/>
  <circle cx="60" cy="66" r="44" fill="#ffd23f"/>
  <ellipse cx="60" cy="84" rx="27" ry="20" fill="#ffe680"/>
  ${eyes}
  <circle cx="35" cy="69" r="6.5" fill="#ff9aa2" opacity=".75"/><circle cx="85" cy="69" r="6.5" fill="#ff9aa2" opacity=".75"/>
  <path d="M52 64h16l-8 9z" fill="#ff8a00" stroke="#e57200" stroke-width="1.5" stroke-linejoin="round"/>
</svg>`);
}

// Ký hiệu dấu thanh vẽ bằng SVG cho rõ trên mọi máy
function toneSvg(id, size = 44) {
  const p = {
    ngang: '<rect x="9" y="9" width="22" height="22" rx="6" stroke-dasharray="4 4" stroke-width="3"/>',
    huyen: '<path d="M14 8l12 24" stroke-width="5"/>',
    sac: '<path d="M26 8L14 32" stroke-width="5"/>',
    hoi: '<path d="M12 13q2-7 9-6t6 7q-1 5-7 6v6" stroke-width="4.5"/>',
    nga: '<path d="M6 25q4-10 10-5t8 2 10-8" stroke-width="4.5"/>',
    nang: '<circle cx="20" cy="20" r="6" fill="currentColor" stroke="none"/>',
  }[id];
  return svgEl(`<svg class="tone-svg" viewBox="0 0 40 40" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`);
}

/* ----- Thanh trên cùng: về / nghe lại / sao ----- */
function topBar({ back = true, title = '', replay = true, right = [] } = {}) {
  return h('header', { class: 'topbar' },
    back ? h('button', { class: 'btn icon-btn', 'aria-label': App.stack.length ? 'Quay lại' : 'Về bản đồ', onclick: () => App.back() }, icon(App.stack.length ? 'back' : 'home')) : h('span', { class: 'spacer-64' }),
    h('div', { class: 'topbar-title' }, title),
    h('div', { class: 'topbar-right' },
      right,
      replay ? h('button', { class: 'btn icon-btn replay', 'aria-label': 'Nghe lại', onclick: () => AudioEngine.replay() }, icon('speaker')) : null,
    ),
  );
}
function starBadge() { return h('div', { class: 'star-badge', 'aria-label': 'Số sao' }, icon('star', 'gold'), h('span', null, Store.profile().stars)); }

/* ----- Kéo thả (kéo bằng ngón tay, chạm cũng được) ----- */
function draggable(el, { onDrop, onTap, dropSelector = '[data-drop]' }) {
  el.classList.add('draggable');
  let ghost = null, sx = 0, sy = 0, moved = false, pid = null;
  el.addEventListener('pointerdown', e => {
    if (pid !== null) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    try { el.setPointerCapture(pid); } catch (er) {}
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > 10) {
      moved = true;
      const r = el.getBoundingClientRect();
      ghost = el.cloneNode(true); ghost.classList.add('drag-ghost');
      ghost.style.cssText = `width:${r.width}px;height:${r.height}px;left:${r.left}px;top:${r.top}px`;
      ghost._ox = sx - r.left; ghost._oy = sy - r.top;
      document.body.append(ghost); el.classList.add('dragging');
    }
    if (ghost) {
      ghost.style.left = (e.clientX - ghost._ox) + 'px'; ghost.style.top = (e.clientY - ghost._oy) + 'px';
      document.querySelectorAll(dropSelector).forEach(d => d.classList.remove('drop-hover'));
      const t = dropTarget(e.clientX, e.clientY); if (t) t.classList.add('drop-hover');
    }
  });
  const dropTarget = (x, y) => {
    if (ghost) ghost.style.visibility = 'hidden';
    const u = document.elementFromPoint(x, y);
    if (ghost) ghost.style.visibility = '';
    return u && u.closest(dropSelector);
  };
  const end = e => {
    if (e.pointerId !== pid) return;
    pid = null;
    document.querySelectorAll(dropSelector).forEach(d => d.classList.remove('drop-hover'));
    el.classList.remove('dragging');
    if (ghost) { const t = dropTarget(e.clientX, e.clientY); ghost.remove(); ghost = null; if (t) onDrop && onDrop(t); else AudioEngine.sfx('soft'); }
    else if (!moved && e.type === 'pointerup') onTap && onTap();
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/* ----- Lớp phủ (cổng ba mẹ, nghỉ mắt, ...) ----- */
function showOverlay(content, { cls = '' } = {}) {
  const ov = $('#overlay');
  ov.innerHTML = ''; ov.className = 'show ' + cls;
  ov.append(content);
  return () => { ov.className = ''; ov.innerHTML = ''; };
}
function hideOverlay() { const ov = $('#overlay'); ov.className = ''; ov.innerHTML = ''; }

/* Cổng vào khu ba mẹ: một phép tính đơn giản */
function parentGate(onPass) {
  const a = 3 + Math.floor(Math.random() * 7), b = 2 + Math.floor(Math.random() * 8);
  let val = '';
  const out = h('div', { class: 'gate-input', 'aria-live': 'polite' }, '?');
  const msg = h('p', { class: 'gate-msg' }, '');
  const press = k => {
    if (k === 'del') val = val.slice(0, -1);
    else if (val.length < 3) val += k;
    out.textContent = val || '?';
    if (val.length >= String(a + b).length) {
      if (+val === a + b) { close(); onPass(); }
      else { msg.textContent = 'Chưa đúng, thử lại.'; val = ''; setTimeout(() => { out.textContent = '?'; }, 400); }
    }
  };
  const pad = h('div', { class: 'gate-pad' },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map(k => h('button', { class: 'gate-key', onclick: () => press(k) }, k === 'del' ? '⌫' : k)));
  const close = showOverlay(h('div', { class: 'gate card-pop', role: 'dialog', 'aria-label': 'Dành cho ba mẹ' },
    h('h2', null, 'Dành cho ba mẹ'),
    h('p', null, `Ba mẹ trả lời: ${a} + ${b} = ?`),
    out, msg, pad,
    h('button', { class: 'link-btn', onclick: () => close() }, 'Đóng'),
  ), { cls: 'dim' });
}

function confetti(root) {
  if (REDUCED()) return;
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  const colors = ['#ff8a00', '#ffd23f', '#2a9d8f', '#e76f51', '#6a4c93', '#1982c4'];
  for (let i = 0; i < 28; i++) {
    box.append(h('i', { style: `left:${Math.random() * 100}%;background:${pick(colors)};animation-delay:${Math.random() * .4}s;transform:rotate(${Math.random() * 360}deg)` }));
  }
  root.append(box);
  setTimeout(() => box.remove(), 2200);
}
