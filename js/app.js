'use strict';
/* ===== Khởi động, điều hướng, giới hạn thời gian, cập nhật offline ===== */
const App = {
  stack: [], screen: null, cleanups: [], started: false, parentMode: false, loadPct: 0, updateReady: false,
  onLoadProgress: null,
  onCleanup(fn) { this.cleanups.push(fn); },
  go(name, params = {}, { replace = false, reset = false } = {}) {
    AudioEngine.stop();
    if (reset) this.stack = [];
    else if (!replace && this.screen) this.stack.push(this.screen);
    this.screen = { name, params };
    render();
  },
  back() {
    AudioEngine.stop();
    this.screen = this.stack.pop() || { name: 'map', params: {} };
    render();
  },
};

function render() {
  App.cleanups.forEach(f => { try { f(); } catch (e) {} });
  App.cleanups = [];
  const root = $('#app');
  const s = App.screen;
  if (s.name !== 'parent') App.parentMode = false;
  if (App.updateReady && (s.name === 'map' || s.name === 'splash')) { location.reload(); return; }
  root.innerHTML = '';
  root.append(Screens[s.name](s.params || {}));
  window.scrollTo(0, 0);
}

function applyTheme() {
  const t = Store.data.settings.theme;
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? '#1b1726' : '#ffb703';
}

/* ----- Thời gian học ----- */
let eyeShownAt = -1, lastTick = Date.now();
function kidActive() { return App.started && !App.parentMode && App.screen && App.screen.name !== 'splash' && document.visibilityState === 'visible' && !$('#overlay').classList.contains('show'); }
function tick() {
  const now = Date.now(), dt = Math.min(15, (now - lastTick) / 1000); lastTick = now;
  if (!kidActive()) return;
  Store.addTime(dt);
  const p = Store.profile(), used = Store.usedToday();
  const eyeAt = p.cfg.eyeMin * 60;
  // mở lại app giữa chừng thì không nhắc ngay, đợi đủ thêm một quãng
  if (eyeShownAt < 0) eyeShownAt = Math.floor(used / eyeAt);
  if (used >= eyeAt && Math.floor(used / eyeAt) !== eyeShownAt) { eyeShownAt = Math.floor(used / eyeAt); eyeRest(); }
}
function eyeRest() {
  AudioEngine.stop();
  const cont = h('button', { class: 'btn play-big hidden', 'aria-label': 'Học tiếp', onclick: () => { close(); } }, icon('play'));
  const bar = h('div', { class: 'rest-bar' }, h('i'));
  const close = showOverlay(h('div', { class: 'rest card-pop' }, chick(150, 'sleep'), h('div', { class: 'rest-eyes', 'aria-hidden': 'true' }, '👀 ➜ 🌳'), bar, cont), { cls: 'rest-ov' });
  setTimeout(() => say('nghi_mat'), 200);
  setTimeout(() => { cont.classList.remove('hidden'); bar.classList.add('done'); }, 20000);
}
/* ----- Phản hồi chạm tức thì ----- */
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('button, .drag-tile');
  if (!b || b.disabled) return;
  AudioEngine.unlock();
  b.classList.add('pressed');
  const up = () => { b.classList.remove('pressed'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  if (!App.parentMode) AudioEngine.sfx('tap');
}, { passive: true });
document.addEventListener('contextmenu', e => { if (!App.parentMode) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { lastTick = Date.now(); if (document.visibilityState !== 'visible') AudioEngine.stop(); });

/* ----- Offline (service worker) ----- */
function registerSW() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) App.updateReady = true; });
  navigator.serviceWorker.register('sw.js').then(reg => {
    setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
  }).catch(() => {});
}

/* ----- Khởi động ----- */
function boot() {
  Store.load();
  AudioEngine.opts.tts = Store.data.settings.tts;
  AudioEngine.opts.sfx = Store.data.settings.sfx;
  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  App.go('splash', {}, { reset: true });
  const req = allVoiceFiles();
  AudioEngine.preload(req, (d, t) => { App.loadPct = Math.round(d / t * 100); App.onLoadProgress && App.onLoadProgress(App.loadPct); })
    .then(() => AudioEngine.preload(optionalVoiceFiles()));
  setInterval(tick, 5000);
  registerSW();
}
boot();
