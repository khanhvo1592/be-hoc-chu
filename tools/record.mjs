// Quay video giới thiệu: node tools/record.mjs <thư mục xuất>
// Chạy app trên Chrome ẩn cỡ điện thoại, bấm theo kịch bản, lưu khung hình + nhật ký âm thanh + phụ đề.
import { launch, sleep } from './cdp.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] || './rec';
const URL = process.argv[3] || 'http://localhost:8765/';
mkdirSync(join(OUT, 'frames'), { recursive: true });

const b = await launch({ port: 9335, width: 390, height: 844, scale: 2 });
const frames = [], captions = [];
let capOpen = null;
const caption = text => { const t = Date.now() / 1000; if (capOpen) capOpen.end = t; capOpen = { text, start: t }; captions.push(capOpen); };

try {
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await b.goto(URL);
  await b.eval(`for (let i=0;i<80 && App.loadPct<100;i++) await wait(100); await AudioEngine.preload(optionalVoiceFiles()); return 1`);
  // hồ sơ mẫu: bé "Bin", đã mở 5 chặng, gần đủ sao để nhận thú mới
  await b.eval(`
    const p = Store.profile(); p.name = 'Bin'; p.animal = '🐰'; p.unlocked = 5; p.stars = 1; p.stickers = ['🐶','🐱','🐰'];
    p.diff = { memory: 2, shoot: 1, listen: 3 };
    ['a','b','c','o','m','n','e','i','t','h'].forEach(ch => { p.stats['L:'+ch] = { c: 4, w: 0 }; p.seen[ch] = 1; });
    ['d','đ','s','x'].forEach(ch => { p.stats['L:'+ch] = { c: 1, w: 3 }; p.seen[ch] = 1; });
    const now = new Date(); for (let i = 0; i < 6; i++) { const d = new Date(now); d.setDate(d.getDate() - i); if (i !== 2) p.days[Store.today(d)] = (12 + i * 3) * 60; }
    p.writing = { a: 3, b: 2, o: 3, c: 2 }; p.tests = { 1: { best: .9, tries: 1, passed: true }, 2: { best: .8, tries: 2, passed: true }, 3: { best: .9, tries: 1, passed: true }, 4: { best: .8, tries: 1, passed: true } };
    Store.save(); App.go('splash', {}, { reset: true });
    // vòng tròn chỉ chỗ ngón tay chạm (chỉ cho video)
    const st = document.createElement('style'); st.textContent = '.tapfx{position:fixed;z-index:99;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(43,33,64,.55);pointer-events:none;animation:tapfx .5s ease-out forwards}@keyframes tapfx{from{transform:scale(.5);opacity:1}to{transform:scale(1.3);opacity:0}}';
    document.head.append(st);
    document.addEventListener('pointerdown', e => { const d = document.createElement('div'); d.className = 'tapfx'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; document.body.append(d); setTimeout(() => d.remove(), 600); }, true);
    window.__audioLog = [];
    window.quiet = async (ms = 450) => { let still = 0; while (still < ms) { const busy = __audioLog.some(x => !x.e); still = busy ? 0 : still + 50; await wait(50); } };
    window.lastAm = () => { const a = __audioLog.filter(x => x.f.includes('01_am_doc')).pop(); return a ? LETTERS.find(l => l.am === a.f).ch : null; };
    return 1`);

  b.on('Page.screencastFrame', p => {
    frames.push({ t: p.metadata.timestamp, data: p.data });
    b.send('Page.screencastFrameAck', { sessionId: p.sessionId }).catch(() => { });
  });
  await b.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  const tStart = Date.now() / 1000;
  const q = (ms) => b.eval(`await quiet(${ms || 450}); return 1`);
  const back = () => b.tap('.topbar .btn.icon-btn');
  // thoát trò chơi: nếu đã sang màn thưởng thì bấm tiếp, ngược lại bấm quay lại
  const leaveGame = async () => {
    await sleep(600); await q();
    if (await b.eval(`return !!document.querySelector('.reward')`)) { await sleep(1200); await b.tap('.card-nav .nav-btn.primary'); }
    else await back();
    await sleep(800);
    if (!(await b.eval(`return [...document.querySelectorAll('.tile-label')].some(x => x.textContent === 'Bắn bóng chữ')`))) { await b.eval(`App.go('games'); return 1`); await sleep(600); }
  };

  // 0. Màn chào
  caption('Bé Học Chữ\nhọc 29 chữ cái với giọng đọc Nam Bộ');
  await sleep(2200);
  await b.tap('.play-big');
  caption('Gà Bông chào bé\nbản đồ 6 chặng học, mở dần theo tiến độ');
  await sleep(500); await q(); await sleep(900);

  // 1. Thẻ chữ
  await b.tap('.stage-node', 0);
  caption('Chặng 1 · Làm quen chữ');
  await sleep(1400);
  await b.tap('.tile', 0);
  caption('Thẻ chữ: nghe âm, tên chữ\nvà từ ví dụ có hình');
  await sleep(400); await q(); await sleep(500);
  await b.tap('.card-actions .act', 1); await sleep(300); await q();
  await b.tap('.card-nav .nav-btn.primary'); await sleep(400); await q(); await sleep(600);
  await back(); await sleep(700);

  // 2. Nghe chọn chữ
  const listenIdx = await b.eval(`return [...document.querySelectorAll('.tile-label')].findIndex(x => x.textContent === 'Nghe chọn chữ')`);
  await b.tap('.tile', listenIdx);
  caption('Nghe âm, chọn chữ đúng\nsai thì gợi ý nhẹ nhàng, không phạt');
  await sleep(400); await q();
  for (let k = 0; k < 2; k++) {
    const ans = await b.eval(`return lastAm()`);
    const opts = await b.eval(`return [...document.querySelectorAll('.opt')].map(o => o.getAttribute('aria-label'))`);
    if (k === 0) { const wi = opts.findIndex(o => o !== ans); await b.tap('.opt', wi); await sleep(300); await q(); }
    await b.tap('.opt', opts.indexOf(ans)); await sleep(300); await q(600);
  }
  await sleep(500);
  await back(); await sleep(500); await back(); await sleep(800);

  // 3. Tập viết
  await b.tap('.stage-node', 1); await sleep(900);
  await b.tap('.tile', 1);
  caption('Tập viết: theo mũi tên\nvà thứ tự nét trên ô ly');
  await sleep(600); await q(); await sleep(400);
  const cr = await b.rect('canvas');
  const strokes = await b.eval(`return STROKES.letters.a.map(s => resample(s, 26))`);
  for (const s of strokes) {
    const pts = s.map(([x, y]) => [cr.x - cr.w / 2 + (x + 1) * cr.w / 100, cr.y - cr.h / 2 + (y + 1) * cr.h / 100]);
    await b.drag(pts, 28); await sleep(500);
  }
  await sleep(300); await q(); await sleep(900);
  await back(); await sleep(500); await back(); await sleep(800);

  // 4. Dấu thanh: kéo dấu
  await b.tap('.stage-node', 2); await sleep(900);
  await b.tap('.tile', 1);
  caption('Dấu thanh: kéo dấu lên chữ\nnghe thanh đổi theo');
  await sleep(400); await q();
  for (const ti of [1, 2]) {
    const t = await b.rect('.tone-tile', ti), z = await b.rect('.drop-zone');
    const pts = Array.from({ length: 24 }, (_, i) => [t.x + (z.x - t.x) * i / 23, t.y + (z.y - t.y) * i / 23]);
    await b.drag(pts, 22); await sleep(300); await q(); await sleep(400);
  }
  await back(); await sleep(500); await back(); await sleep(800);

  // 5. Ghép vần
  await b.tap('.stage-node', 3); await sleep(900);
  await b.tap('.tile', 0);
  caption('Ghép vần: bờ – a – ba\nhuyền – bà');
  await sleep(400); await q();
  await b.tap('.tile-row.cons .drag-tile', 0); await sleep(300); await q();
  await b.tap('.tile-row:not(.cons) .drag-tile', 0); await sleep(300); await q();
  await b.tap('.tile-row:not(.cons) .drag-tile', 2); await sleep(300); await q(); await sleep(700);
  await back(); await sleep(500); await back(); await sleep(800);

  // 6. Trò chơi
  await b.tap('.topbar-right .btn.icon-btn', 0);
  caption('13 trò chơi luyện chữ\nkhông đồng hồ, không thua');
  await sleep(600); await q(); await sleep(600);
  const gi = name => b.eval(`return [...document.querySelectorAll('.tile-label')].findIndex(x => x.textContent === ${JSON.stringify(name)})`);
  await b.tap('.tile', await gi('Bắn bóng chữ'));
  caption('Bắn bóng chữ: chạm quả bóng\ncùng chữ với viên đạn');
  await sleep(500); await q();
  for (let k = 0; k < 4; k++) {
    const idx = await b.eval(`const bl = document.querySelector('.shoot-ball'); if (!bl) return -1; return [...document.querySelectorAll('.shoot-bubble')].findIndex(x => !x.classList.contains('popped') && x.textContent === bl.textContent)`);
    if (idx < 0) break;
    await b.tap('.shoot-bubble', idx); await sleep(400); await q(); await sleep(250);
  }
  await leaveGame();

  await b.tap('.tile', await gi('Xếp chữ thành từ'));
  caption('Xếp chữ thành từ');
  await sleep(400); await q();
  const word = await b.eval(`return SPELL_WORDS.find(x => x.emoji === document.querySelector('.prompt-pic').textContent).word`);
  for (const ch of word) {
    const i = await b.eval(`return [...document.querySelectorAll('.spell-tile')].findIndex(t => !t.classList.contains('used') && t.textContent === ${JSON.stringify(ch)})`);
    await b.tap('.spell-tile', i); await sleep(250); await q(300);
  }
  await leaveGame();

  await b.tap('.tile', await gi('Vỗ tay đếm tiếng'));
  caption('Vỗ tay đếm tiếng\nchuẩn bị cho đánh vần');
  await sleep(400);
  const mark = await b.eval(`await quiet(); return __audioLog.length`);
  const n = await b.eval(`const w = COUNT_WORDS.filter(x => x.emoji === document.querySelector('.prompt-pic').textContent); const files = __audioLog.slice(-3).map(x => x.f); return w.find(x => { const a = x.sylls.map(s => { const it = syllItem(s); return typeof it === 'string' ? it : it.file; }); return a.join() === files.slice(-a.length).join() && (a.length === 2 || !files.slice(-2, -1)[0] || !w.some(y => y.sylls.length === 2 && y.sylls[1] === x.sylls[0] && files.slice(-2)[0] === (typeof syllItem(y.sylls[0]) === 'string' ? syllItem(y.sylls[0]) : syllItem(y.sylls[0]).file))); }).sylls.length`);
  await b.tap('.opt.clap', n - 1); await sleep(400); await q(); await sleep(400);
  await leaveGame();

  // 7. Phần thưởng
  await b.tap('.tile', await gi('Lật thẻ tìm đôi'));
  caption('Lật thẻ tìm đôi\nhoàn thành thì nhận sao và bạn thú');
  await sleep(500); await q();
  const order = await b.eval(`const key = c => { const f = c.querySelector('.mem-face'); return f.classList.contains('letter') ? f.textContent : FIRST_WORDS.find(w => w.emoji === f.textContent).first; };
    const cs = [...document.querySelectorAll('.mem-card')]; const out = []; const used = new Set();
    cs.forEach((c, i) => { if (used.has(i)) return; const j = cs.findIndex((d, k) => k !== i && !used.has(k) && key(d) === key(c)); used.add(i); used.add(j); out.push(i, j); }); return out`);
  // lật nhầm một lần cho thấy thẻ úp lại
  await b.tap('.mem-card', order[0]); await sleep(500); await b.tap('.mem-card', order[2]); await sleep(1500);
  for (const i of order) { await b.tap('.mem-card', i); await sleep(650); }
  await sleep(500); await q(); await sleep(1500);
  caption('Khen bằng giọng thu\nsưu tập bạn thú, không bảng xếp hạng');
  await sleep(1800);
  await b.tap('.card-nav .nav-btn.primary'); await sleep(500); await back(); await sleep(800);

  // 8. Khu vực ba mẹ
  await b.tap('.corner-gear');
  caption('Khu vực ba mẹ\nvào bằng một phép tính');
  await sleep(1200);
  const sum = await b.eval(`const m = document.querySelector('.gate p').textContent.match(/(\\d+) \\+ (\\d+)/); return String(+m[1] + +m[2])`);
  for (const d of sum) { const i = await b.eval(`return [...document.querySelectorAll('.gate-key')].findIndex(k => k.textContent === ${JSON.stringify(d)})`); await b.tap('.gate-key', i); await sleep(350); }
  await sleep(600);
  caption('Tiến độ: chữ đã thuộc, chữ còn yếu\nsố ngày học, kết quả kiểm tra');
  await sleep(1800);
  for (let k = 0; k < 6; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 195, y: 500, deltaX: 0, deltaY: 260 }); await sleep(450); }
  await sleep(800);
  await b.tap('.p-tab', 1); await sleep(800);
  caption('Ba mẹ mở khoá chặng, chọn chữ cần ôn\nbật tắt trò chơi, nhắc nghỉ mắt');
  for (let k = 0; k < 5; k++) { await b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 195, y: 500, deltaX: 0, deltaY: 300 }); await sleep(450); }
  await sleep(1500);

  // 9. Kết
  await b.tap('.p-head .p-btn'); await sleep(300);
  await b.eval(`App.go('splash', {}, { reset: true }); return 1`);
  caption('Không quảng cáo · Không thu dữ liệu\nChạy không cần mạng');
  await sleep(2600);
  caption('khanhvo1592.github.io/be-hoc-chu\nMở link, chọn Thêm vào màn hình chính');
  await sleep(3200);
  capOpen.end = Date.now() / 1000;
  await b.send('Page.stopScreencast');
  await sleep(300);

  const audio = await b.eval(`return __audioLog`);
  frames.sort((a, b) => a.t - b.t);
  frames.forEach((f, i) => writeFileSync(join(OUT, 'frames', `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(f.data, 'base64')));
  const meta = { tStart, tEnd: Date.now() / 1000, frames: frames.map((f, i) => ({ file: `f${String(i).padStart(5, '0')}.jpg`, t: f.t })), audio: audio.map(a => ({ f: a.f, t: a.t / 1000, e: a.e ? a.e / 1000 : null })), captions, errors: b.errors };
  writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1));
  console.log(`Đã quay ${frames.length} khung hình, ${audio.length} lần phát tiếng, ${captions.length} phụ đề, ${(meta.tEnd - tStart).toFixed(1)} giây. Lỗi trang: ${b.errors.length}`);
} catch (e) {
  const shot = await b.send('Page.captureScreenshot', { format: 'png' }).catch(() => null);
  if (shot) writeFileSync(join(OUT, 'error.png'), Buffer.from(shot.data, 'base64'));
  console.error('Lỗi:', e.message, '\nMàn hình:', await b.eval(`return App.current && App.current.name || location.hash`).catch(() => '?'));
  process.exitCode = 1;
} finally {
  await b.close();
}
