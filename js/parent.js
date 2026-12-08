'use strict';
/* ===== Khu vực ba mẹ ===== */
const PARENT_TABS = [
  ['progress', 'Tiến độ'], ['lessons', 'Bài học & thời gian'], ['together', 'Chơi cùng bé'], ['profiles', 'Hồ sơ bé'],
  ['backup', 'Sao lưu'], ['settings', 'Giao diện & âm thanh'], ['feedback', 'Góp ý'], ['about', 'Giới thiệu'],
];
const fmtMin = s => { const m = Math.round(s / 60); return m < 60 ? m + ' phút' : Math.floor(m / 60) + ' giờ ' + (m % 60) + ' phút'; };
function download(name, text, type = 'application/json') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), input, hint ? h('small', null, hint) : null);
const toggle = (label, checked, onchange) => h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked, onchange: e => onchange(e.target.checked) }), h('span', null, label));

Screens.parent = ({ tab = 'progress' } = {}) => {
  App.parentMode = true;
  const body = h('div', { class: 'p-body' });
  const tabsEl = h('nav', { class: 'p-tabs', role: 'tablist' }, PARENT_TABS.map(([id, label]) =>
    h('button', { role: 'tab', class: 'p-tab' + (id === tab ? ' on' : ''), 'aria-selected': String(id === tab), onclick: () => App.go('parent', { tab: id }, { replace: true }) }, label)));
  body.append(PTabs[tab]());
  return h('main', { class: 'screen parent' },
    h('header', { class: 'p-head' },
      h('h1', null, 'Khu vực ba mẹ'),
      h('button', { class: 'p-btn primary', onclick: () => { App.parentMode = false; App.go('map', {}, { reset: true }); } }, 'Về màn hình của bé')),
    tabsEl, body);
};

const PTabs = {};
PTabs.progress = () => {
  const d = Store.data, p = Store.profile();
  const states = { known: [], learning: [], weak: [], seen: [], new: [] };
  LETTERS.forEach(l => states[Store.letterState(l.ch)].push(l.ch));
  const chips = (arr, cls) => arr.length ? h('div', { class: 'p-chips' }, arr.map(c => h('span', { class: 'p-chip ' + cls }, c))) : h('p', { class: 'muted' }, '—');
  const days = [];
  for (let i = 6; i >= 0; i--) { const dt = new Date(); dt.setDate(dt.getDate() - i); const k = Store.today(dt); days.push([k, p.days[k] || 0, dt]); }
  const maxS = Math.max(60, ...days.map(x => x[1]));
  const studied = days.filter(x => x[1] >= 60).length;
  const total = Object.values(p.days).reduce((a, b) => a + b, 0);
  const wd = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const writeDone = Object.keys(p.writing).filter(k => p.writing[k] >= 2).length;
  return h('div', null,
    profileSwitcher(),
    h('div', { class: 'p-cards' },
      h('div', { class: 'p-stat' }, h('b', null, states.known.length + '/29'), h('span', null, 'chữ đã thuộc (mục tiêu 25)')),
      h('div', { class: 'p-stat' }, h('b', null, studied + '/7'), h('span', null, 'ngày học trong tuần qua')),
      h('div', { class: 'p-stat' }, h('b', null, fmtMin(Store.usedToday())), h('span', null, 'hôm nay / ' + p.cfg.dailyMin + ' phút')),
      h('div', { class: 'p-stat' }, h('b', null, fmtMin(total)), h('span', null, 'tổng thời gian')),
      h('div', { class: 'p-stat' }, h('b', null, writeDone + '/29'), h('span', null, 'chữ viết đạt từ 2 sao')),
      h('div', { class: 'p-stat' }, h('b', null, p.stars + ' ⭐'), h('span', null, p.stickers.length + ' bạn thú')),
    ),
    h('h3', null, '7 ngày qua'),
    h('div', { class: 'p-bars', role: 'img', 'aria-label': 'Số phút học 7 ngày qua: ' + days.map(x => Math.round(x[1] / 60)).join(', ') },
      days.map(([k, s, dt]) => h('div', { class: 'p-bar' }, h('span', { class: 'v' }, Math.round(s / 60)), h('i', { style: `height:${Math.round(s / maxS * 100)}%` }), h('span', { class: 'k' }, wd[dt.getDay()])))),
    h('h3', null, 'Chữ bé còn yếu'), chips(states.weak, 'weak'),
    h('h3', null, 'Chữ đã thuộc'), chips(states.known, 'known'),
    h('h3', null, 'Đang học'), chips(states.learning.concat(states.seen), 'learning'),
    h('h3', null, 'Chưa học'), chips(states.new, ''),
    h('h3', null, 'Kiểm tra cuối chặng'),
    h('table', { class: 'p-table' }, h('tr', null, h('th', null, 'Chặng'), h('th', null, 'Tốt nhất'), h('th', null, 'Lần thử'), h('th', null, 'Kết quả')),
      STAGES.map(s => { const t = p.tests[s.n]; return h('tr', null, h('td', null, s.n + '. ' + s.title), h('td', null, t ? Math.round(t.best * 100) + '%' : '—'), h('td', null, t ? t.tries : 0), h('td', null, t ? (t.passed ? '✓ Đạt' : 'Chưa đạt') : '—')); })),
    h('h3', null, 'Tập viết (số sao cao nhất)'),
    h('div', { class: 'p-chips' }, LETTERS.map(l => h('span', { class: 'p-chip' + (p.writing[l.ch] >= 2 ? ' known' : '') }, l.ch + ' ' + (p.writing[l.ch] ? '★'.repeat(p.writing[l.ch]) : '·')))),
  );
};
function profileSwitcher() {
  const d = Store.data;
  if (Object.keys(d.profiles).length < 2) return null;
  return h('div', { class: 'p-switch' }, 'Đang xem: ', h('select', { onchange: e => { Store.setActive(e.target.value); App.go('parent', { tab: App.screen.params.tab }, { replace: true }); } },
    Object.values(d.profiles).map(p => h('option', { value: p.id, selected: p.id === d.active }, p.animal + ' ' + p.name))));
}

PTabs.lessons = () => {
  const p = Store.profile();
  const upd = () => Store.save();
  return h('div', null, profileSwitcher(),
    h('h3', null, 'Mở khóa chặng'),
    h('p', { class: 'muted' }, 'Bé tự mở chặng sau khi đạt 80% bài kiểm tra vui. Ba mẹ có thể mở tay.'),
    field('Bé được học tới chặng', h('select', { onchange: e => { p.unlocked = +e.target.value; upd(); } },
      STAGES.map(s => h('option', { value: s.n, selected: s.n === p.unlocked }, s.n + '. ' + s.title)))),
    h('h3', null, 'Nhóm chữ cần ôn'),
    field('Trò chơi chỉ hỏi chữ trong nhóm', h('select', { onchange: e => { p.cfg.focus = e.target.value; upd(); } },
      h('option', { value: '' }, 'Tất cả 29 chữ'),
      GROUPS.map(g => h('option', { value: g.id, selected: p.cfg.focus === g.id }, g.label)))),
    h('h3', null, 'Bật/tắt trò chơi'),
    GAMES.map(g => toggle(g.icon + ' ' + g.title, p.cfg.games[g.id] !== false, v => { p.cfg.games[g.id] = v; upd(); })),
    h('h3', null, 'Giới hạn thời gian'),
    field('Số phút mỗi ngày', h('input', { type: 'number', min: 5, max: 120, value: p.cfg.dailyMin, onchange: e => { p.cfg.dailyMin = Math.min(120, Math.max(5, +e.target.value || 20)); e.target.value = p.cfg.dailyMin; upd(); } }), 'Hết giờ app hiện màn hình nghỉ. Mặc định 20 phút.'),
    field('Nhắc nghỉ mắt sau (phút)', h('input', { type: 'number', min: 5, max: 60, value: p.cfg.eyeMin, onchange: e => { p.cfg.eyeMin = Math.min(60, Math.max(5, +e.target.value || 15)); e.target.value = p.cfg.eyeMin; upd(); } })),
    h('p', null, 'Hôm nay bé đã học ', h('b', null, fmtMin(Store.usedToday())), ' / ', h('b', null, Math.round(Store.limitToday() / 60) + ' phút'), '.'),
    h('button', { class: 'p-btn', onclick: () => { Store.addBonus(10); App.go('parent', { tab: 'lessons' }, { replace: true }); } }, 'Cho bé thêm 10 phút hôm nay'),
    h('h3', null, 'Làm lại từ đầu'),
    h('button', { class: 'p-btn danger', onclick: () => {
      if (!confirm('Xoá toàn bộ tiến độ của ' + p.name + '? Không thể hoàn tác (trừ khi ba mẹ đã sao lưu).')) return;
      Object.assign(p, { unlocked: 1, stars: 0, stickers: [], seen: {}, stats: {}, writing: {}, tests: {}, diff: {} }); upd();
      App.go('parent', { tab: 'lessons' }, { replace: true });
    } }, 'Xoá tiến độ của bé này'),
  );
};

PTabs.together = () => h('div', null,
  h('p', { class: 'muted' }, 'Mỗi chặng có 3 câu hỏi để ba mẹ hỏi bé ngoài đời thật, giúp bé nhớ lâu hơn.'),
  STAGES.map(s => h('section', { class: 'p-section' }, h('h3', null, s.n + '. ' + s.title), h('ul', null, PLAY_TOGETHER[s.n].map(q => h('li', null, q))))));

PTabs.profiles = () => {
  const d = Store.data;
  let animal = PROFILE_ANIMALS[Object.keys(d.profiles).length % PROFILE_ANIMALS.length];
  const nameIn = h('input', { type: 'text', maxlength: 16, placeholder: 'Biệt danh, ví dụ: Bin, Na…', autocomplete: 'off' });
  const animals = h('div', { class: 'p-animals' }, PROFILE_ANIMALS.map(a => h('button', { class: 'p-animal' + (a === animal ? ' on' : ''), type: 'button', onclick: e => { animal = a; animals.querySelectorAll('.p-animal').forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); } }, a)));
  return h('div', null,
    h('p', { class: 'muted' }, 'Mỗi bé chỉ cần biệt danh và hình con vật. App không hỏi tên thật, ngày sinh hay ảnh.'),
    h('div', { class: 'p-list' }, Object.values(d.profiles).map(p => h('div', { class: 'p-item' + (p.id === d.active ? ' on' : '') },
      h('span', { class: 'p-ava' }, p.animal), h('b', null, p.name), p.id === d.active ? h('small', null, ' (đang dùng)') : null,
      h('span', { class: 'grow' }),
      p.id !== d.active ? h('button', { class: 'p-btn small', onclick: () => { Store.setActive(p.id); App.go('parent', { tab: 'profiles' }, { replace: true }); } }, 'Chọn') : null,
      h('button', { class: 'p-btn small', onclick: () => { const nn = prompt('Biệt danh mới', p.name); if (nn && nn.trim()) { p.name = nn.trim().slice(0, 16); Store.save(); App.go('parent', { tab: 'profiles' }, { replace: true }); } } }, 'Đổi tên'),
      Object.keys(d.profiles).length > 1 ? h('button', { class: 'p-btn small danger', onclick: () => { if (confirm('Xoá hồ sơ ' + p.name + ' và toàn bộ tiến độ? Không thể hoàn tác.')) { Store.removeProfile(p.id); App.go('parent', { tab: 'profiles' }, { replace: true }); } } }, 'Xoá') : null,
    ))),
    h('h3', null, 'Thêm bé'),
    field('Biệt danh', nameIn), h('div', { class: 'field-label' }, 'Hình con vật'), animals,
    h('button', { class: 'p-btn primary', onclick: () => { const nm = nameIn.value.trim(); if (!nm) { nameIn.focus(); return; } Store.addProfile(nm.slice(0, 16), animal); App.go('parent', { tab: 'profiles' }, { replace: true }); } }, 'Thêm bé'),
  );
};

PTabs.backup = () => {
  const fileIn = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const text = await f.text();
      if (!confirm('Nhập tệp này sẽ thay toàn bộ tiến độ hiện có trên máy này. Tiếp tục?')) return;
      Store.importJSON(text); alert('Đã nhập xong tiến độ.'); App.go('parent', { tab: 'progress' }, { replace: true });
    } catch (err) { alert('Không đọc được tệp: ' + (err.message || err)); }
    e.target.value = '';
  } });
  return h('div', null,
    h('p', null, 'Tiến độ chỉ lưu trên máy này, không gửi lên mạng. Để chuyển sang máy khác, ba mẹ xuất ra một tệp nhỏ rồi nhập vào máy mới.'),
    h('div', { class: 'p-row' },
      h('button', { class: 'p-btn primary', onclick: () => download('be-hoc-chu-' + Store.today() + '.json', Store.exportJSON()) }, 'Xuất tệp sao lưu'),
      h('button', { class: 'p-btn', onclick: () => fileIn.click() }, 'Nhập tệp sao lưu'), fileIn),
    h('p', { class: 'muted' }, 'Tệp gồm: biệt danh, hình con vật, tiến độ học, cài đặt. Không có thông tin định danh.'),
  );
};

PTabs.settings = () => {
  const s = Store.data.settings;
  const st = AudioEngine.stats();
  const required = allVoiceFiles(), missingReq = required.filter(f => AudioEngine.isMissing(f));
  const optional = optionalVoiceFiles(), missingOpt = optional.filter(f => AudioEngine.isMissing(f));
  const hasVi = window.speechSynthesis && speechSynthesis.getVoices().some(v => /^vi/i.test(v.lang));
  return h('div', null,
    h('h3', null, 'Giao diện'),
    field('Chế độ màu', h('select', { onchange: e => { s.theme = e.target.value; Store.save(); applyTheme(); } },
      [['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']].map(([v, t]) => h('option', { value: v, selected: s.theme === v }, t)))),
    h('p', { class: 'muted' }, 'App tự giảm chuyển động khi máy bật "Giảm chuyển động".'),
    h('h3', null, 'Âm thanh'),
    toggle('Hiệu ứng âm ngắn (nhỏ hơn giọng đọc)', s.sfx, v => { s.sfx = v; AudioEngine.opts.sfx = v; Store.save(); }),
    toggle('Đọc tạm bằng giọng máy những câu chưa thu', s.tts, v => { s.tts = v; AudioEngine.opts.tts = v; Store.save(); }),
    h('p', { class: 'muted' }, hasVi ? 'Máy này có giọng tiếng Việt.' : 'Máy này chưa có giọng máy tiếng Việt; các câu chưa thu sẽ im lặng.'),
    h('p', null, `Đã nạp ${st.loaded} file âm thanh. Bộ giọng thu chính: ${required.length - missingReq.length}/${required.length} file.`),
    missingReq.length ? h('p', { class: 'warn' }, 'Thiếu file: ' + missingReq.join(', ')) : null,
    h('h3', null, `Câu cần thu thêm (${missingOpt.length})`),
    h('p', { class: 'muted' }, 'Thu rồi đặt đúng tên file vào thư mục voices/, app sẽ dùng giọng thu thay giọng máy.'),
    h('table', { class: 'p-table small' }, h('tr', null, h('th', null, 'Tên file'), h('th', null, 'Nội dung')),
      missingOpt.map(f => { const pr = Object.values(PROMPTS).find(x => x.file === f); const txt = pr ? pr.text : f.split('/tu_')[1].replace('.mp3', '').replace(/_/g, ' ') + ' (tiếng)'; return h('tr', null, h('td', null, h('code', null, f)), h('td', null, txt)); })),
  );
};

PTabs.feedback = () => {
  const d = Store.data;
  const kind = h('select', null, ['Bé khó hiểu chỗ này', 'Lỗi âm thanh / phát âm', 'Lỗi app', 'Ý tưởng khác'].map(k => h('option', null, k)));
  const txt = h('textarea', { rows: 4, maxlength: 1000, placeholder: 'Ví dụ: bé hay nhầm d và đ ở trò nghe chọn chữ…' });
  return h('div', null,
    h('p', { class: 'muted' }, 'Góp ý lưu trên máy này. Bấm "Tải góp ý" để gửi tệp cho người làm app qua kênh ba mẹ quen dùng.'),
    field('Loại góp ý', kind), field('Nội dung', txt),
    h('div', { class: 'p-row' },
      h('button', { class: 'p-btn primary', onclick: () => { if (!txt.value.trim()) return txt.focus(); d.feedback.push({ t: new Date().toISOString(), kind: kind.value, text: txt.value.trim(), v: self.APP_VERSION }); Store.save(); App.go('parent', { tab: 'feedback' }, { replace: true }); } }, 'Lưu góp ý'),
      d.feedback.length ? h('button', { class: 'p-btn', onclick: () => download('gop-y-be-hoc-chu.txt', d.feedback.map(f => `[${f.t.slice(0, 16).replace('T', ' ')}] (${f.kind}, bản ${f.v})\n${f.text}\n`).join('\n'), 'text/plain') }, 'Tải góp ý') : null),
    d.feedback.length ? h('div', { class: 'p-list' }, d.feedback.slice().reverse().map((f, i) => h('div', { class: 'p-item col' }, h('small', null, f.t.slice(0, 16).replace('T', ' ') + ' · ' + f.kind), h('span', null, f.text),
      h('button', { class: 'p-btn small', onclick: () => { d.feedback.splice(d.feedback.length - 1 - i, 1); Store.save(); App.go('parent', { tab: 'feedback' }, { replace: true }); } }, 'Xoá')))) : null,
  );
};

PTabs.about = () => h('div', { class: 'p-about' },
  h('h2', null, 'Bé Học Chữ · phiên bản ' + self.APP_VERSION),
  h('p', null, 'App giúp bé 5 tuổi làm quen 29 chữ cái, tập viết, học dấu thanh, ghép vần và đọc từ ngắn trước khi vào lớp 1.'),
  h('h3', null, 'Quyền riêng tư'),
  h('ul', null,
    h('li', null, 'Không đăng nhập, không thu thập dữ liệu định danh của trẻ.'),
    h('li', null, 'Không quảng cáo, không phân tích hành vi, không dùng dịch vụ theo dõi bên thứ ba.'),
    h('li', null, 'Mọi tiến độ chỉ lưu trên máy này; ba mẹ tự xuất tệp nếu muốn chuyển máy.'),
    h('li', null, 'Khu vực của bé không có liên kết ra ngoài và không có nút mua hàng.')),
  h('h3', null, 'Giọng đọc'),
  h('p', null, 'Giọng đọc nữ Nam Bộ do người làm app tự thu và cho phép dùng trong app này. Những câu chưa thu có thể được đọc tạm bằng giọng máy của thiết bị (ba mẹ tắt được trong "Giao diện & âm thanh").'),
  h('h3', null, 'Hình ảnh'),
  h('p', null, 'Nhân vật gà Bông do app tự vẽ. Hình minh hoạ từ vựng tạm dùng biểu tượng cảm xúc (emoji) của thiết bị, sẽ thay bằng hình vẽ riêng.'),
  h('h3', null, 'Cài lên màn hình chính'),
  h('p', null, 'iPhone/iPad: mở bằng Safari → nút Chia sẻ → "Thêm vào MH chính". Android: Chrome → menu ⋮ → "Thêm vào màn hình chính". Sau lần mở đầu có mạng, app chạy không cần mạng.'),
  h('h3', null, 'Liên hệ góp ý'),
  h('p', null, 'Dùng mục "Góp ý" trong khu vực ba mẹ, hoặc liên hệ trực tiếp người đã gửi đường link cho ba mẹ.'),
  h('p', { class: 'muted' }, App.updateReady ? 'Đã tải bản mới, app sẽ cập nhật ở lần mở tiếp theo.' : (navigator.serviceWorker && navigator.serviceWorker.controller ? 'Đã sẵn sàng chạy không cần mạng.' : 'Chưa bật chế độ không cần mạng (cần mở qua https hoặc localhost).')),
);
