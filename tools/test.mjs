// Bộ test tự động: node tools/test.mjs  (cần server chạy ở http://localhost:8765)
import { launch, sleep } from './cdp.mjs';

const URL = process.argv[2] || 'http://localhost:8765/';
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log((ok ? '  ✓ ' : '  ✗ ') + name + (info ? '  — ' + info : '')); };

const b = await launch({ port: 9334 });
try {
  await b.goto(URL);
  await b.eval(`for (let i=0;i<60 && App.loadPct<100;i++) await wait(100); await AudioEngine.preload(optionalVoiceFiles()); return 1`);

  console.log('1. Khởi động và âm thanh');
  const st = await b.eval(`return { loaded: AudioEngine.stats().loaded, missing: AudioEngine.stats().missing, req: allVoiceFiles().length, opt: optionalVoiceFiles().length, ver: self.APP_VERSION }`);
  check('Nạp đủ bộ giọng chính', st.loaded >= st.req, `${st.loaded} file đã nạp, cần ${st.req}+${st.opt}`);
  check('Không thiếu file giọng nào', st.missing.length === 0, st.missing.join(', '));

  // dùng chung cho các bước sau
  await b.eval(`
    window.__errs = []; window.addEventListener('error', e => __errs.push(e.message));
    AudioEngine.opts.tts = false; App.started = true; App.go('map', {}, { reset: true });
    window.until = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(100); } return false; };
    window.clickGood = async (sel) => { for (const x of document.querySelectorAll(sel)) { if (x.disabled || x.classList.contains('bad')) continue; x.click(); await wait(40); if (document.querySelector('.good')) return true; } return false; };
    window.playToReward = async (name, stepFn) => { const t0 = Date.now(); while (Date.now() - t0 < 120000 && App.screen.name === name) { await stepFn(); await wait(150); } return App.screen.name === 'reward'; };
    return 1`);

  console.log('2. Mọi màn hình hiển thị được');
  const screens = await b.eval(`
    const list = [['splash'],['map'],...[1,2,3,4,5,6].map(n=>['stage',{n}]),['cards',{list:['a','ă'],idx:0}],['write',{items:[{type:'letter',ch:'a'}]}],['write',{items:[{type:'net',id:'tron'}]}],
      ['toneLearn'],['toneDrag'],['van'],['games'],['stickers'],['reward',{stars:3,got:['🐶']}],
      ...['listen','tonePick','vanPick','read','first','fill','review','test1','test3','test4','test5','test6'].map(id=>['quiz',{id,test:id.startsWith('test'),stage:+id.slice(4)||null}]),
      ['match'],['match',{mode:'case'}],['bubble'],['memory'],['odd'],['spell'],['train'],['count'],['basket'],['hide'],['shoot'],
      ...['progress','lessons','together','profiles','backup','settings','feedback','about'].map(t=>['parent',{tab:t}])];
    const bad = [];
    for (const [n,p] of list) { try { App.go(n, p||{}); await wait(250); if (!document.querySelector('#app main')) bad.push(n); } catch(e) { bad.push(n+': '+e.message); } }
    App.parentMode=false; App.go('map',{},{reset:true});
    return { n: list.length, bad, errs: __errs.slice() }`);
  check(`Mở ${screens.n} màn hình không lỗi`, !screens.bad.length && !screens.errs.length, [...screens.bad, ...screens.errs].join('; '));

  console.log('3. Chấm nét viết');
  const strokes = await b.eval(`
    let ok = 0, fail = [];
    for (const [ch, ss] of Object.entries(STROKES.letters)) {
      const good = ss.every(s => matchStroke(s.map(([x,y]) => [x+2, y+1.5]), s).ok);
      const rev = ss.filter(s => meanDist(resample(s,32), resample(s.slice().reverse(),32)) > 20).every(s => !matchStroke(s.slice().reverse(), s).ok);
      const scribble = !matchStroke([[10,90],[90,10]], ss[0]).ok || strokeLen(ss[0]) < 6;
      if (good && rev && scribble) ok++; else fail.push(ch);
    }
    return { ok, fail }`);
  check('29 chữ: nét đúng được nhận, nét ngược và nét sai bị từ chối', strokes.ok === 29, strokes.fail.join(' '));

  console.log('4. Chơi hết từng trò tới màn khen thưởng');
  const games = {
    listen: `startQuiz('listen'); return playToReward('quiz', () => clickGood('.opt'))`,
    tonePick: `startQuiz('tonePick'); return playToReward('quiz', () => clickGood('.opt'))`,
    vanPick: `startQuiz('vanPick'); return playToReward('quiz', () => clickGood('.opt'))`,
    read: `startQuiz('read'); return playToReward('quiz', () => clickGood('.opt'))`,
    first: `startQuiz('first'); return playToReward('quiz', () => clickGood('.opt'))`,
    fill: `startQuiz('fill'); return playToReward('quiz', () => clickGood('.opt'))`,
    review: `startQuiz('review'); return playToReward('quiz', () => clickGood('.opt'))`,
    'Nối chữ với hình': `App.go('match'); await wait(300); return playToReward('match', async () => {
      const l = document.querySelector('.match-col:first-child .match-item:not(.paired)'); if (!l) return;
      const w = FIRST_WORDS.find(x => x.first === l.textContent);
      const r = [...document.querySelectorAll('.match-col:last-child .match-item:not(.paired)')].find(x => FIRST_WORDS.some(y => y.emoji === x.textContent && y.first === l.textContent));
      l.click(); await wait(30); r.click(); })`,
    'Nối chữ hoa – thường': `App.go('match',{mode:'case'}); await wait(300); return playToReward('match', async () => {
      const l = document.querySelector('.match-col:first-child .match-item:not(.paired)'); if (!l) return;
      const r = [...document.querySelectorAll('.match-col:last-child .match-item:not(.paired)')].find(x => L[x.textContent] && L[x.textContent].up === l.textContent);
      l.click(); await wait(30); r.click(); })`,
    'Bắt bóng chữ': `App.go('bubble'); await wait(300); return playToReward('bubble', async () => { const t = document.querySelector('.bubble-target').textContent; const x = [...document.querySelectorAll('.bubble:not(.popped)')].find(b => b.textContent === t); if (x) x.click(); await wait(400); })`,
    'Lật thẻ': `App.go('memory'); await wait(300); return playToReward('memory', async () => {
      const cs = [...document.querySelectorAll('.mem-card:not(.done)')]; if (!cs.length) return;
      const key = c => { const f = c.querySelector('.mem-face'); return f.classList.contains('letter') ? f.textContent : (FIRST_WORDS.find(w => w.emoji === f.textContent) || {}).first; };
      const a = cs[0], k = key(a), m = cs.slice(1).find(c => key(c) === k && c.querySelector('.mem-face').className !== a.querySelector('.mem-face').className);
      a.click(); await wait(30); m.click(); await wait(300); })`,
    'Tìm chữ khác': `App.go('odd'); await wait(300); return playToReward('odd', async () => { const cs = [...document.querySelectorAll('.odd-cell')]; const n = {}; cs.forEach(c => n[c.textContent] = (n[c.textContent]||0)+1); const o = cs.find(c => n[c.textContent] === 1); if (o && !o.classList.contains('good')) o.click(); await wait(400); })`,
    'Xếp chữ': `App.go('spell'); await wait(300); return playToReward('spell', async () => { if (document.querySelector('.spell-slot.filled')) return; const w = SPELL_WORDS.find(x => x.emoji === document.querySelector('.prompt-pic').textContent); for (const ch of w.word) { [...document.querySelectorAll('.spell-tile:not(.used)')].find(t => t.textContent === ch).click(); await wait(30); } await wait(400); })`,
    'Đoàn tàu': `App.go('train'); await wait(300); return playToReward('train', async () => { if (!document.querySelector('.train-car.hole')) return; const cars = [...document.querySelectorAll('.train-car')]; const h = cars.findIndex(c => c.classList.contains('hole')); const k = cars.findIndex((c,i) => i !== h); const O = LETTERS.map(l => l.ch); const ans = O[O.indexOf(cars[k].textContent) + h - k]; [...document.querySelectorAll('.opt')].find(x => x.textContent === ans).click(); await wait(400); })`,
    'Đếm tiếng': `App.go('count'); await wait(300); return playToReward('count', async () => { if (document.querySelector('.opt.good')) return; await clickGood('.opt.clap'); await wait(400); })`,
    'Giỏ dấu': `App.go('basket'); await wait(300); return playToReward('basket', async () => { const c = document.querySelector('.basket-card'); if (!c) return; const d = c.textContent.normalize('NFD'); let ti = TONES.findIndex(t => t.comb && d.includes(t.comb)); if (ti < 0) ti = 0; const bk = [...document.querySelectorAll('.basket')].find(x => +x.dataset.ti === ti); bk.click(); await wait(300); })`,
    'Chữ trốn': `App.go('hide'); await wait(300); return playToReward('hide', async () => { if (document.querySelector('.hide-ch.good')) return; await clickGood('.hide-ch'); await wait(300); })`,
    'Bắn bóng': `App.go('shoot'); await wait(400); return playToReward('shoot', async () => { const ball = document.querySelector('.shoot-ball').textContent; const lv = Store.profile().diff.shoot || 1; const t = [...document.querySelectorAll('.shoot-bubble:not(.popped)')].find(x => lv === 3 ? L[x.textContent].up === ball : x.textContent === ball); if (t) t.click(); else await clickGood('.shoot-bubble:not(.popped)'); await wait(500); })`,
    'Tập viết': `App.go('write', { items: [{type:'letter',ch:'b'}] }); await wait(400); const c = document.querySelector('canvas'), r = c.getBoundingClientRect();
      const fire = (t,x,y) => c.dispatchEvent(new PointerEvent(t,{clientX:r.left+x*r.width/100,clientY:r.top+y*r.height/100,pointerId:1,bubbles:true}));
      for (const s of STROKES.letters.b) { fire('pointerdown',...s[0]); for (const p of resample(s,30)) fire('pointermove',...p); fire('pointerup',...s[s.length-1]); }
      await wait(300); const stars = document.querySelectorAll('.rating .gold').length; document.querySelector('.nav-btn.primary').click(); await wait(300); return App.screen.name === 'reward' && stars === 3`,
  };
  for (const [name, code] of Object.entries(games)) {
    let ok = false, info = '';
    try { await b.eval(`App.go('map',{},{reset:true}); return 1`); ok = await b.eval(code); } catch (e) { info = e.message; }
    const errs = await b.eval(`const e = __errs.slice(); __errs.length = 0; return e`);
    check(name, ok && !errs.length, info || errs.join('; '));
  }

  console.log('5. Tiến độ, mở khoá, sao lưu');
  const store = await b.eval(`
    const p = Store.profile(); p.unlocked = 1;
    const u1 = Store.setTest(1, 0.7), still = p.unlocked, u2 = Store.setTest(1, 0.9);
    const exp = Store.exportJSON(); p.stars = 999; Store.importJSON(exp);
    const back = Store.profile().stars !== 999;
    // dữ liệu bản cũ (thiếu trò mới) vẫn mở được và trò mới mặc định bật
    const old = JSON.parse(exp); for (const k in old.data.profiles) { delete old.data.profiles[k].cfg.games.shoot; delete old.data.profiles[k].diff; }
    Store.importJSON(JSON.stringify(old)); const mig = Store.profile().cfg.games.shoot !== false && typeof Store.profile().diff === 'object';
    let badFile = false; try { Store.importJSON('{"x":1}'); } catch (e) { badFile = true; }
    return { u1, still, u2, unlocked: Store.profile().unlocked, back, mig, badFile }`);
  check('Dưới 80% chưa mở chặng sau', !store.u1 && store.still === 1);
  check('Đạt 80% thì mở chặng 2', store.u2 === true && store.unlocked === 2);
  check('Xuất rồi nhập tệp sao lưu giữ nguyên tiến độ', store.back);
  check('Dữ liệu bản cũ vẫn dùng được, trò mới tự bật', store.mig);
  check('Tệp sai định dạng bị từ chối', store.badFile);

  console.log('6. Nghỉ mắt, không khoá giờ');
  const rest = await b.eval(`
    hideOverlay(); const p = Store.profile(), d = Store.today(); App.go('map',{},{reset:true});
    const ov = () => document.querySelector('#overlay').classList.contains('show');
    p.days[d] = 120*60; eyeShownAt = -1; lastTick = Date.now()-5000; tick(); const a = ov();
    App.go('stage',{n:1}); const noLock = App.screen.name === 'stage';
    p.days[d] = 135*60+1; lastTick = Date.now()-5000; tick(); const c = ov(); hideOverlay();
    return { a, noLock, c }`);
  check('Học 2 giờ vẫn không bị khoá', rest.noLock);
  check('Mở lại app không nhắc nghỉ ngay', rest.a === false);
  check('Đủ 15 phút thì hiện màn nghỉ mắt', rest.c === true);

  console.log('7. Chạy không cần mạng');
  const sw = await b.eval(`const reg = await navigator.serviceWorker.ready; await until(() => navigator.serviceWorker.controller, 15000); const ks = await caches.keys(); const n = ks.length ? (await (await caches.open(ks[ks.length-1])).keys()).length : 0; return { n, want: self.PRECACHE ? PRECACHE.length : null }`).catch(e => ({ err: e.message }));
  const want = await b.eval(`const r = await fetch('precache.js'); const t = await r.text(); return (t.match(/"/g) || []).length / 2 - 1`);
  check('Service worker lưu sẵn toàn bộ file', sw.n >= want, `${sw.n}/${want} file`);
  await b.send('Network.enable');
  await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await b.send('Page.reload', {}); await sleep(2500);
  const off = await b.eval(`return { app: !!document.querySelector('#app main'), loaded: AudioEngine.stats().loaded, miss: AudioEngine.stats().missing.length }`);
  check('Tắt mạng, mở lại app vẫn chạy và có đủ tiếng', off.app && off.loaded >= st.req && off.miss === 0, `${off.loaded} file tiếng`);
  await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
} catch (e) {
  check('Lỗi khi chạy test', false, e.message);
} finally {
  await b.close();
}
const fail = results.filter(r => !r.ok);
console.log(`\nKết quả: ${results.length - fail.length}/${results.length} đạt` + (fail.length ? `, ${fail.length} lỗi` : ''));
process.exit(fail.length ? 1 : 0);
