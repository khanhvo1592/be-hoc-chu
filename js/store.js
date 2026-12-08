'use strict';
/* ===== Lưu tiến độ trên máy (không gửi đi đâu). Chỉ có biệt danh + hình con vật, không có dữ liệu định danh. ===== */
const Store = (() => {
  const KEY = 'behocchu-data';
  const SCHEMA = 1;
  let data = null;

  const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function newProfile(name, animal) {
    return {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name, animal, created: Date.now(),
      unlocked: 1, stars: 0, stickers: [], seen: {}, stats: {}, writing: {}, tests: {}, days: {}, bonus: {}, diff: {},
      cfg: { dailyMin: 20, eyeMin: 15, focus: '', games: { listen: true, match: true, first: true, fill: true, bubble: true, memory: true, case: true, odd: true, spell: true, train: true, count: true, basket: true, hide: true, shoot: true } },
    };
  }
  function defaults() {
    const p = newProfile('Bé', '🐰');
    return { schema: SCHEMA, appVersion: self.APP_VERSION, active: p.id, profiles: { [p.id]: p }, settings: { theme: 'auto', tts: true, sfx: true }, feedback: [] };
  }
  function migrate(d) {
    if (!d || typeof d !== 'object' || !d.profiles || typeof d.profiles !== 'object') return null;
    const base = defaults();
    d.settings = Object.assign(base.settings, d.settings || {});
    d.feedback = Array.isArray(d.feedback) ? d.feedback : [];
    for (const id of Object.keys(d.profiles)) {
      const p = d.profiles[id];
      if (!p || typeof p !== 'object') { delete d.profiles[id]; continue; }
      const np = newProfile('', '');
      for (const k in np) if (p[k] === undefined || p[k] === null) p[k] = np[k];
      p.id = id;
      p.cfg = Object.assign(np.cfg, p.cfg || {});
      p.cfg.games = Object.assign(np.cfg.games, (p.cfg && p.cfg.games) || {});
      p.name = String(p.name || 'Bé').slice(0, 20);
      p.unlocked = Math.min(6, Math.max(1, +p.unlocked || 1));
    }
    if (!Object.keys(d.profiles).length) return null;
    if (!d.profiles[d.active]) d.active = Object.keys(d.profiles)[0];
    d.schema = SCHEMA; d.appVersion = self.APP_VERSION;
    return d;
  }
  function load() {
    try { const raw = localStorage.getItem(KEY); data = raw ? (migrate(JSON.parse(raw)) || defaults()) : defaults(); }
    catch (e) { data = defaults(); }
    save();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  let saveTimer = null;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

  const profile = () => data.profiles[data.active];

  function record(type, key, ok) {
    const p = profile(), k = type + ':' + key;
    const s = p.stats[k] || (p.stats[k] = { c: 0, w: 0 });
    if (ok) s.c++; else s.w++;
    s.t = Date.now();
    saveSoon();
  }
  function letterState(ch, p = profile()) {
    const s = p.stats['L:' + ch];
    if (!s) return p.seen[ch] ? 'seen' : 'new';
    const tot = s.c + s.w, acc = tot ? s.c / tot : 0;
    if (s.c >= 3 && acc >= 0.8) return 'known';
    if (s.w >= 1 && acc < 0.7) return 'weak';
    return 'learning';
  }
  function weakLetters(p = profile()) {
    return LETTERS.map(l => l.ch).filter(ch => letterState(ch, p) === 'weak');
  }
  function addStars(n) {
    const p = profile(); const before = Math.floor(p.stars / STARS_PER_STICKER);
    p.stars += n;
    const after = Math.floor(p.stars / STARS_PER_STICKER);
    const got = [];
    for (let i = before; i < after; i++) {
      const next = STICKERS.find(s => !p.stickers.includes(s));
      if (next) { p.stickers.push(next); got.push(next); }
    }
    save();
    return got;
  }
  function markSeen(ch) { const p = profile(); const isNew = !p.seen[ch]; p.seen[ch] = (p.seen[ch] || 0) + 1; saveSoon(); return isNew; }
  function setWriting(ch, stars) { const p = profile(); p.writing[ch] = Math.max(p.writing[ch] || 0, stars); saveSoon(); }
  function setTest(stage, pct) {
    const p = profile(); const t = p.tests[stage] || (p.tests[stage] = { best: 0, tries: 0, passed: false });
    t.tries++; t.best = Math.max(t.best, pct); t.last = pct;
    let unlockedNew = false;
    if (pct >= 0.8) { t.passed = true; if (p.unlocked === stage && stage < 6) { p.unlocked = stage + 1; unlockedNew = true; } }
    save();
    return unlockedNew;
  }
  function addTime(sec) { const p = profile(), d = today(); p.days[d] = (p.days[d] || 0) + sec; saveSoon(); }
  function usedToday(p = profile()) { return p.days[today()] || 0; }
  function limitToday(p = profile()) { return (p.cfg.dailyMin + (p.bonus[today()] || 0)) * 60; }
  function addBonus(min) { const p = profile(), d = today(); p.bonus[d] = (p.bonus[d] || 0) + min; save(); }

  function addProfile(name, animal) { const p = newProfile(name, animal); data.profiles[p.id] = p; data.active = p.id; save(); return p; }
  function removeProfile(id) { if (Object.keys(data.profiles).length <= 1) return false; delete data.profiles[id]; if (data.active === id) data.active = Object.keys(data.profiles)[0]; save(); return true; }
  function setActive(id) { if (data.profiles[id]) { data.active = id; save(); } }

  function exportJSON() { return JSON.stringify({ app: 'be-hoc-chu-cai', exported: new Date().toISOString(), data }, null, 1); }
  function importJSON(text) {
    const obj = JSON.parse(text);
    const d = migrate(obj && obj.data ? obj.data : obj);
    if (!d) throw new Error('Tệp không đúng định dạng sao lưu của app.');
    data = d; save(); return true;
  }
  return {
    load, save, saveSoon, profile, record, letterState, weakLetters, addStars, markSeen, setWriting, setTest,
    addTime, usedToday, limitToday, addBonus, addProfile, removeProfile, setActive, exportJSON, importJSON, today,
    get data() { return data; },
  };
})();
