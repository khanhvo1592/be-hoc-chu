'use strict';
/* ===== Nội dung học: chữ cái, từ, dấu thanh, vần, câu khen/nhắc ===== */
const V = 'voices/';

// [chữ thường, chữ hoa, mã file, file từ ví dụ, từ ví dụ, hình]
const LETTERS = [
  ['a', 'A', '01_a', '01_a_ca', 'cá', '🐟'],
  ['ă', 'Ă', '02_aw', '02_aw_trang', 'trăng', '🌙'],
  ['â', 'Â', '03_aa', '03_aa_gau', 'gấu', '🐻'],
  ['b', 'B', '04_b', '04_b_ba', 'bà', '👵'],
  ['c', 'C', '05_c', '05_c_cam', 'cam', '🍊'],
  ['d', 'D', '06_d', '06_d_de', 'dê', '🐐'],
  ['đ', 'Đ', '07_dd', '07_dd_do', 'đỏ', '🔴'],
  ['e', 'E', '08_e', '08_e_em', 'em', '👧'],
  ['ê', 'Ê', '09_ee', '09_ee_ech', 'ếch', '🐸'],
  ['g', 'G', '10_g', '10_g_ga', 'gà', '🐔'],
  ['h', 'H', '11_h', '11_h_hoa', 'hoa', '🌸'],
  ['i', 'I', '12_i', '12_i_bi', 'bi', '🎱'],
  ['k', 'K', '13_k', '13_k_keo', 'kẹo', '🍬'],
  ['l', 'L', '14_l', '14_l_la', 'lá', '🍃'],
  ['m', 'M', '15_m', '15_m_me', 'mẹ', '👩'],
  ['n', 'N', '16_n', '16_n_no', 'nơ', '🎀'],
  ['o', 'O', '17_o', '17_o_ong', 'ong', '🐝'],
  ['ô', 'Ô', '18_oo', '18_oo_o', 'ô', '☂️'],
  ['ơ', 'Ơ', '19_ow', '19_ow_bo', 'bơ', '🥑'],
  ['p', 'P', '20_p', '20_p_pin', 'pin', '🔋'],
  ['q', 'Q', '21_q', '21_q_qua', 'quà', '🎁'],
  ['r', 'R', '22_r', '22_r_rua', 'rùa', '🐢'],
  ['s', 'S', '23_s', '23_s_sao', 'sao', '⭐'],
  ['t', 'T', '24_t', '24_t_tao', 'táo', '🍎'],
  ['u', 'U', '25_u', '25_u_mu', 'mũ', '🧢'],
  ['ư', 'Ư', '26_uw', '26_uw_thu', 'thư', '✉️'],
  ['v', 'V', '27_v', '27_v_vo', 'vở', '📒'],
  ['x', 'X', '28_x', '28_x_xe', 'xe', '🚲'],
  ['y', 'Y', '29_y', '29_y_yem', 'yếm', '🎽'],
].map(([ch, up, code, wf, word, emoji], i) => ({
  i, ch, up, code, word, emoji,
  am: V + '01_am_doc/' + code + '.mp3',
  ten: V + '02_ten_chu/' + code + '.mp3',
  wordAudio: V + '03_tu_vi_du/' + wf + '.mp3',
}));
const L = Object.fromEntries(LETTERS.map(l => [l.ch, l]));

const GROUPS = [
  { id: 'g1', label: 'a ă â', letters: ['a', 'ă', 'â'] },
  { id: 'g2', label: 'o ô ơ', letters: ['o', 'ô', 'ơ'] },
  { id: 'g3', label: 'e ê', letters: ['e', 'ê'] },
  { id: 'g4', label: 'u ư', letters: ['u', 'ư'] },
  { id: 'g5', label: 'i y', letters: ['i', 'y'] },
  { id: 'g6', label: 'b c d đ g h k', letters: ['b', 'c', 'd', 'đ', 'g', 'h', 'k'] },
  { id: 'g7', label: 'l m n p q r', letters: ['l', 'm', 'n', 'p', 'q', 'r'] },
  { id: 'g8', label: 's t v x', letters: ['s', 't', 'v', 'x'] },
];

// Những chữ dễ nhầm (mặt chữ hoặc âm theo giọng Nam Bộ) – dùng làm phương án nhiễu khi bé đã giỏi.
const CONFUSE = {
  a: ['ă', 'â', 'o'], 'ă': ['a', 'â'], 'â': ['a', 'ă'], o: ['ô', 'ơ', 'a'], 'ô': ['o', 'ơ'], 'ơ': ['o', 'ô'],
  e: ['ê', 'c'], 'ê': ['e'], u: ['ư', 'n'], 'ư': ['u'], i: ['y', 'l'], y: ['i', 'v'],
  b: ['d', 'p', 'h'], d: ['đ', 'b', 'r', 'g'], 'đ': ['d'], p: ['q', 'b'], q: ['p', 'g'], g: ['q', 'd', 'r'],
  s: ['x'], x: ['s'], r: ['d', 'g'], n: ['m', 'u', 'h'], m: ['n'], h: ['k', 'n'], k: ['h', 'c'],
  c: ['e', 'k'], l: ['i', 't'], t: ['l'], v: ['y'],
};

/* ----- Dấu thanh ----- */
const TONES = [
  { id: 'ngang', name: 'thanh ngang', comb: '', file: V + '04_thanh_dieu/01_thanh_ngang.mp3', sample: V + '04_thanh_dieu/07_mau_ma.mp3', suffix: '' },
  { id: 'huyen', name: 'dấu huyền', comb: '̀', file: V + '04_thanh_dieu/02_thanh_huyen.mp3', sample: V + '04_thanh_dieu/08_mau_ma_huyen.mp3', suffix: '_huyen' },
  { id: 'sac', name: 'dấu sắc', comb: '́', file: V + '04_thanh_dieu/03_thanh_sac.mp3', sample: V + '04_thanh_dieu/09_mau_ma_sac.mp3', suffix: '_sac' },
  { id: 'hoi', name: 'dấu hỏi', comb: '̉', file: V + '04_thanh_dieu/04_thanh_hoi.mp3', sample: V + '04_thanh_dieu/10_mau_ma_hoi.mp3', suffix: '_hoi' },
  { id: 'nga', name: 'dấu ngã', comb: '̃', file: V + '04_thanh_dieu/05_thanh_nga.mp3', sample: V + '04_thanh_dieu/11_mau_ma_nga.mp3', suffix: '_nga' },
  { id: 'nang', name: 'dấu nặng', comb: '̣', file: V + '04_thanh_dieu/06_thanh_nang.mp3', sample: V + '04_thanh_dieu/12_mau_ma_nang.mp3', suffix: '_nang' },
];
const VOWELS = 'aăâeêioôơuưy';
function withTone(syl, tone) {
  if (!tone || !tone.comb) return syl.normalize('NFC');
  const s = syl.normalize('NFC');
  for (let k = 0; k < s.length; k++) {
    if (VOWELS.includes(s[k])) return (s.slice(0, k + 1) + tone.comb + s.slice(k + 1)).normalize('NFC');
  }
  return s;
}
// Bỏ dấu thanh, giữ dấu mũ/trăng/móc (vd: "ếch" -> "êch")
function stripTone(s) {
  return s.normalize('NFD').replace(/[̣̀́̃̉]/g, '').normalize('NFC');
}

/* ----- Vần ghép (phụ âm + a, đủ 6 thanh) ----- */
const VAN_CONS = [
  { c: 'b', key: 'ba', start: 1 }, { c: 'c', key: 'ca', start: 7 }, { c: 'd', key: 'da', start: 13 },
  { c: 'đ', key: 'dda', start: 19 }, { c: 'h', key: 'ha', start: 25 }, { c: 'l', key: 'la', start: 31 },
  { c: 'n', key: 'na', start: 37 }, { c: 't', key: 'ta', start: 43 }, { c: 'v', key: 'va', start: 49 },
  { c: 'ch', key: 'cha', start: 55 },
];
function vanFile(cons, toneIdx) {
  const n = String(cons.start + toneIdx).padStart(2, '0');
  return V + '05_van_ghep/' + n + '_' + cons.key + TONES[toneIdx].suffix + '.mp3';
}
function vanText(cons, toneIdx) { return withTone(cons.c + 'a', TONES[toneIdx]); }
const VANS = [];
VAN_CONS.forEach(c => TONES.forEach((t, ti) => VANS.push({ cons: c, tone: ti, text: vanText(c, ti), file: vanFile(c, ti) })));

/* ----- Âm cho mọi tiếng có file thu sẵn ----- */
const SYLL = {};
LETTERS.forEach(l => { SYLL[l.word] = l.wordAudio; });
VANS.forEach(v => { if (!SYLL[v.text]) SYLL[v.text] = v.file; });
TONES.forEach(t => { SYLL[withTone('ma', t)] = t.sample; });

// Tiếng chưa có file thu: đặt chỗ sẵn trong voices/07_bo_sung/, tạm đọc bằng giọng máy (nếu ba mẹ bật).
function slug(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}
function syllItem(s) {
  const n = s.normalize('NFC');
  return SYLL[n] ? SYLL[n] : { file: V + '07_bo_sung/tu_' + slug(n) + '.mp3', text: n, missingSlot: true };
}

/* ----- Từ đọc (chặng 5) ----- */
const READ_WORDS = [
  ...LETTERS.map(l => ({ word: l.word, emoji: l.emoji })),
  { word: 'cà', emoji: '🍆' }, { word: 'đá', emoji: '🪨' }, { word: 'tạ', emoji: '🏋️' }, { word: 'ba', emoji: '👨' },
  { word: 'con mèo', emoji: '🐱' }, { word: 'ô tô', emoji: '🚗' }, { word: 'quả bóng', emoji: '⚽' }, { word: 'cái ly', emoji: '🥛' },
].map(w => ({ ...w, sylls: w.word.split(' ') }));
const DIGRAPHS = ['ch', 'tr', 'th', 'ph', 'kh', 'gh', 'nh', 'ng', 'gi', 'qu'];
function firstLetter(word) { return stripTone(word)[0]; }
function startsWithDigraph(word) { const s = stripTone(word); return DIGRAPHS.some(d => s.startsWith(d)) && !s.startsWith('qu'); }
// Từ dùng cho "Tìm chữ đầu", "Nối chữ với hình", "Điền chữ còn thiếu": 1 tiếng, không bắt đầu bằng chữ ghép
const FIRST_WORDS = LETTERS.filter(l => !startsWithDigraph(l.word))
  .map(l => ({ word: l.word, emoji: l.emoji, audio: l.wordAudio, first: firstLetter(l.word) }))
  .concat([{ word: 'cà', emoji: '🍆', audio: SYLL['cà'], first: 'c' }, { word: 'đá', emoji: '🪨', audio: SYLL['đá'], first: 'đ' }]);

/* ----- Câu khen, nhắc (thu sẵn) ----- */
const PRAISE = [1, 2, 3, 4, 5].map(i => V + '06_cau_khen_nhac/' + ['01_khen_gioi_lam', '02_khen_tuyet_voi', '03_khen_dung_roi', '04_khen_hoan_ho', '05_khen_tot_lam'][i - 1] + '.mp3');
const NHAC = {
  thu_lai: V + '06_cau_khen_nhac/06_nhac_thu_lai.mp3',
  nghe_lai: V + '06_cau_khen_nhac/07_nhac_nghe_lai.mp3',
  chon_chu: V + '06_cau_khen_nhac/08_nhac_chon_chu.mp3',
  cham_lai: V + '06_cau_khen_nhac/09_nhac_cham_lai.mp3',
  co_len: V + '06_cau_khen_nhac/10_nhac_co_len.mp3',
};

/* ----- Câu hướng dẫn: chỗ để sẵn file thu (voices/07_huong_dan/<key>.mp3). Chưa thu thì dùng giọng máy tạm. ----- */
const PROMPT_TEXT = {
  chao: 'Chào bé! Mình là gà Bông. Mình cùng học chữ nhé!',
  chon_chang: 'Bé chạm vào một chặng để học nhé.',
  khoa: 'Chặng này chưa mở. Bé học chặng trước nhé.',
  chon_bai: 'Bé chọn một bài nhé.',
  the_chu: 'Bé chạm vào chữ để nghe nhé.',
  tap_viet: 'Bé viết theo nét mờ, đi theo mũi tên nhé.',
  theo_mui_ten: 'Bé viết theo chiều mũi tên nhé.',
  hoc_dau: 'Bé chạm vào từng dấu để nghe nhé.',
  keo_dau: 'Bé kéo dấu lên chữ nhé.',
  chon_dau: 'Bé nghe rồi chọn dấu đúng nhé.',
  ghep_van: 'Bé kéo chữ vào ô để ghép vần nhé.',
  chon_van: 'Bé nghe rồi chọn tiếng đúng nhé.',
  doc_tu: 'Bé chạm vào chữ để nghe, rồi chọn hình đúng nhé.',
  noi_hinh: 'Bé chạm vào chữ, rồi chạm vào hình có chữ đó ở đầu nhé.',
  chu_dau: 'Từ này bắt đầu bằng chữ nào?',
  dien_chu: 'Bé tìm chữ còn thiếu nhé.',
  bat_bong: 'Bé chạm vào quả bóng có chữ này nhé.',
  kiem_tra: 'Mình cùng chơi kiểm tra vui nhé!',
  on_tap: 'Mình cùng ôn lại những chữ bé hay quên nhé.',
  tro_choi: 'Bé chọn một trò chơi nhé.',
  bo_suu_tap: 'Đây là các bạn thú bé đã sưu tập.',
  nghi_mat: 'Bé nghỉ mắt một chút, nhìn ra thật xa nhé.',
  het_gio: 'Hôm nay bé học giỏi lắm! Mình nghỉ nhé, mai học tiếp.',
  mo_khoa: 'Hoan hô! Bé đã mở chặng mới!',
  tang_qua: 'Bé được thêm một bạn thú mới!',
  on_them: 'Bé giỏi lắm! Mình ôn thêm rồi thử lại nhé.',
  am_ch: 'chờ',
  lat_the: 'Bé lật hai thẻ cùng một chữ nhé.',
  hoa_thuong: 'Bé nối chữ hoa với chữ thường giống nhau nhé.',
  chu_khac: 'Bé tìm chữ khác các bạn nhé.',
  xep_chu: 'Bé chạm vào chữ để xếp thành từ nhé.',
  tau_chu: 'Toa tàu nào còn thiếu chữ? Bé chọn nhé.',
  dem_tieng: 'Bé nghe rồi đếm xem có mấy tiếng nhé.',
  gio_dau: 'Bé bỏ chữ vào giỏ có dấu giống nhau nhé.',
  chu_tron: 'Bé tìm chữ này trốn trong từ nhé.',
  ban_bong: 'Bé chạm vào quả bóng cùng chữ để bắn nhé.',
};
const PROMPTS = Object.fromEntries(Object.entries(PROMPT_TEXT).map(([k, t]) => [k, { file: V + '07_huong_dan/' + k + '.mp3', text: t, missingSlot: true }]));

/* ----- Sưu tập thú ----- */
const STICKERS = ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🦆', '🦉', '🐴', '🦄', '🐝', '🐞', '🦋', '🐢', '🐙', '🦀', '🐠', '🐬', '🐳', '🦒', '🐘'];
const STARS_PER_STICKER = 8;
const PROFILE_ANIMALS = ['🐰', '🐱', '🐶', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐵', '🐧'];

/* ----- 6 chặng ----- */
const STAGES = [
  { n: 1, title: 'Làm quen chữ', icon: '🔤', color: '#ff8a00' },
  { n: 2, title: 'Tập viết', icon: '✏️', color: '#2a9d8f' },
  { n: 3, title: 'Dấu thanh', icon: 'tone', color: '#e76f51' },
  { n: 4, title: 'Ghép vần', icon: '🧩', color: '#6a4c93' },
  { n: 5, title: 'Đọc từ ngắn', icon: '📖', color: '#1982c4' },
  { n: 6, title: 'Ôn và kiểm tra', icon: '🏆', color: '#d1495b' },
];

const GAMES = [
  { id: 'listen', title: 'Nghe chọn chữ', icon: '🎧' },
  { id: 'match', title: 'Nối chữ với hình', icon: '🔗' },
  { id: 'first', title: 'Tìm chữ đầu của từ', icon: '🔍' },
  { id: 'fill', title: 'Điền chữ còn thiếu', icon: '🧩' },
  { id: 'bubble', title: 'Bắt bóng chữ', icon: '🎈' },
  { id: 'memory', title: 'Lật thẻ tìm đôi', icon: '🃏' },
  { id: 'case', title: 'Nối chữ hoa – chữ thường', icon: '🔠' },
  { id: 'odd', title: 'Tìm chữ khác', icon: '👀' },
  { id: 'spell', title: 'Xếp chữ thành từ', icon: '🔤' },
  { id: 'train', title: 'Đoàn tàu chữ cái', icon: '🚂' },
  { id: 'count', title: 'Vỗ tay đếm tiếng', icon: '👏' },
  { id: 'basket', title: 'Giỏ dấu thanh', icon: '🧺' },
  { id: 'hide', title: 'Chữ trốn trong từ', icon: '🕵️' },
  { id: 'shoot', title: 'Bắn bóng chữ', icon: '🎯' },
];

// Từ 1 và 2 tiếng (ghép từ các tiếng đã thu) – trò "Vỗ tay đếm tiếng", "Chữ trốn trong từ"
const COUNT_WORDS = [
  ['cá', '🐟'], ['gà', '🐔'], ['ong', '🐝'], ['dê', '🐐'], ['rùa', '🐢'], ['ếch', '🐸'], ['gấu', '🐻'], ['táo', '🍎'],
  ['cam', '🍊'], ['xe', '🚲'], ['hoa', '🌸'], ['sao', '⭐'], ['mèo', '🐱'], ['bóng', '⚽'],
  ['con cá', '🐟'], ['con gà', '🐔'], ['con ong', '🐝'], ['con dê', '🐐'], ['con rùa', '🐢'], ['con ếch', '🐸'], ['con gấu', '🐻'],
  ['quả táo', '🍎'], ['quả cam', '🍊'], ['con mèo', '🐱'], ['ô tô', '🚗'], ['quả bóng', '⚽'], ['cái ly', '🥛'],
].map(([word, emoji]) => ({ word, emoji, sylls: word.split(' ') }));

// Cặp chữ dễ nhầm về mặt chữ – dùng cho trò "Tìm chữ khác"
const VISUAL_PAIRS = [['b', 'd'], ['p', 'q'], ['d', 'đ'], ['a', 'ă'], ['ă', 'â'], ['a', 'o'], ['o', 'ô'], ['ô', 'ơ'], ['e', 'ê'], ['c', 'e'],
  ['u', 'ư'], ['n', 'u'], ['n', 'm'], ['h', 'n'], ['h', 'k'], ['i', 'l'], ['v', 'y'], ['g', 'q'], ['b', 'h'], ['t', 'l'], ['x', 'v'], ['r', 'n'], ['s', 'c'], ['i', 'y']];

// Từ không dấu thanh, đã có giọng thu – dùng cho trò "Xếp chữ thành từ"
const SPELL_WORDS = [
  ['ba', '👨'], ['ca', '☕'], ['cam', '🍊'], ['em', '👧'], ['ong', '🐝'], ['bi', '🎱'], ['pin', '🔋'],
  ['sao', '⭐'], ['xe', '🚲'], ['bơ', '🥑'], ['nơ', '🎀'], ['dê', '🐐'], ['hoa', '🌸'], ['cha', '👨‍👧'],
].map(([word, emoji]) => ({ word, emoji, audio: SYLL[word] })).filter(w => w.audio);

/* ----- Gợi ý chơi cùng (ba mẹ hỏi bé ngoài đời) ----- */
const PLAY_TOGETHER = {
  1: ['Con thấy chữ b ở đâu trong nhà mình?', 'Tên con bắt đầu bằng chữ gì? Con chỉ chữ đó trên lịch nhé.', 'Cái gì trong nhà tròn như chữ o?'],
  2: ['Con viết chữ a lên lưng ba/mẹ bằng ngón tay, ba/mẹ đoán xem là chữ gì.', 'Con dùng que vẽ một chữ lên cát hoặc đất nhé.', 'Con xếp hạt đậu thành chữ o, chữ c nhé.'],
  3: ['Ba/mẹ nói "ma, mà, má", con giơ tay vẽ dấu theo tiếng nghe được.', 'Khi con gọi "má", tiếng đó có dấu gì?', 'Con tìm trên bao bì một chữ có dấu sắc.'],
  4: ['Ba/mẹ nói "bờ – a", con ghép thành tiếng gì?', 'Con nghĩ thêm một tiếng bắt đầu bằng "c" nhé.', 'Con đánh vần tên món ăn con thích nhé.'],
  5: ['Đi chợ, con tìm chữ "cá" trên bảng hiệu nhé.', 'Con chỉ vào đồ vật và nói tên: ô, xe, lá.', 'Con đọc cho ba/mẹ nghe một từ con thích.'],
  6: ['Con dạy lại ba/mẹ một chữ con mới học.', 'Đố vui: ba/mẹ đọc âm, con chỉ chữ trên lịch hoặc sách.', 'Chữ nào con thích nhất? Vì sao?'],
};

function allVoiceFiles() {
  const s = new Set();
  LETTERS.forEach(l => { s.add(l.am); s.add(l.ten); s.add(l.wordAudio); });
  TONES.forEach(t => { s.add(t.file); s.add(t.sample); });
  VANS.forEach(v => s.add(v.file));
  PRAISE.forEach(f => s.add(f));
  Object.values(NHAC).forEach(f => s.add(f));
  return [...s];
}
function optionalVoiceFiles() {
  const s = new Set(Object.values(PROMPTS).map(p => p.file));
  READ_WORDS.forEach(w => w.sylls.forEach(x => { const it = syllItem(x); if (typeof it !== 'string') s.add(it.file); }));
  return [...s];
}
