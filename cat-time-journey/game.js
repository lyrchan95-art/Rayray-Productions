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
  { id: 'changan', name: '長安燈市', year: '唐．天寶元年', items: ['lotus', 'hubing', 'grape', 'osman', 'kite'], goal: 5, wide: [30, 27], tall: [27, 25],
    desc: '上元夜不宵禁，整座城都醒著。燈謎攤主人看燈去了，攤子暫時交給你。', shards: [[5, 16], [88, 60], [20, 74]],
    story: '外婆在燈下寫道：「我在長安弄丟了一只鈴鐺，被一隻小黃狗叼走了。」墨跡旁邊有個小小的掌印。棉花低頭看看自己的鈴鐺，假裝沒事。',
    lines: ['燈謎猜了三回都沒中……', '今晚的月亮好像燒餅。', '我從西市一路逛過來的。'] },
  { id: 'edo', name: '江戶茶屋', year: '江戶．享保年間', items: ['matcha', 'dango', 'sakuramochi', 'senbei', 'fan'], goal: 7, wide: [54, 24], tall: [73, 21],
    desc: '櫻花落進茶碗也不撈，這是店裡的規矩。遠處的山今天心情很好，露出了整張臉。', shards: [[90, 14], [7, 56], [80, 70]],
    story: '帳本裡夾著一張賒帳單：「抹茶三碗，天外來的姑娘，說下個時代再付。」落款日期是三百年前，字跡卻是外婆的。',
    lines: ['花瓣算不算今天的點心？', '走了兩里路，就為這一碗。', '這隻小黃狗，我五十年前見過。'] },
  { id: 'tram', name: '黃昏電車站', year: '大正十四年', items: ['ticket', 'paper', 'watch', 'suitcase', 'anpan'], goal: 8, wide: [27, 68], tall: [27, 43],
    desc: '站前的大鐘永遠慢三分鐘，因為站長想多等一個人。末班電車快來了。', shards: [[6, 30], [92, 40], [16, 82]],
    story: '失物招領處留著一只皮箱，標籤寫著「給拿手帳的女孩」。裡面只有一張單程車票，目的地欄印著一顆星星。',
    lines: ['這班車開往昨天嗎？', '麻煩快一點，我在等人。', '站長的鐘又慢了呢。'] },
  { id: 'showa', name: '海邊柑仔店', year: '昭和三十九年夏', items: ['lolly', 'konpeito', 'ramune', 'top', 'popsicle'], goal: 10, wide: [52, 72], tall: [73, 41],
    desc: '蟬叫得比收音機還大聲。五塊錢可以買到一整個下午，冰棒中獎再送一枝。', shards: [[90, 24], [8, 46], [72, 84]],
    story: '冰棒棍上印著「再來一個夏天」。店門口的量身高刻痕裡，最矮的那條旁邊寫著外婆的小名，和一隻狗的身高。',
    lines: ['冰棒快要融化了。', '海的那邊有太空船喔，真的。', '這顆彈珠裡面有天空。'] },
  { id: 'star', name: '星海天文台', year: '2199 年．冬至', items: ['starjar', 'moon', 'scope', 'rocket', 'planet'], goal: 12, wide: [41, 47], tall: [50, 59],
    desc: '這裡是地圖的邊界。望遠鏡看出去的不是星星，是每一個曾經亮著燈的夜晚。', shards: [[7, 20], [92, 52], [30, 80]],
    story: '望遠鏡的另一頭，有個年輕女孩牽著小黃狗，在長安的燈下朝這裡揮手。手帳翻到最後一頁，仍是空白的，只有一行小字：「接下來，換妳寫。」',
    lines: ['請給我一點點地球的味道。', '我的飛船停在紅燈前面。', '狗在無重力下，尾巴還搖得動嗎？'] }
];
const FOOD = { fish: ['鮮魚', 40, 22, 14], milk: ['鮮奶', 25, 14, 8], can: ['鮮魚罐頭', 70, 38, 26], cake: ['狗狗蛋糕', 110, 48, 46], pudding: ['地瓜布丁', 90, 40, 38] };
const DECOR = { rug: ['掌印地毯', 180], chime: ['玻璃風鈴', 240], plant: ['大盆栽', 320], lamp: ['紙燈籠', 420], tower: ['貓跳台', 600] };

/* ───── 存檔 ───── */
const fresh = () => ({ coins: 120, xp: 0, served: 0, food: { fish: 2, milk: 1 }, decor: [], era: {}, full: 60, last: Date.now(), work: 0, seen: false, sound: true, sel: 'changan' });
let S = fresh();
const E_ = id => S.era[id] || (S.era[id] = { n: 0, sh: [], done: false });
const save = () => { S.last = S.last || Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const eraI = id => ERA.findIndex(e => e.id === id), eraOf = id => ERA[eraI(id)];
const open = i => i === 0 || E_(ERA[i - 1].id).n >= ERA[i - 1].goal;
const pct = e => { const s = E_(e.id); return Math.round(Math.min(1, s.n / e.goal) * 70 + s.sh.length * 10); };
const lvl = () => { let l = 1, x = S.xp; while (x >= 60 + l * 40) { x -= 60 + l * 40; l++; } return { l, x, need: 60 + l * 40 }; };
const shardN = () => ERA.reduce((a, e) => a + E_(e.id).sh.length, 0);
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
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3400); }
const NAVI = { map: '旅程', home: '家園', shop: '貓店', book: '手帳' };
const workReady = () => S.work && Date.now() >= S.work;
function chrome() {
  $('#coins').innerHTML = icon('coin') + S.coins; $('#shards').innerHTML = icon('shard') + shardN() + '/15';
  $$('#nav button').forEach(b => { const v = b.dataset.v; v === cur ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); b.classList.toggle('dot', v === 'home' && cur !== 'home' && (S.full < 30 || !!workReady())); });
}
$('#nav').innerHTML = Object.entries(NAVI).map(([k, n]) => `<button data-v="${k}"><span>${n}</span></button>`).join('');
$('#nav').onclick = e => { const b = e.target.closest('button'); if (b) { snd('tap'); go(b.dataset.v); } };
let cur = 'title', stop = null;
function go(v, arg) {
  if (stop) { stop(); stop = null; }
  cur = v; app.dataset.view = v; $('#top').hidden = v === 'title'; $('#nav').hidden = v === 'title' || v === 'play';
  hunger(); closeModal(); $('#toast').classList.remove('show');
  $('#head').textContent = v === 'play' ? eraOf(arg).name : NAVI[v] || '';
  const im = { play: 'scene-' + arg, map: 'wash', home: room() }[v]; $('#bg').hidden = !im; if (im) $('#bg').src = src(im);
  VIEW[v](arg); chrome(); save();
}
function modal(html, on) { const m = $('#modal'); $('#toast').classList.remove('show'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const b = $('.btn', m); if (b) { b.focus({ preventScroll: true }); b.onclick = () => { snd('tap'); closeModal(); on && on(); }; } }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }

/* ───── 畫面 ───── */
const VIEW = {
  title() {
    view.innerHTML = `<div class="title">${pic('family', 'fam', '姐姐、妹妹和小狗棉花在貓店門口')}<div class="logo"><h1>貓步時光</h1><div><p>${S.seen ? '手帳還停在你上次闔上的那一頁。棉花在門口等你。' : '外婆留下一本手帳。棉花的鈴鐺一響，畫裡的地方就會打開。'}</p><button class="btn" id="start">${S.seen ? '繼續旅程' : '翻開手帳'}</button></div></div></div>`;
    $('#start').onclick = () => { startAudio(); snd('woof'); const first = !S.seen; S.seen = true; go('map'); toast(first ? '叮鈴。手帳自己翻到了第一頁：長安。' : '歡迎回來。'); };
  },

  map() {
    const e = eraOf(S.sel), i = eraI(S.sel), s = E_(e.id), ok = open(i);
    const total = Math.round(ERA.reduce((a, x) => a + pct(x), 0) / 5);
    view.innerHTML = `<div class="map"><svg class="paws" aria-hidden="true"></svg>${pic('back', 'girlb')}${ERA.map((x, k) => { const p = pct(x), o = open(k); return `<button class="node ${o ? '' : 'lock'} ${x.id === S.sel ? 'on' : ''}" data-e="${x.id}" aria-label="${x.name}，${o ? '完成 ' + p + '%' : '未到達'}">${pic('isle-' + x.id)}<span class="plate"><span class="nm">${x.name}</span><span class="pc">${o ? p >= 100 ? '走完了' : p + '%' : '未到達'}</span></span></button>`; }).join('')}
    <div class="total"><b>${total}%</b>總探索度</div>
    <section class="card">${pic('roof-' + e.id, 'roof')}<h2>${e.name}</h2><p class="yr">${e.year}</p><p>${ok ? e.desc : `霧還沒散。先在「${ERA[i - 1].name}」接待 ${ERA[i - 1].goal} 位旅客，路就會出現。`}</p>
      <ul class="tasks"><li class="${s.n >= e.goal ? 'ok' : ''}">接待旅客<b>${Math.min(s.n, e.goal)}/${e.goal}</b></li><li class="${s.sh.length > 2 ? 'ok' : ''}">時光碎片<b>${s.sh.length}/3</b></li></ul>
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
    $('#goEra').onclick = () => { snd('done'); go('play', S.sel); };
  },

  play(id) {
    const e = eraOf(id), ei = eraI(id), st = E_(id), SHIFT = 5;
    const L0 = lvl().l; let k = -1, res = [], earn = 0, combo = 0, order = [], got = [], pat = 1, dur = 0, live = false, dead = false, raf = 0, prev = 0, g = 0, lastG = -1, hidden = false, tHide = 0; const tm = new Set();
    const wait = (f, ms) => { const t = setTimeout(() => { tm.delete(t); if (!dead) f(); }, ms); tm.add(t); };
    view.innerHTML = `<div class="play"><div class="stall"><i class="post" style="left:6px"></i><i class="post" style="right:6px"></i>${pic('roof-' + id, 'roof')}
      <div class="stage"><div class="who in"></div><div class="order" hidden><div></div><small></small><div class="pat"><b></b></div></div><button class="pdog" aria-label="問棉花">${pic('sit')}</button></div>
      <div class="counter"><div class="hud"><button class="leave" id="leave">收攤</button><div class="pips" aria-label="今日旅客">${'<i></i>'.repeat(SHIFT)}</div><span id="earn">0 貓幣</span></div><div class="tray">${e.items.map((n, i) => `<button data-k="${n}" aria-label="${N[n]}，按鍵 ${i + 1}">${icon(n)}${N[n]}</button>`).join('')}</div></div></div>${pic('girlbook', 'helper')}</div>`;
    const face = (i, m) => pic(`g-${id}-${i}-${m}`); for (let i = 0; i < 3; i++) new Image().src = src(`g-${id}-${i}-happy`);
    const who = $('.who'), ord = $('.order'), stage = $('.stage'), pc = $('.pdog');
    e.shards.forEach(([x, y], i) => { if (st.sh.includes(i)) return; const b = document.createElement('button'); b.className = 'shard'; b.style.cssText = `left:calc(${x}% - 22px);top:calc(${y}% - 22px);animation-delay:${-i * .8}s`; b.setAttribute('aria-label', '時光碎片'); b.innerHTML = icon('shard'); b.onclick = () => { st.sh.push(i); S.coins += 15; snd('shard'); b.remove(); pop('時光碎片 +1'); gainXp(8); chrome(); save(); }; stage.append(b); });
    function pop(t) { const p = document.createElement('div'); p.className = 'pop'; p.textContent = t; stage.append(p); setTimeout(() => p.remove(), 1000); }
    function drawOrder() { $('div', ord).innerHTML = order.map((n, i) => hidden && !got[i] ? '<span class="q ic">？</span>' : `<span class="${got[i] ? 'got' : ''}" data-k="${n}">${icon(n)}</span>`).join(''); }
    function next() {
      k++; if (k >= SHIFT) return end();
      let q; do q = pick([0, 1, 2]); while (q === lastG); g = lastG = q;
      const len = clamp(1 + Math.floor((ei * .8 + k * .55)), 1, 4); order = Array.from({ length: len }, () => pick(e.items)); got = order.map(() => false);
      who.className = 'who in'; who.innerHTML = face(g, 'smile'); void who.offsetWidth; who.className = 'who';
      hidden = false; const mem = ei >= 2 && k >= 2; $('small', ord).textContent = mem ? '我只說一次喔' : e.lines[g];
      wait(() => { ord.hidden = false; drawOrder(); live = true; pat = 1; dur = ei === 0 && st.n === 0 && k === 0 ? 0 : (15 - ei * .8 + len * 2.2) * 1000; snd('tap'); if (mem) tHide = 2600; else tHide = 0; }, 420);
    }
    function leave(good) {
      live = false; ord.hidden = true; res.push(good); $$('.pips i')[k].className = good ? 'y' : 'n';
      if (good) {
        st.n++; S.served++; combo++; const c = Math.round(9 * order.length + pat * 10 + Math.min(combo, 5) * 3); earn += c; S.coins += c; gainXp(5 + order.length * 2); who.innerHTML = face(g, 'happy'); snd('done'); pop(combo > 1 ? `連續 ${combo} 位 +${c}` : `謝謝你 +${c}`);
      } else { combo = 0; snd('bad'); pop('下次再來吧'); }
      $('#earn').textContent = `${earn} 貓幣`; chrome(); save(); wait(() => { who.className = 'who out'; }, 950); wait(next, 1400);
    }
    function give(n, btn) {
      if (!live) return; const i = order.findIndex((o, j) => o === n && !got[j]);
      if (i < 0) { btn.classList.remove('bad'); void btn.offsetWidth; btn.classList.add('bad'); pat -= .14; snd('bad'); return; }
      got[i] = true; snd('ok'); drawOrder();
      const a = btn.getBoundingClientRect(), z = who.getBoundingClientRect(), f = document.createElement('div'); f.className = 'fly'; f.innerHTML = icon(n); f.style.cssText = `left:${a.left + a.width / 2 - 28}px;top:${a.top}px`; document.body.append(f);
      const an = f.animate ? f.animate([{ transform: 'none' }, { transform: `translate(${z.left + z.width / 2 - a.left - a.width / 2}px,${z.top + z.height * .7 - a.top}px) scale(.5) rotate(200deg)`, opacity: .3 }], { duration: 330, easing: 'ease-in' }) : null; an ? an.onfinish = () => f.remove() : f.remove();
      if (got.every(Boolean)) { live = false; wait(() => leave(true), 300); }
    }
    pc.onclick = () => { snd('woof'); if (live && hidden) { hidden = false; tHide = 1500; pat -= .12; drawOrder(); $('small', ord).textContent = '棉花偷偷告訴你'; } };
    $('.tray').onclick = ev => { const b = ev.target.closest('button'); if (b) give(b.dataset.k, b); };
    const key = ev => { const i = +ev.key - 1; if ($('#modal').hidden && i >= 0 && i < 5 && !ev.repeat) { const b = $$('.tray button')[i]; give(b.dataset.k, b); } }; addEventListener('keydown', key);
    $('#leave').onclick = () => { if (res.length) end(); else go('map'); };
    const tick = t => { if (dead) return; const dt = Math.min(60, t - (prev || t)); prev = t; if (live) { if (dur) pat -= dt / dur; if (tHide) { tHide -= dt; if (tHide <= 0) { tHide = 0; hidden = true; drawOrder(); $('small', ord).textContent = '忘了就問棉花'; } } const b = $('.pat b', ord); b.style.transform = `scaleX(${clamp(pat, 0, 1)})`;  if (pat <= 0) leave(false); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    stop = () => { dead = true; cancelAnimationFrame(raf); tm.forEach(clearTimeout); removeEventListener('keydown', key); };
    function end() {
      if (dead) return; stop(); stop = null; const ok = res.filter(Boolean).length, all = ok === SHIFT; if (all) { S.coins += 30; }
      const finished = pct(e) >= 100 && !st.done, opened = ei < 4 && st.n >= e.goal && st.n - ok < e.goal; if (finished) { st.done = true; S.coins += 100; gainXp(40); }
      chrome(); save(); snd('up');
      modal(`${pic('stand', 'pup')}<h2>${all ? '每位客人都滿意' : ok > 2 ? '今天生意不錯' : '慢慢來就好'}</h2><div class="gain"><span>貓幣 +${earn + (all ? 30 : 0) + (finished ? 100 : 0)}</span><span>接待 ${ok}/${SHIFT}</span>${lvl().l > L0 ? `<span>棉花升到 ${lvl().l} 級</span>` : ''}</div>${opened ? `<p>霧散了。「${ERA[ei + 1].name}」出現在地圖上。</p>` : ''}${finished ? `<p class="story">${e.story}</p>` : st.sh.length < 3 && st.n >= e.goal ? `<p>這裡還藏著 ${3 - st.sh.length} 片時光碎片。</p>` : ''}<button class="btn">回到地圖</button>`, () => { if (opened) S.sel = ERA[ei + 1].id; go('map'); });
    }
    wait(next, 350);
  },

  shop(tab = 'food') {
    const goods = tab === 'food' ? FOOD : DECOR, d = new Date(), ks = Object.keys(FOOD), deal = ks[(d.getDate() + d.getMonth()) % ks.length];
    const price = k => k === deal ? Math.round(FOOD[k][1] * .8) : goods[k][1];
    view.innerHTML = `<div class="shop">${pic('store', 'store')}${pic('sis', 'sis', '姐姐端著馬克杯')}<div class="plank"></div>
    <div class="shelf"><div class="say"><img id="mien" src="${src(tab === 'food' ? 'h1' : 'h2')}" alt=""><p id="say">${S.full < 30 ? '棉花的肚子在叫，我在這裡都聽見了。' : tab === 'food' ? pick(['招牌寫貓店，店長是狗。別問。', '水剛燒開，要不要先坐一下？', '外婆以前總是買兩個布丁。']) : '擺在家裡，棉花會假裝沒興趣。'}</p></div>
    <div class="tabs" role="tablist"><button role="tab" data-t="food" aria-selected="${tab === 'food'}">點心</button><button role="tab" data-t="decor" aria-selected="${tab !== 'food'}">家園擺設</button><span>今天${FOOD[deal][0]}八折</span></div>
    <div class="goods">${Object.keys(goods).map(k => { const own = tab === 'food' ? S.food[k] || 0 : S.decor.includes(k), p = price(k); return `<button class="good" data-k="${k}" ${tab !== 'food' && own ? 'disabled' : ''}>${icon(k)}<span><strong>${goods[k][0]}</strong><small>${tab === 'food' ? `飽足 +${goods[k][2]}${own ? `，家裡有 ${own} 份` : ''}` : own ? '已經擺在家裡' : '買了就會送到家'}</small></span><span class="pr">${k === deal ? `<s>${FOOD[k][1]}</s>` : ''}${icon('coin')}${p}</span></button>`; }).join('')}</div></div></div>`;
    $$('.tabs button').forEach(b => b.onclick = () => { snd('tap'); VIEW.shop(b.dataset.t); });
    $('.goods').onclick = ev => { const b = ev.target.closest('.good'); if (!b || b.disabled) return; const k = b.dataset.k, p = price(k); if (S.coins < p) { snd('bad'); $('#say').textContent = `還差 ${p - S.coins} 貓幣。去攤子幫幫忙吧？`; $('#mien').src = src('h2'); return; } S.coins -= p; if (tab === 'food') S.food[k] = (S.food[k] || 0) + 1; else S.decor.push(k); snd('buy'); const y = $('.shop').scrollTop; save(); VIEW.shop(tab); $('.shop').scrollTop = y; $('#say').textContent = tab === 'food' ? `${goods[k][0]}包好了，棉花已經坐好了。` : `${goods[k][0]}送到家裡了。`; $('#mien').src = src('h3'); chrome(); $(`[data-k=${k}]`)?.focus({ preventScroll: true }); };
  },

  home() {
    const L = lvl(), away = S.work && Date.now() < S.work, back = workReady(); let extra = '';
    if (back) { const c = 45 + L.l * 12; S.work = 0; S.coins += c; extra = `棉花送完貨回來了，帶回 ${c} 貓幣。`; save(); }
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
    stop = () => { clearInterval(iv); clearTimeout(mt); }; if (extra) { toast(extra); snd('up'); }
  },

  book() {
    const L = lvl();
    view.innerHTML = `<div class="book"><section class="me"><h2>妹妹</h2><dl><dt>棉花等級</dt><dd>${L.l}</dd><dt>接待旅客</dt><dd>${S.served}</dd><dt>時光碎片</dt><dd>${shardN()}/15</dd></dl>${pic('girlbook')}</section>
    <section class="leafs"><div class="pages" tabindex="0" aria-label="手帳內頁">${ERA.map((e, i) => { const d = pct(e) >= 100; return `<article class="page ${d ? '' : 'no'}"><div class="shot"><img loading="lazy" src="${src('scene-' + e.id)}" alt="${d ? e.name : '尚未完成的畫頁'}"></div><div class="in"><h3>${open(i) ? e.name : '空白的一頁'}</h3><p>${d ? e.story : open(i) ? `這一頁的墨水還沒顯現（${pct(e)}%）。完成當地的任務，外婆的字就會浮出來。` : '頁面黏在一起，還翻不開。'}</p></div></article>`; }).join('')}</div><div class="turn"><button>上一頁</button><button>下一頁</button></div></section></div>`;
    const pg = $('.pages'), mv = d => pg.scrollBy({ left: d * (pg.clientWidth + 16), behavior: 'smooth' }); $$('.turn button').forEach((b, i) => b.onclick = () => { snd('tap'); mv(i ? 1 : -1); });
    pg.onkeydown = ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); mv(ev.key === 'ArrowRight' ? 1 : -1); } };
  }
};

setInterval(() => { if (cur !== 'title' && cur !== 'play') { hunger(); chrome(); } }, 5000);
document.addEventListener('visibilitychange', () => { if (AC && S.sound) document.hidden ? AC.suspend() : AC.resume(); });
const boot = d => { let o = d && d.S; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} if (o && typeof o === 'object') S = { ...fresh(), ...o }; if (eraI(S.sel) < 0) S.sel = 'changan'; drawSound(); go(d && d.cur && d.cur !== 'play' ? d.cur : 'title'); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, cur }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
