'use strict';
/* ===== Âm thanh: nạp sẵn toàn bộ file vào bộ nhớ (Web Audio) để phát ngay, không chồng tiếng ===== */
const AudioEngine = (() => {
  let ctx = null, voiceGain = null, sfxGain = null, current = null, token = 0, replayItems = [];
  const buffers = new Map(), missing = new Set(), pending = new Map();
  const opts = { tts: true, sfx: true };
  let viVoice = null;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      voiceGain = ctx.createGain(); voiceGain.gain.value = 1; voiceGain.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.18; sfxGain.connect(ctx.destination);
    }
    return ctx;
  }
  function unlock() {
    const c = ensureCtx(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {}
  }
  function load(url) {
    if (buffers.has(url)) return Promise.resolve(buffers.get(url));
    if (missing.has(url)) return Promise.resolve(null);
    if (pending.has(url)) return pending.get(url);
    const c = ensureCtx();
    const p = fetch(url).then(r => { if (!r.ok) throw new Error('404'); return r.arrayBuffer(); })
      .then(ab => new Promise((res, rej) => c.decodeAudioData(ab, res, rej)))
      .then(buf => { buffers.set(url, buf); pending.delete(url); return buf; })
      .catch(() => { missing.add(url); pending.delete(url); return null; });
    pending.set(url, p);
    return p;
  }
  async function preload(urls, onProgress) {
    let done = 0; const q = urls.slice();
    const worker = async () => { while (q.length) { await load(q.shift()); done++; onProgress && onProgress(done, urls.length); } };
    await Promise.all(Array.from({ length: 6 }, worker));
  }
  function stop() {
    token++;
    if (current) { if (current._log && !current._log.e) current._log.e = Date.now(); try { current.onended = null; current.stop(); } catch (e) {} current = null; }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch (e) {} }
    if (stop._resolve) { stop._resolve(); stop._resolve = null; }
  }
  function pickVoice() {
    if (viVoice || !window.speechSynthesis) return viVoice;
    const vs = speechSynthesis.getVoices();
    viVoice = vs.find(v => /^vi/i.test(v.lang)) || null;
    return viVoice;
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { viVoice = null; pickVoice(); };

  function speak(text, t) {
    return new Promise(res => {
      if (!window.speechSynthesis || t !== token) return res();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'vi-VN'; u.rate = 0.9; u.pitch = 1.1;
      const v = pickVoice(); if (v) u.voice = v;
      const timer = setTimeout(res, 800 + text.length * 120);
      u.onend = u.onerror = () => { clearTimeout(timer); res(); };
      stop._resolve = res;
      speechSynthesis.speak(u);
    });
  }
  async function playOne(item, t) {
    if (t !== token || !item) return;
    const file = typeof item === 'string' ? item : item.file;
    const text = typeof item === 'string' ? null : item.text;
    const buf = file ? (buffers.get(file) || await load(file)) : null;
    if (t !== token) return;
    if (buf && ctx) {
      if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} }
      return new Promise(res => {
        const src = ctx.createBufferSource();
        src.buffer = buf; src.connect(voiceGain);
        // nhật ký phát âm (chỉ bật khi quay video giới thiệu: window.__audioLog = [])
        const log = window.__audioLog ? { f: file, t: Date.now() } : null;
        if (log) { window.__audioLog.push(log); src._log = log; }
        src.onended = () => { if (log && !log.e) log.e = Date.now(); if (current === src) current = null; res(); };
        stop._resolve = res;
        current = src; src.start();
      });
    }
    if (text && opts.tts) return speak(text, t);
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function play(items, gap = 180) {
    stop();
    const t = token;
    const list = (Array.isArray(items) ? items : [items]).filter(Boolean);
    for (let i = 0; i < list.length; i++) {
      await playOne(list[i], t);
      if (t !== token) return false;
      if (i < list.length - 1) await sleep(gap);
    }
    return t === token;
  }
  function setReplay(items) { replayItems = (Array.isArray(items) ? items : [items]).filter(Boolean); }
  function replay() { return play(replayItems); }

  function sfx(kind) {
    if (!opts.sfx) return;
    const c = ensureCtx(); if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const notes = { tap: [[660, 0, .05]], good: [[784, 0, .09], [1047, .09, .14]], soft: [[330, 0, .12]], pop: [[880, 0, .05], [1320, .04, .06]], star: [[988, 0, .08], [1319, .08, .08], [1568, .16, .14]] }[kind] || [[660, 0, .05]];
    notes.forEach(([f, s, d]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, now + s); g.gain.exponentialRampToValueAtTime(1, now + s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + s + d);
      o.connect(g); g.connect(sfxGain); o.start(now + s); o.stop(now + s + d + 0.02);
    });
  }
  function isMissing(url) { return missing.has(url); }
  function stats() { return { loaded: buffers.size, missing: [...missing] }; }
  return { unlock, preload, load, play, stop, setReplay, replay, sfx, opts, isMissing, stats, ensureCtx };
})();

const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];
const say = key => AudioEngine.play(PROMPTS[key]);
