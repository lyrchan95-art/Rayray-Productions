/* 貓步時光 — 遊戲邏輯 */
{
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const view = $('#view'), app = $('#app'), KEY = 'maobu-shiguang-v1';
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const pick = a => a[Math.floor(Math.random() * a.length)];

/* 圖像：角色出自作者的設定圖，場景為水彩素材 */
const src = k => `assets/${k}.webp`;
const pic = (k, c = '', alt = '') => `<img src="${src(k)}"${c ? ` class="${c}"` : ''} alt="${alt}">`;
const icon = k => pic('i-' + k);
const room = () => { const h = new Date().getHours(); return 'scene-room' + (h >= 18 || h < 6 ? 'night' : h >= 16 ? 'dusk' : 'day'); };
new Image().src = src('family');

/* ───── 五個時代 ───── */
const N = { lotus: '蓮花燈', hubing: '胡餅', grape: '葡萄', osman: '桂花糕', kite: '蝶風箏', matcha: '抹茶', dango: '糰子', sakuramochi: '櫻餅', senbei: '煎餅', fan: '摺扇', ticket: '車票', paper: '早報', watch: '懷錶', suitcase: '皮箱', anpan: '紅豆包', lolly: '棒棒糖', konpeito: '金平糖', ramune: '彈珠水', top: '陀螺', popsicle: '冰棒', starjar: '星星罐', moon: '月亮糖', scope: '望遠鏡', rocket: '小火箭', planet: '行星球' };
const ERA = [
  { id: 'changan', name: '長安燈市', year: '唐．天寶元年', items: ['lotus', 'hubing', 'grape', 'osman', 'kite'], goal: 3, wide: [30, 27], tall: [27, 25],
    desc: '上元夜不宵禁，整座城都醒著。燈謎攤主人看燈去了，攤子暫時交給你。',
    story: '外婆在燈下寫道：「我在長安弄丟了一只鈴鐺，被一隻小黃狗叼走了。」墨跡旁邊有個小小的掌印。棉花低頭看看自己的鈴鐺，假裝沒事。' },
  { id: 'edo', name: '江戶茶屋', year: '江戶．享保年間', items: ['matcha', 'dango', 'sakuramochi', 'senbei', 'fan'], goal: 5, wide: [54, 24], tall: [73, 21],
    desc: '櫻花落進茶碗也不撈，這是店裡的規矩。遠處的山今天心情很好，露出了整張臉。',
    story: '帳本裡夾著一張賒帳單：「抹茶三碗，天外來的姑娘，說下個時代再付。」落款日期是三百年前，字跡卻是外婆的。' },
  { id: 'tram', name: '黃昏電車站', year: '大正十四年', items: ['ticket', 'paper', 'watch', 'suitcase', 'anpan'], goal: 6, wide: [27, 68], tall: [27, 43],
    desc: '站前的大鐘永遠慢三分鐘，因為站長想多等一個人。末班電車快來了。',
    story: '失物招領處留著一只皮箱，標籤寫著「給拿手帳的女孩」。裡面只有一張單程車票，目的地欄印著一顆星星。' },
  { id: 'showa', name: '海邊柑仔店', year: '昭和三十九年夏', items: ['lolly', 'konpeito', 'ramune', 'top', 'popsicle'], goal: 7, wide: [52, 72], tall: [73, 41],
    desc: '蟬叫得比收音機還大聲。五塊錢可以買到一整個下午，冰棒中獎再送一枝。',
    story: '冰棒棍上印著「再來一個夏天」。店門口的量身高刻痕裡，最矮的那條旁邊寫著外婆的小名，和一隻狗的身高。' },
  { id: 'star', name: '星海天文台', year: '2199 年．冬至', items: ['starjar', 'moon', 'scope', 'rocket', 'planet'], goal: 8, wide: [41, 47], tall: [50, 59],
    desc: '這裡是地圖的邊界。望遠鏡看出去的不是星星，是每一個曾經亮著燈的夜晚。',
    story: '望遠鏡的另一頭，有個年輕女孩牽著小黃狗，在長安的燈下朝這裡揮手。手帳翻到最後一頁，仍是空白的，只有一行小字：「接下來，換妳寫。」' }
];
const FOOD = { fish: ['鮮魚', 40, 22, 14], milk: ['鮮奶', 25, 14, 8], can: ['鮮魚罐頭', 70, 38, 26], cake: ['狗狗蛋糕', 110, 48, 46], pudding: ['地瓜布丁', 90, 40, 38] };
const DECOR = { rug: ['掌印地毯', 180], chime: ['玻璃風鈴', 240], plant: ['大盆栽', 320], lamp: ['紙燈籠', 420], tower: ['貓跳台', 600] };

const NAME = k => N[k] || (FOOD[k] || DECOR[k])[0];

/* ───── 存檔（sh：已收到明信片的人物編號） ───── */
const fresh = () => ({ coins: 120, xp: 0, served: 0, food: { fish: 2, milk: 1 }, decor: [], era: {}, full: 60, last: Date.now(), work: 0, seen: false, sound: true, sel: 'changan', pack: ['milk'], known: [], best: {} });
let S = fresh();
const E_ = id => S.era[id] || (S.era[id] = { n: 0, sh: [], done: false });
const save = () => { S.last = S.last || Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const eraI = id => ERA.findIndex(e => e.id === id), eraOf = id => ERA[eraI(id)];
const open = i => i === 0 || E_(ERA[i - 1].id).n >= ERA[i - 1].goal;
const pct = e => { const s = E_(e.id); return Math.round(Math.min(1, s.n / e.goal) * 40 + s.sh.length * 20); };
const lvl = () => { let l = 1, x = S.xp; while (x >= 60 + l * 40) { x -= 60 + l * 40; l++; } return { l, x, need: 60 + l * 40 }; };
const ownable = k => FOOD[k] ? S.food[k] > 0 : DECOR[k] ? S.decor.includes(k) : ERA.some((e, i) => open(i) && e.items.includes(k));
const cardN = () => ERA.reduce((a, e) => a + E_(e.id).sh.length, 0);
const hunger = () => { const d = Math.floor((Date.now() - S.last) / 240000); if (d > 0) { S.full = clamp(S.full - d, 0, 100); S.last += d * 240000; } };
function gainXp(n) { const a = lvl().l; S.xp += n; const b = lvl().l; if (b > a) { S.coins += b * 20; toast(`棉花升到 ${b} 級，撿回 ${b * 20} 貓幣。`); snd('up'); } }

/* ───── 聲音：首次點擊後才啟動 ───── */
let AC, master, loop;
function note(f, t, d = .5, v = .12, type = 'triangle') { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .05); }
const hz = m => 440 * 2 ** ((m - 69) / 12);
function startAudio() {
  if (AC || !S.sound) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = .55; master.connect(AC.destination);
    const pent = [0, 2, 4, 7, 9], bass = [48, 45, 41, 43]; let bar = 0;
    const play = () => { if (document.hidden || AC.state !== 'running') return; const t = AC.currentTime + .06, r = bass[bar % 4]; note(hz(r), t, 2.2, .07, 'sine'); note(hz(r + 7), t + .9, 1.6, .045, 'sine'); for (let i = 0; i < 6; i++) if (Math.random() > .32) note(hz(72 + pick(pent) + (Math.random() > .75 ? 12 : 0)), t + i * .45, 1.1, .035); bar++; };
    play(); loop = setInterval(play, 2700);
  } catch (e) { AC = null; }
}
function snd(k) {
  if (!AC || !S.sound) return; const t = AC.currentTime;
  const q = { tap: [[76, 0]], ok: [[79, 0], [84, .07]], bad: [[52, 0], [49, .09]], done: [[72, 0], [76, .08], [79, .16], [84, .24]], shard: [[84, 0], [88, .06], [91, .12], [96, .18]], buy: [[88, 0], [93, .08]], up: [[72, 0], [79, .1], [84, .2], [91, .3]] }[k] || [];
  q.forEach(([m, d]) => note(hz(m), t + d, .35, .11, k === 'bad' ? 'sine' : 'triangle'));
  if (k === 'woof') [0, .17].forEach(d => { const o = AC.createOscillator(), v = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 1300; o.frequency.setValueAtTime(620, t + d); o.frequency.exponentialRampToValueAtTime(260, t + d + .1); v.gain.setValueAtTime(0, t + d); v.gain.linearRampToValueAtTime(.16, t + d + .012); v.gain.exponentialRampToValueAtTime(.001, t + d + .13); o.connect(f).connect(v).connect(master); o.start(t + d); o.stop(t + d + .16); });
}
function drawSound() { const b = $('#sound'); b.textContent = S.sound ? '音樂開' : '音樂關'; b.setAttribute('aria-pressed', S.sound); }
$('#sound').onclick = () => { S.sound = !S.sound; if (S.sound) { if (AC) AC.resume(); else startAudio(); } else if (AC) AC.suspend(); drawSound(); save(); };

/* ───── 外框 ───── */
const CARDI = '<svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 1.500h22v15H1zM12 4v10M3.500 6h6M3.500 9h6M3.500 12h4"/><path fill="#dfc49c" d="M15.500 4.500h4.500v5h-4.500z"/></svg>';
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3400); }
const NAVI = { map: '旅程', home: '家園', shop: '貓店', book: '手帳' };
const workReady = () => S.work && Date.now() >= S.work;
function chrome() {
  $('#coins').innerHTML = icon('coin') + S.coins; $('#shards').innerHTML = CARDI + cardN() + '/15';
  $$('#nav button').forEach(b => { const v = b.dataset.v; v === cur ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.classList.toggle('dot', v === 'home' && cur !== 'home' && (S.full < 30 || !!workReady())); });
}
$('#nav').innerHTML = Object.entries(NAVI).map(([k, n]) => `<button data-v="${k}"><span>${n}</span></button>`).join('');
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) { snd('tap'); go(b.dataset.v); } };
let cur = 'title', stop = null;
function go(v, arg) {
  if (stop) { stop(); stop = null; }
  cur = v; app.dataset.view = v; $('#top').hidden = v === 'title'; $('#nav').hidden = ['title', 'play', 'fin'].includes(v); if (v === 'fin') $('#top').hidden = true;
  hunger(); closeModal(); $('#toast').classList.remove('show');
  $('#head').textContent = v === 'play' ? eraOf(arg).name : NAVI[v] || '';
  const im = { play: 'scene-' + arg, map: 'wash', home: room() }[v]; $('#bg').hidden = !im; if (im) $('#bg').src = src(im);
  VIEW[v](arg); chrome(); save();
}
function modal(html, on) { const m = $('#modal'); $('#toast').classList.remove('show'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const b = $('.btn', m); if (b) { b.focus({ preventScroll: true }); b.onclick = () => { snd('tap'); closeModal(); on && on(); }; } }
function ask(html, opts) { modal(html + `<div class="opts">${opts.map(([t], i) => `<button class="${i ? 'alt' : 'btn'}">${t}</button>`).join('')}</div>`); $$('.opts button', $('#modal')).forEach((b, i) => b.onclick = () => { snd('tap'); closeModal(); opts[i][1](); }); }
/* 明信片：拿到之前只看得見輪廓和一句提示 */
function card(id, i, big) { const p = PEOPLE[id][i], on = E_(id).sh.includes(i), kn = (S.known || []).includes(id + i); return `<div class="pcard ${on ? '' : 'no'} ${big ? 'big' : ''}">${pic('scene-' + id, 'sc')}${pic(`g-${id}-${i}-${on ? 'happy' : 'smile'}`, 'pp')}${on ? pic('i-' + p.want, 'it') : ''}<span class="stp">${on ? pic('isle-' + id) : ''}</span></div>`; }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }

/* ───── 出發前：口袋裡帶三樣別的時代的東西 ───── */
function packUp(id) {
  const e = eraOf(id), all = [...ERA.filter((x, i) => open(i) && x.id !== id).flatMap(x => x.items), ...Object.keys(FOOD), ...Object.keys(DECOR)].filter(ownable); let sel = (S.pack || []).filter(k => all.includes(k)).slice(0, 3);
  const start = () => { S.pack = sel; closeModal(); snd('done'); go('play', id); }; if (all.length < 4) { sel = all; return start(); }
  const wait_ = PEOPLE[id].filter((p, i) => !E_(id).sh.includes(i) && (S.known || []).includes(id + i));
  modal(`<h2>口袋裡帶什麼</h2><p>挑三樣${e.name}沒有的東西。</p>${wait_.length ? `<ul class="memo">${wait_.map(p => `<li><b>${p.name}</b>${p.hint}</li>`).join('')}</ul>` : ''}<div class="packs">${all.map(k => `<button data-k="${k}">${icon(k)}<span>${NAME(k)}</span></button>`).join('')}</div><div class="opts"><button class="btn" id="off"></button><button class="alt" id="nah">再想想</button></div>`);
  const draw = () => { $$('.packs button').forEach(b => b.setAttribute('aria-pressed', sel.includes(b.dataset.k))); $('#off').textContent = `出發，帶 ${sel.length}/3 樣`; }; draw();
  $('.packs').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; const k = b.dataset.k; snd('tap'); sel = sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k].slice(-3); draw(); }; $('#off').onclick = start; $('#nah').onclick = () => { snd('tap'); closeModal(); };
}

/* ───── 畫面 ───── */
const VIEW = {
  title() {
    view.innerHTML = `<div class="title">${pic('family', 'fam', '姐姐、妹妹和小狗棉花在貓店門口')}<div class="logo"><h1>貓步時光</h1><div><p>${S.seen ? '手帳還停在你上次闔上的那一頁。棉花在門口等你。' : '外婆留下一本手帳。棉花的鈴鐺一響，畫裡的地方就會打開。'}</p><button class="btn" id="start">${S.seen ? '繼續旅程' : '翻開手帳'}</button></div></div></div>`;
    $('#start').onclick = () => { startAudio(); snd('woof'); const first = !S.seen; S.seen = true; go('map'); toast(first ? '叮鈴。手帳自己翻到了第一頁：長安。' : healed ? `手帳有 ${healed} 頁的字浮出來了。` : '歡迎回來。'); healed = 0; };
  },

  map() {
    const e = eraOf(S.sel), i = eraI(S.sel), s = E_(e.id), ok = open(i);
    const total = Math.round(ERA.reduce((a, x) => a + pct(x), 0) / 5);
    view.innerHTML = `<div class="map"><svg class="paws" aria-hidden="true"></svg>${pic('back', 'girlb')}${ERA.map((x, k) => { const p = pct(x), o = open(k); return `<button class="node ${o ? '' : 'lock'} ${x.id === S.sel ? 'on' : ''}" data-e="${x.id}" aria-label="${x.name}，${o ? '完成 ' + p + '%' : '未到達'}">${pic('isle-' + x.id)}${x.id && E_(x.id).sh.length ? `<span class="gf">${E_(x.id).sh.map(j => icon(PEOPLE[x.id][j].want)).join('')}</span>` : ''}<span class="plate"><span class="nm">${x.name}</span><span class="pc">${o ? p >= 100 ? '走完了' : p + '%' : '未到達'}</span></span></button>`; }).join('')}
    <div class="total"><b>${total}%</b>總探索度</div>
    <section class="card">${pic('roof-' + e.id, 'roof')}<h2>${e.name}</h2><p class="yr">${e.year}</p><p>${ok ? e.desc : `霧還沒散。先在「${ERA[i - 1].name}」接待 ${ERA[i - 1].goal} 位旅客，路就會出現。`}</p>
      <ul class="tasks"><li class="${s.n >= e.goal ? 'ok' : ''}">接待旅客<b>${Math.min(s.n, e.goal)}/${e.goal}</b></li><li class="${s.sh.length > 2 ? 'ok' : ''}">明信片<b>${s.sh.length}/3</b></li></ul>
      <div class="wares">${e.items.map(icon).join('')}</div><button class="btn" id="goEra" ${ok ? '' : 'disabled'}>${ok ? '出發' : '尚未開放'}</button></section></div>`;
    const lay = () => {
      const W = view.clientWidth, H = view.clientHeight, m = W <= H; const card = $('.card').getBoundingClientRect();
      const x0 = m ? 0 : H < 521 ? 84 : 120, x1 = m ? W : card.left - 6, y0 = m ? 52 : H < 521 ? 6 : 30, y1 = m ? card.top - 30 : H - 24;
      const w = m ? Math.min(W * .4, (y1 - y0) * .34) : Math.min((x1 - x0) * .32, H * .33);
      const pts = ERA.map(x => { const [a, b] = m ? x.tall : x.wide; return m ? [x0 + a / 100 * (x1 - x0), y0 + ((b - 21) / 38 * .66 + .17) * (y1 - y0)] : [x0 + ((a - 27) / 27 * .62 + .2) * (x1 - x0), y0 + ((b - 24) / 48 * .64 + .17) * (y1 - y0)]; });
      if (!m) { /* 刻意不對稱，左下留給看地圖的妹妹 */ const f = [[.24, .22], [.66, .17], [.44, .53], [.84, .5], [.68, .83]]; f.forEach(([a, b], k) => pts[k] = [x0 + a * (x1 - x0), y0 + b * (y1 - y0)]); }
      $$('.node').forEach((n, k) => { n.style.cssText = `left:${pts[k][0]}px;top:${pts[k][1]}px;--w:${w}px;z-index:${Math.round(pts[k][1])}`; });
      $('.card').style.zIndex = 2000; $('.total').style.zIndex = 1500; $('.total').style.top = m ? card.top - 72 + 'px' : '';
      const P2 = []; for (let k = 0; k < 4; k++) { const [ax, ay] = pts[k], [bx, by] = pts[k + 1], cx = (ax + bx) / 2 + (by - ay) * .22, cy = (ay + by) / 2 - (bx - ax) * .16, n = Math.max(4, Math.round(Math.hypot(bx - ax, by - ay) / 34)); for (let j = 1; j < n; j++) { const t = .17 + .62 * j / n, x = (1 - t) ** 2 * ax + 2 * t * (1 - t) * cx + t * t * bx, y = (1 - t) ** 2 * ay + 2 * t * (1 - t) * cy + t * t * by, dx = 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx), dy = 2 * (1 - t) * (cy - ay) + 2 * t * (by - cy), r = Math.atan2(dy, dx) * 57.3 + 90; P2.push(`<g transform="translate(${x + (j % 2 ? 5 : -5) * Math.cos((r) / 57.3)},${y + (j % 2 ? 5 : -5) * Math.sin(r / 57.3)}) rotate(${r}) scale(.8)" fill="${'#2b3c66" opacity="' + (open(k + 1) ? .8 : .22)}"><ellipse cy="3" rx="5.500" ry="4.500"/><circle cx="-6" cy="-3" r="2.200"/><circle cx="-2.200" cy="-6.500" r="2.200"/><circle cx="2.200" cy="-6.500" r="2.200"/><circle cx="6" cy="-3" r="2.200"/></g>`); } }
      $('.paws').innerHTML = P2.join('');
    };
    lay(); const ro = new ResizeObserver(lay); ro.observe(view); stop = () => ro.disconnect();
    $$('.node').forEach(n => n.onclick = () => { if (S.sel === n.dataset.e) return; S.sel = n.dataset.e; snd('tap'); go('map'); });
    $('#goEra').onclick = () => { snd('tap'); packUp(S.sel); };
  },

  play(id) {
    const e = eraOf(id), ei = eraI(id), st = E_(id), folk = PEOPLE[id], L0 = lvl().l, first = !S.served, BASE = 4, MAX = 7;
    let k = -1, res = [], jar = 0, q = null, live = false, dead = false, lastG = -1, sniff = 3, off = null, notes = []; const tm = new Set(), told = new Set(), lied = new Set(), quizzed = new Set(), played = new Set(), had = new Set();
    let bag = (S.pack || []).filter(n => ownable(n));
    const wait = (f, ms) => { const t = setTimeout(() => { tm.delete(t); if (!dead) f(); }, ms); tm.add(t); };
    const gifts = st.sh.map(i => folk[i].want);
    view.innerHTML = `<div class="play"><div class="stall"><i class="post" style="left:6px"></i><i class="post" style="right:6px"></i>${pic('roof-' + id, 'roof')}
      <div class="stage"><div class="gifts" aria-hidden="true">${gifts.map(icon).join('')}</div><div class="who in"></div><button class="pdog" aria-label="問棉花">${pic('sit')}<span></span></button></div>
      <div class="talk" hidden><h2></h2><p aria-live="polite"></p><small></small></div>
      <div class="counter"><div class="hud"><button class="leave" id="leave">收攤</button><div class="pips" aria-label="今晚的客人">${'<i></i>'.repeat(BASE)}</div><span id="earn">小費 0</span></div><div class="desk"></div></div></div>${pic('girlbook', 'helper')}</div>`;
    const face = (i, m) => pic(`g-${id}-${i}-${m}`); for (let i = 0; i < 3; i++) new Image().src = src(`g-${id}-${i}-happy`);
    const who = $('.who'), stage = $('.stage'), talk = $('.talk'), desk = $('.desk'), dog = $('.pdog');
    const say = (t, tag) => { $('p', talk).textContent = t; if (tag !== undefined) $('small', talk).textContent = tag; talk.hidden = false; };
    const pop = t => { const p = document.createElement('div'); p.className = 'pop'; p.textContent = t; stage.append(p); setTimeout(() => p.remove(), 1000); };
    const nose = () => { $('span', dog).textContent = `問棉花 ${sniff}`; dog.classList.toggle('dry', !sniff); };
    const tip = n => { jar += n; $('#earn').textContent = `小費 ${jar}`; };
    nose();

    /* 櫃台：五樣當地的東西，加上口袋裡從別的時代帶來的 */
    function tray(extra = '') {
      desk.innerHTML = `<div class="tray">${e.items.map((n, i) => `<button data-k="${n}" aria-label="${N[n]}，按鍵 ${i + 1}">${icon(n)}<span>${N[n]}</span></button>`).join('')}</div><div class="bag"><b>口袋</b>${bag.map((n, i) => `<button data-k="${n}" aria-label="口袋裡的${NAME(n)}，按鍵 ${i + 6}">${icon(n)}<span>${NAME(n)}</span></button>`).join('') || '<em>空的</em>'}${extra}</div>`;
      $$('button[data-k]', desk).forEach(b => b.onclick = () => give(b.dataset.k, b)); const s = $('#skip'); if (s) s.onclick = () => { if (live) { live = false; snd('tap'); say('沒關係，我改天再來。', '記在手帳裡了'); part('mid'); } };
    }
    const flyTo = (n, b) => { const a = b.getBoundingClientRect(), z = who.getBoundingClientRect(), f = document.createElement('div'); f.className = 'fly'; f.innerHTML = icon(n); f.style.cssText = `left:${a.left + a.width / 2 - 28}px;top:${a.top}px`; document.body.append(f); const an = f.animate ? f.animate([{ transform: 'none' }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height * .7 - a.top}px) scale(.6)`, opacity: .4 }], { duration: 330, easing: 'ease-in' }) : null; an ? an.onfinish = () => f.remove() : f.remove(); };
    const useUp = n => { if (FOOD[n]) { S.food[n]--; if (!S.food[n]) { bag = bag.filter(x => x !== n); S.pack = S.pack.filter(x => x !== n); } } };

    /* 今晚誰來、來做什麼：同一種事不會連續發生 */
    function plan() {
      const open_ = [0, 1, 2].filter(i => !st.sh.includes(i) && !told.has(i)), can = open_.filter(i => bag.includes(folk[i].want));
      if (first && k < 4) return ['riddle', 'heart', 'game', 'wish'][k];
      const seen = notes[notes.length - 1], all = ['riddle', 'wish', 'liar']; if (!notes.includes('game')) all.push('game', 'game'); else if (k >= BASE && notes.filter(x => x === 'game').length < 2 && open(1)) all.push('game'); if (open_.length && !notes.includes('heart')) all.push('heart', 'heart', 'heart'); if (can.length) all.push('heart', 'heart', 'heart', 'heart');
      if (k === BASE - 1 && !notes.includes('game')) return 'game'; if (k === BASE - 2 && open_.length && !notes.includes('heart') && seen !== 'heart') return 'heart';
      return pick(all.filter(x => x !== seen));
    }
    function next() {
      k++; if (k >= MAX) return end(); off = null;
      const type = plan(); notes.push(type); const un = [0, 1, 2].filter(i => !st.sh.includes(i) && !told.has(i)), can = un.filter(i => bag.includes(folk[i].want));
      let g; if (type === 'heart') { const c = can.length ? can : un, d = c.filter(i => i !== lastG); g = pick(d.length ? d : c); } else if (first && !k) g = pick([0, 2]); else do g = pick([0, 1, 2]); while (g === lastG); lastG = g; q = { type, g, miss: 0 }; if (type === 'heart') told.add(g);
      who.className = 'who in'; who.innerHTML = face(g, 'smile'); void who.offsetWidth; who.className = 'who'; $('h2', talk).textContent = type === 'liar' ? '自稱本地人的客人' : folk[g].name; dog.hidden = type === 'game';
      ({ riddle, wish, liar, heart, game })[type](); if (type !== 'game') wait(() => { live = true; }, 380); snd('tap');
    }
    function riddle() { let n; do n = pick(e.items); while (quizzed.has(n) && quizzed.size < 5); quizzed.add(n); q.ok = [n]; tray(); say(pick(RIDDLE[n]), '燈謎：他要的是哪一樣？'); }
    function wish() {
      const hard = k >= BASE || ei > 1, n = pick(e.items), T = Object.keys(TRAIT), cs = []; let left = e.items.slice();
      while (left.length > 1 && cs.length < 3) { const cand = T.filter(t => !cs.some(c => c[0] === t)).map(t => [t, has(n, t), left.filter(x => has(x, t) === has(n, t)).length]).filter(c => c[2] < left.length); if (!cand.length) break; if (cs.length < (hard ? 1 : 0)) cand.sort((a, b) => b[2] - a[2]); else cand.sort((a, b) => (b[1] - a[1]) || a[2] - b[2]); const c = pick(cand.slice(0, 2)); cs.push(c); left = left.filter(x => has(x, c[0]) === c[1]); }
      const fit = x => cs.every(([t, y]) => has(x, t) === y); q.cs = cs; q.ok = [...e.items, ...bag].filter(fit); tray(); say(cs.map(([t, y]) => TRAIT[t][y ? 0 : 1]).join('。') + '。', '挑一樣合條件的。口袋裡的也算，小費加倍');
    }
    function liar() {
      const pool = LIAR[id].map((x, i) => i).filter(i => !lied.has(i)), i = pick(pool.length ? pool : [0, 1, 2]); lied.add(i); const L = LIAR[id][i]; q.why = L[3]; q.ok = [L[0]]; const s = L.slice(0, 3).sort(() => Math.random() - .5);
      say('我是本地人啊。怎麼這樣看我？', '他有一句話不屬於這個時代。哪一句？'); desk.innerHTML = `<div class="says">${s.map((x, j) => `<button data-i="${j}">「${x}」</button>`).join('')}</div>`;
      $$('.says button').forEach((b, j) => b.onclick = () => { if (!live) return; if (s[j] === L[0]) { live = false; b.classList.add('hit'); say(L[3], '被你抓到了，他是迷路的旅人'); who.innerHTML = face(q.g, 'happy'); part('ok', 26 + (q.miss ? 0 : 10)); } else miss(b, '這句是真的喔。'); });
    }
    function heart() { const p = folk[q.g], hold = bag.includes(p.want); q.ok = [p.want]; S.known = [...new Set([...(S.known || []), id + q.g])]; tray('<button id="skip">先記下來</button>'); say(p.worry, hold ? '心事：答案不在這個時代。看看口袋' : '心事：這個時代沒有他要的東西。先記下來，下次帶來'); save(); }
    function game() {
      desk.innerHTML = ''; const ids = ERA.filter((x, i) => open(i)).map(x => x.id), kind = !played.size && (first || Math.random() < .6 || ids.length < 2) ? id : pick(ids.filter(x => x !== id && !played.has(x))) || id, best = S.best = S.best || {}, lv = clamp(Math.floor((best['n' + kind] || 0) / 2), 0, 4);
      say(GAMES[kind].dare, `小遊戲：${GAMES[kind].name}`); desk.innerHTML = '<div class="says one"><button class="btn" id="dare">好，來玩</button><button id="nope">今天先不要</button></div>';
      $('#nope').onclick = () => { snd('tap'); part('mid'); }; $('#dare').onclick = () => { snd('tap'); played.add(kind); desk.innerHTML = ''; kill = runGame(kind, lv, $('.play'), snd, r => { wait(() => { kill && kill(); kill = null; best['n' + kind] = (best['n' + kind] || 0) + (r > 1); best[kind] = Math.max(best[kind] || 0, r); say(['手滑了吧。再練練。', '還行。謝謝你陪我。', '很會嘛。', '你是不是偷偷練過？'][r], `${GAMES[kind].name}：${['沒過', '一顆星', '兩顆星', '三顆星'][r]}`); if (r) who.innerHTML = face(q.g, 'happy'); part(r ? 'ok' : 'no', 12 + r * 16); }, 500); }); };
    }
    let kill = null;

    function miss(b, t) { b.disabled = true; b.classList.add('bad'); snd('bad'); if (++q.miss > 1) { live = false; say(q.type === 'riddle' ? `不對。答案是${N[q.ok[0]]}。` : q.type === 'liar' ? '你真的很容易相信人。' : '算了，我再逛逛。', ''); part('no'); } else say(`${t}`, '還有一次機會'); }
    function give(n, b) {
      if (!live || b.disabled) return;
      if (q.type === 'heart') {
        if (n !== folk[q.g].want) { snd('bad'); b.disabled = true; b.classList.add('bad'); if (++q.miss > 2) { live = false; say(`謝謝，不過都不太對。${folk[q.g].hint}`, '記在手帳裡了'); part('mid'); } else say(e.items.includes(n) ? '這個我們這裡到處都有。' : `${NAME(n)}？好特別。可是不是這個。`, '試試別的，或先記下來'); return; }
        live = false; flyTo(n, b); useUp(n); snd('shard'); who.innerHTML = face(q.g, 'happy'); say('……就是這個。', ''); st.sh.push(q.g); had.add(q.g); S.coins += 40; gainXp(20); st.n++; S.served++; res.push('ok'); pip('y'); chrome(); save(); wait(() => ask(`<div class="won">${card(id, q.g, true)}</div><h2>收到一張明信片</h2><p class="story">${folk[q.g].ripple}</p>`, [['夾進手帳', () => depart()]]), 1000); return;
      }
      if (q.ok.includes(n)) { live = false; flyTo(n, b); const far = bag.includes(n); useUp(far ? n : ''); who.innerHTML = face(q.g, 'happy'); say(far ? '這是哪裡來的東西？好，我不問。' : st.sh.includes(q.g) ? folk[q.g].after : folk[q.g].line, q.miss ? '' : '一次就猜中'); part('ok', (20 + ei * 4 + (q.miss ? 0 : 12)) * (far ? 2 : 1)); return; }
      const c = q.cs && q.cs.find(([t, y]) => has(n, t) !== y); miss(b, c ? TRAIT[c[0]][c[1] ? 2 : 3] + '。' : '嗯……不是這個。');
    }
    const pip = c => { const i = $$('.pips i')[k]; if (i) i.className = c; };
    function part(how, n = 0) {
      if (q.over) return; q.over = true; live = false; const no = $('#nope'); if (no) desk.innerHTML = ''; pip(how === 'ok' ? 'y' : how === 'no' ? 'n' : 'm'); res.push(how);
      if (how === 'ok') { st.n++; S.served++; gainXp(9); snd('done'); if (k >= BASE) { const up = Math.round(jar * .5); tip(up); pop(`小費 +${up}`); } else { tip(n); pop(`小費 +${n}`); } } else if (how === 'no') { snd('bad'); if (k >= BASE) { tip(-Math.floor(jar / 2)); pop('小費少了一半'); } }
      chrome(); save(); wait(depart, how === 'mid' ? 1500 : 2100);
    }
    function depart() {
      who.className = 'who out'; const last = res[res.length - 1];
      wait(() => { talk.hidden = true; desk.innerHTML = ''; if (k < BASE - 1) return next(); if (k >= MAX - 1 || (k >= BASE && last === 'no')) return end();
        ask(`${pic(k === BASE - 1 ? 'sit' : 'nap', 'pup')}<h2>${['燈還亮著', '又有腳步聲', '最後一盞燈'][k - BASE + 1]}</h2><p>小費罐裡有 <b>${jar}</b> 貓幣。再接一位：做對多五成，做錯少一半。</p>`, [['再開一盞燈', () => { $('.pips').insertAdjacentHTML('beforeend', '<i class="x"></i>'); next(); }], [`收攤，帶走 ${jar}`, end]]); }, 420);
    }
    dog.onclick = () => {
      snd('woof'); if (!live || !sniff || q.sniffed) return pop(!sniff ? '鼻子累了' : q && q.sniffed ? '汪' : '嗯？'); sniff--; q.sniffed = true; nose();
      if (q.type === 'heart') { $('small', talk).textContent = `棉花聞到了：${folk[q.g].hint}`; return; }
      const bs = q.type === 'liar' ? $$('.says button').filter(b => b.textContent !== `「${q.ok[0]}」`) : $$('.tray button').filter(b => !q.ok.includes(b.dataset.k)); bs.filter(b => !b.disabled).sort(() => Math.random() - .5).slice(0, q.type === 'liar' ? 1 : 2).forEach(b => { b.disabled = true; b.classList.add('nah'); }); pop('不是這些');
    };
    const key = ev => { const i = +ev.key - 1; if (!$('#modal').hidden || !live || !(i >= 0) || ev.repeat) return; const b = $$('.tray button,.bag button[data-k],.says button', desk)[i]; if (b) b.click(); }; addEventListener('keydown', key);
    $('#leave').onclick = () => { if (res.length) end(); else go('map'); };
    stop = () => { dead = true; if (kill) kill(); tm.forEach(clearTimeout); removeEventListener('keydown', key); };
    function end() {
      if (dead) return; stop(); stop = null; const ok = res.filter(x => x === 'ok').length; S.coins += jar;
      const page = st.n >= e.goal && !st.done, nxt = page && ei < 4; if (page) { st.done = true; gainXp(30); }
      chrome(); save(); snd('up'); const togo = folk.map((p, i) => [p, i]).filter(([p, i]) => !st.sh.includes(i) && (S.known || []).includes(id + i));
      ask(`${pic('stand', 'pup')}<h2>${ok === res.length ? '每位客人都滿意' : ok * 2 >= res.length ? '今天生意不錯' : '慢慢來就好'}</h2><div class="gain"><span>貓幣 +${jar}</span><span>客人 ${ok}/${res.length}</span>${had.size ? `<span>明信片 +${had.size}</span>` : ''}${lvl().l > L0 ? `<span>棉花升到 ${lvl().l} 級</span>` : ''}</div>${page ? `<p class="story">${e.story}</p>` : ''}${nxt ? `<p>霧散了。「${ERA[ei + 1].name}」出現在地圖上。</p>` : ''}${togo.length ? `<p>還在等的人：${togo.map(([p]) => `${p.name}（${p.hint}）`).join('')}</p>` : ''}`, [['回到地圖', () => { if (nxt) S.sel = ERA[ei + 1].id; go(cardN() === 15 && !S.fin ? 'fin' : 'map'); }]]);
    }
    wait(next, 350);
  },

  fin() { S.fin = true; save(); view.innerHTML = `<div class="title">${pic('family', 'fam', '姐姐、妹妹和小狗棉花')}<div class="logo"><h1>換妳寫了</h1><div><p>十五張明信片都到齊了。背面的字跡，一張比一張像妳的。棉花脖子上的鈴鐺，是長安弄丟的那一只。</p><button class="btn" id="start">闔上手帳</button></div></div></div>`; $('#start').onclick = () => { snd('woof'); go('book'); }; },

  shop(tab = 'food') {
    const goods = tab === 'food' ? FOOD : DECOR, d = new Date(), ks = Object.keys(FOOD), deal = ks[(d.getDate() + d.getMonth()) % ks.length];
    const price = k => k === deal ? Math.round(FOOD[k][1] * .8) : goods[k][1];
    view.innerHTML = `<div class="shop">${pic('store', 'store')}${pic('sis', 'sis', '姐姐端著馬克杯')}<div class="plank"></div>
    <div class="shelf"><div class="say"><img id="mien" src="${src(tab === 'food' ? 'h1' : 'h2')}" alt=""><p id="say">${S.full < 30 ? '棉花的肚子在叫，我在這裡都聽見了。' : tab === 'food' ? pick(['招牌寫貓店，店長是狗。別問。', '水剛燒開，要不要先坐一下？', '外婆以前總是買兩個布丁。']) : '擺在家裡，棉花會假裝沒興趣。'}</p></div>
    <div class="tabs" role="tablist"><button role="tab" data-t="food" aria-selected="${tab === 'food'}">點心</button><button role="tab" data-t="decor" aria-selected="${tab !== 'food'}">家園擺設</button><span>今天${FOOD[deal][0]}八折</span></div>
    <div class="goods">${Object.keys(goods).map(k => { const own = tab === 'food' ? S.food[k] || 0 : S.decor.includes(k), p = price(k); return `<button class="good" data-k="${k}" ${tab !== 'food' && own ? 'disabled' : ''}>${icon(k)}<span><strong>${goods[k][0]}</strong><small>${tab === 'food' ? `飽足 +${goods[k][2]}${own ? `，家裡有 ${own} 份` : ''}` : own ? '已經擺在家裡，也能放進口袋' : '擺在家裡，或帶去別的時代'}</small></span><span class="pr">${k === deal ? `<s>${FOOD[k][1]}</s>` : ''}${icon('coin')}${p}</span></button>`; }).join('')}</div></div></div>`;
    $$('.tabs button').forEach(b => b.onclick = () => { snd('tap'); VIEW.shop(b.dataset.t); });
    $('.goods').onclick = ev => { const b = ev.target.closest('.good'); if (!b || b.disabled) return; const k = b.dataset.k, p = price(k); if (S.coins < p) { snd('bad'); $('#say').textContent = `還差 ${p - S.coins} 貓幣。去攤子幫幫忙吧？`; $('#mien').src = src('h2'); return; } S.coins -= p; if (tab === 'food') S.food[k] = (S.food[k] || 0) + 1; else S.decor.push(k); snd('buy'); const y = $('.shop').scrollTop; save(); VIEW.shop(tab); $('.shop').scrollTop = y; $('#say').textContent = tab === 'food' ? `${goods[k][0]}包好了，棉花已經坐好了。` : `${goods[k][0]}送到家裡了。`; $('#mien').src = src('h3'); chrome(); $(`[data-k=${k}]`)?.focus({ preventScroll: true }); };
  },

  home() {
    const L = lvl(), away = S.work && Date.now() < S.work, back = workReady(); let extra = '', lead = null;
    if (back) { const c = 45 + L.l * 12; S.work = 0; S.coins += c; const L_ = ERA.flatMap((e, i) => open(i) ? PEOPLE[e.id].map((p, j) => [e, p, j]) : []).filter(([e, p, j]) => !E_(e.id).sh.includes(j)), f = L_.find(([e, p, j]) => !(S.known || []).includes(e.id + j) && ownable(p.want)) || L_.find(([e, p, j]) => !(S.known || []).includes(e.id + j)); extra = `棉花送完貨回來了，帶回 ${c} 貓幣。`; if (f) { S.known = [...(S.known || []), f[0].id + f[2]]; lead = f; } save(); }
    const lie = S.full < 25;
    view.innerHTML = `<div class="home">${S.decor.map(k => `<div class="decor d-${k}">${icon(k)}</div>`).join('')}<div class="level"><h2>棉花 ${L.l} 級</h2><span>經驗值 ${L.x}/${L.need}</span><div class="bar"><b style="width:${L.x / L.need * 100}%"></b></div></div>
    ${pic('girl', 'girlh', '妹妹抱著手帳')}${away ? `<div class="note">我去幫姐姐送貨。<br>還有 <b id="left"></b></div>` : `<button class="dog ${lie ? 'lie' : ''}" aria-label="摸摸棉花">${pic(lie ? 'nap' : 'sit')}</button>`}<div class="hearts"></div>
    <div class="care"><div class="stat"><span>飽足度 ${S.full}%</span><div class="bar"><b style="width:${S.full}%"></b></div></div><div class="row"><div class="food">${Object.keys(FOOD).map(k => `<button data-k="${k}" ${!away && S.food[k] ? '' : 'disabled'} aria-label="餵${FOOD[k][0]}，剩 ${S.food[k] || 0}">${icon(k)}<span>${S.food[k] || 0}</span></button>`).join('')}</div><button class="btn" id="work" ${away || S.full < 30 ? 'disabled' : ''}>${away ? '送貨中' : S.full < 30 ? '先餵飽' : '請牠送貨'}</button></div></div></div>`;
    const heart = () => { const x = document.createElement('i'); x.textContent = pick(['汪', '蹭', '尾巴搖個不停', '再摸一下']); $('.hearts').append(x); setTimeout(() => x.remove(), 1300); };
    const hc = $('.dog'); let mt; const pose = (k, ms) => { hc.classList.toggle('lie', k.startsWith('nap')); hc.innerHTML = pic(k); clearTimeout(mt); mt = setTimeout(() => { if (hc.isConnected) { hc.classList.toggle('lie', lie); hc.innerHTML = pic(lie ? 'nap' : 'sit'); } }, ms); };
    if (hc) hc.onclick = () => { snd('woof'); heart(); pose(lie ? 'nap2' : 'stand', 1600); };
    $('.food').onclick = ev => { const b = ev.target.closest('button'); if (!b || b.disabled) return; const k = b.dataset.k; if (S.full >= 100) { toast('棉花吃飽了，把碗推回來。'); return; } S.food[k]--; S.full = clamp(S.full + FOOD[k][2], 0, 100); S.last = Date.now(); snd('ok'); gainXp(FOOD[k][3]); save(); go('home'); snd('woof'); };
    $('#work').onclick = () => { S.full -= 20; S.work = Date.now() + 90000; snd('done'); go('home'); toast('棉花叼著籃子出門了，一分半後回來。'); };
    const iv = setInterval(() => { if (S.work) { const r = S.work - Date.now(); if (r <= 0) return go('home'); const m = Math.ceil(r / 1000), el = $('#left'); if (el) el.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; } }, 500);
    stop = () => { clearInterval(iv); clearTimeout(mt); }; if (extra) { toast(extra); snd('up'); } if (lead) ask(`${pic('stand', 'pup')}<h2>嘴裡叼著紙條</h2><p>${extra}</p><p class="story">${lead[0].name}的${lead[1].name}在找一樣東西。${lead[1].hint}</p>`, [['記下來', () => { }]]);
  },

  book() {
    const L = lvl();
    view.innerHTML = `<div class="book"><section class="me"><h2>妹妹</h2><dl><dt>棉花等級</dt><dd>${L.l}</dd><dt>接待旅客</dt><dd>${S.served}</dd><dt>明信片</dt><dd>${cardN()}/15</dd></dl>${pic('girlbook')}</section>
    <section class="leafs"><div class="pages" tabindex="0" aria-label="手帳內頁">${ERA.map((e, i) => { const n = E_(e.id).n, d = n >= e.goal; return `<article class="page ${d ? '' : 'no'}"><div class="shot"><img loading="lazy" src="${src('scene-' + e.id)}" alt="${d ? e.name : '尚未完成的畫頁'}"></div><h3>${open(i) ? e.name : '空白的一頁'}</h3>${open(i) ? `<div class="cards">${PEOPLE[e.id].map((p, j) => { const on = E_(e.id).sh.includes(j), kn = on || (S.known || []).includes(e.id + j); return `<button data-c="${e.id}" data-j="${j}">${card(e.id, j)}<span>${kn ? p.name : '還沒認識'}</span></button>`; }).join('')}</div>` : ''}<div class="in"><p>${d ? e.story : open(i) ? `再接待 ${e.goal - n} 位客人，外婆的字就會浮出來。` : `先完成「${ERA[i - 1].name}」，這一頁才翻得開。`}</p></div></article>`; }).join('')}</div><div class="turn"><button>上一頁</button><button>下一頁</button></div></section></div>`;
    $$('.cards button').forEach(b => b.onclick = () => { const id = b.dataset.c, j = +b.dataset.j, p = PEOPLE[id][j], on = E_(id).sh.includes(j), kn = (S.known || []).includes(id + j); snd('tap'); ask(`<div class="won">${card(id, j, true)}</div><h2>${on || kn ? p.name : '還沒認識的人'}</h2><p class="story">${on ? p.ripple : kn ? p.worry : '去擺攤，總會遇見的。'}</p>${!on && kn ? `<p>棉花的提示：${p.hint}</p>` : ''}`, [['闔上', () => { }]]); });
    const pg = $('.pages'), mv = d => pg.scrollBy({ left: d * (pg.clientWidth + 16), behavior: 'smooth' }); $$('.turn button').forEach((b, i) => b.onclick = () => { snd('tap'); mv(i ? 1 : -1); });
    pg.onkeydown = ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); mv(ev.key === 'ArrowRight' ? 1 : -1); } };
  }
};

setInterval(() => { if (cur !== 'title' && cur !== 'play') { hunger(); chrome(); } }, 5000);
document.addEventListener('visibilitychange', () => { if (AC && S.sound) document.hidden ? AC.suspend() : AC.resume(); });
let healed = 0;
const boot = d => { let o = d && d.S; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (o && typeof o === 'object') S = { ...fresh(), ...o }; if (eraI(S.sel) < 0) S.sel = 'changan'; ERA.forEach(e => { const s = E_(e.id); s.sh = (s.sh || []).filter(i => i < 3); if (s.n >= e.goal && !s.done) { s.done = true; healed++; } }); drawSound(); go(d && d.cur && !['play', 'fin'].includes(d.cur) ? d.cur : 'title'); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, cur }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
