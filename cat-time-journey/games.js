/* 貓步時光 — 五個時代，五種玩法。每個回傳 { step, draw, press, release, score } */
const INK = '#2b3c66', BIS = '#dfc49c', PAP = '#fbf7ef';
const rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot;
const GAMES = {
  changan: { name: '放天燈', dare: '一個人點不完。幫我點燈好嗎？', rule: '拖著火苗碰天燈，把它們點亮。火被風吹熄，就回燭台重點。',
    make(c) {
      const n = 20 + c.lv * 2, L = [], W = [], s = Math.min(c.W * .17, c.H * .17, 92), base = { x: c.W / 2, y: c.H - 34 }; let t = 0, born = 0, lit = 0, gone = 0, fire = true, fx = base.x, fy = base.y - 30, gust = 2.4;
      return {
        step(dt) {
          t += dt; fx += (c.x - fx) * Math.min(1, dt * 16); fy += (c.y - 14 - fy) * Math.min(1, dt * 16);
          if (born < n && t > born * (.74 - c.lv * .03)) { L.push({ x: rnd(s * .7, c.W - s * .7), y: c.H + s * .4, v: c.H / rnd(3.5, 5.2) * (1 + c.lv * .06), p: rnd(0, 6), on: 0 }); born++; }
          if ((gust -= dt) < 0) { const d = Math.random() < .5 ? 1 : -1; W.push({ x: d > 0 ? -60 : c.W + 60, y: rnd(c.H * .2, c.H * .68), d, v: c.W / rnd(2, 3) }); gust = Math.max(.9, 1.9 - c.lv * .22); }
          L.forEach(l => { l.y -= l.v * dt; l.x += Math.sin(t * 1.4 + l.p) * 14 * dt; if (fire && !l.on && hyp(l.x - fx, l.y - fy) < s * .55) { l.on = 1; lit++; c.snd('ok'); } if (l.y < -s && !l.out) { l.out = 1; gone++; } });
          W.forEach(w => { w.x += w.d * w.v * dt; if (fire && Math.abs(w.x - fx) < 46 && Math.abs(w.y - fy) < 24) { fire = false; c.snd('bad'); } });
          if (!fire && hyp(fx - base.x, fy - (base.y - 30)) < 48) { fire = true; c.snd('tap'); }
          if (gone >= n) c.end();
        },
        draw(g) {
          L.forEach(l => { if (l.on) { g.fillStyle = '#f3d28b66'; g.beginPath(); g.arc(l.x, l.y, s * .62, 0, 7); g.fill(); } g.globalAlpha = l.on ? 1 : .5; c.img('lamp', l.x, l.y, s, Math.sin(t * 1.4 + l.p) * .1); g.globalAlpha = 1; });
          g.strokeStyle = PAP; g.lineWidth = 4; g.lineCap = 'round'; W.forEach(w => [-13, 0, 13].forEach((o, i) => { g.beginPath(); g.moveTo(w.x - w.d * (50 - i * 9), w.y + o); g.bezierCurveTo(w.x - w.d * 15, w.y + o - 9, w.x + w.d * 5, w.y + o + 9, w.x + w.d * (30 - i * 8), w.y + o); g.stroke(); }));
          g.fillStyle = BIS; g.strokeStyle = INK; g.lineWidth = 1.5; g.fillRect(base.x - 9, base.y - 18, 18, 52); g.strokeRect(base.x - 9, base.y - 18, 18, 52); flame(g, base.x, base.y - 26, .8, t); if (fire) flame(g, fx, fy, 1.25, t); else { g.strokeStyle = PAP; g.lineWidth = 2.5; g.beginPath(); g.arc(fx, fy, 9, 0, 7); g.stroke(); }
        }, tally: () => `${lit}/${n}`, score: () => { const r = lit / n; return r > .84 ? 3 : r > .6 ? 2 : r > .3 ? 1 : 0; }
      };
    } },

  edo: { name: '疊茶碗', dare: '師傅說疊滿七個才能下班。', rule: '茶碗晃到正上方時，點一下放手。',
    make(c) {
      const s = Math.min(c.W * .3, c.H * .24, 150), P = s * .4, T = [{ x: c.W / 2 }], F = []; let t = 0, left = 8, hold = .3, cam = 0, dropping = null, good = 0, stop = 0;
      const y = i => c.H - 34 - s * .3 - i * P + cam, hx = () => T[T.length - 1].x + Math.sin(t * (1.7 + T.length * .16 + c.lv * .2)) * Math.min(c.W * .36, 230);
      return {
        step(dt) {
          t += dt; hold -= dt; cam += (Math.max(0, T.length * P - c.H * .42) - cam) * Math.min(1, dt * 5);
          if (dropping) { const d = dropping; d.v += c.H * 5 * dt; d.y += d.v * dt; const ty = y(T.length); if (d.y >= ty) { const o = d.x - T[T.length - 1].x; if (Math.abs(o) < s * .36) { const ok = Math.abs(o) < s * .08; T.push({ x: ok ? T[T.length - 1].x : d.x, sq: .22 }); good++; c.snd(ok ? 'shard' : 'ok'); if (ok) c.say('正中'); } else { F.push({ x: d.x, y: d.y, v: 0, r: 0, d: Math.sign(o) }); c.snd('bad'); } dropping = null; hold = .25; } }
          T.forEach(b => b.sq > 0 && (b.sq -= dt)); F.forEach(f => { f.v += c.H * 3 * dt; f.y += f.v * dt; f.x += f.d * 130 * dt; f.r += f.d * 5 * dt; });
          if (!left && !dropping && (stop += dt) > .9) c.end();
        },
        press() { if (left && !dropping && hold <= 0) { left--; dropping = { x: hx(), y: s * .55, v: 0 }; c.snd('tap'); } },
        draw(g) {
          g.fillStyle = BIS; g.strokeStyle = INK; g.lineWidth = 1.5; const by = y(0) + s * .3; g.fillRect(c.W / 2 - s * .9, by, s * 1.8, 16); g.strokeRect(c.W / 2 - s * .9, by, s * 1.8, 16);
          T.forEach((b, i) => { const q = b.sq > 0 ? Math.sin(b.sq / .22 * 3.14) * .1 : 0; c.img('matcha', b.x, y(i), s, 0, 1 + q, 1 - q); }); F.forEach(f => c.img('matcha', f.x, f.y, s, f.r));
          if (dropping) c.img('matcha', dropping.x, dropping.y, s); else if (left) { const x = hx(); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s * .25); g.stroke(); c.img('matcha', x, s * .55, s, Math.cos(t * 2) * .05); }
        }, tally: () => `疊了 ${good}，還有 ${left}`, score: () => good >= 7 ? 3 : good >= 5 ? 2 : good >= 3 ? 1 : 0
      };
    } },

  tram: { name: '校時', dare: '大鐘又慢了。你手穩，幫我校一下。', rule: '指針走進棕色的格子時，點一下。每中一次，方向會反過來。',
    make(c) {
      const R = Math.min(c.W * .4, c.H * .36, 210), cx = c.W / 2, cy = c.H * .52; let a = -1.57, d = 1, hit = 0, miss = 0, arc = .62 - c.lv * .04, tg = .6, sh = 0, fl = 0, swept = 0, stop = 0;
      const diff = () => { let x = (a - tg) % 6.2832; if (x > 3.1416) x -= 6.2832; if (x < -3.1416) x += 6.2832; return x; };
      const again = () => { tg = a + d * rnd(1.5, 4.4); swept = 0; };
      return {
        step(dt) { sh = Math.max(0, sh - dt); fl = Math.max(0, fl - dt); if (hit >= 8 || miss >= 3) { if ((stop += dt) > .7) c.end(); return; } const v = (1.75 + hit * .27 + c.lv * .18) * dt; a += d * v; swept += v; if (diff() * d > arc / 2 && diff() * d < arc / 2 + .3 && swept > .5) { miss++; sh = .3; c.snd('bad'); again(); } },
        press() { if (hit >= 8 || miss >= 3) return; if (Math.abs(diff()) < arc / 2 + .05) { hit++; fl = .2; c.snd('ok'); d = -d; arc = Math.max(.34, arc - .03); again(); } else { miss++; sh = .3; c.snd('bad'); } },
        draw(g) {
          const x = cx + Math.sin(sh * 60) * sh * 26; g.fillStyle = PAP; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(x, cy, R, 0, 7); g.fill(); g.stroke();
          g.fillStyle = fl ? INK : BIS; g.beginPath(); g.moveTo(x, cy); g.arc(x, cy, R - 9, tg - arc / 2, tg + arc / 2); g.fill();
          g.lineWidth = 2; for (let i = 0; i < 60; i++) { const q = i * .10472, l = i % 5 ? 5 : 15; g.beginPath(); g.moveTo(x + Math.cos(q) * (R - 10), cy + Math.sin(q) * (R - 10)); g.lineTo(x + Math.cos(q) * (R - 10 - l), cy + Math.sin(q) * (R - 10 - l)); g.stroke(); }
          g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - Math.cos(a) * R * .14, cy - Math.sin(a) * R * .14); g.lineTo(x + Math.cos(a) * R * .82, cy + Math.sin(a) * R * .82); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x, cy, 10, 0, 7); g.fill();
        }, tally: () => `${hit}/8，錯 ${miss}/3`, score: () => hit >= 8 ? 3 : hit >= 5 ? 2 : hit >= 2 ? 1 : 0
      };
    } },

  showa: { name: '打彈珠', dare: '五顆彈珠。進了有旗子的洞，算你厲害。', rule: '按住蓄力，放開發射。力氣越大，飛得越遠。',
    make(c) {
      const w = Math.min(c.W - 24, 460), h = c.H - 26, x0 = (c.W - w) / 2, y0 = 12, r = Math.max(7, w * .024), pegs = [], N = 5, sw = w / N, top = h * .4, bot = h - Math.max(46, h * .12); let left = 5, b = null, pow = 0, hold = false, tg = 3, pts = 0, stop = 0, t = 0, pop = [];
      const rows = 4; for (let i = 0; i < rows; i++) for (let j = 0; j < 7; j++) { const px = (j + (i % 2 ? .5 : 0)) * w / 6.5 + w * .04; if (px > w * .05 && px < w * .96) pegs.push({ x: px, y: top + (bot - top - 26) * i / (rows - 1), z: 0 }); }
      return {
        step(dt) {
          t += dt; if (hold) pow = Math.min(1, pow + dt * .85); pegs.forEach(p => p.z = Math.max(0, p.z - dt));
          if (b) for (let k = 0; k < 4; k++) { const q = dt / 4; b.vy += h * 1.7 * q; b.x += b.vx * q; b.y += b.vy * q; if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx) * .6; } if (b.x > w - r) { b.x = w - r; b.vx = -Math.abs(b.vx) * .6; }
            pegs.forEach(p => { const dx = b.x - p.x, dy = b.y - p.y, D = hyp(dx, dy), m = r + 4; if (D < m && D) { const nx = dx / D, ny = dy / D, vn = b.vx * nx + b.vy * ny; b.x = p.x + nx * m; b.y = p.y + ny * m; if (vn < 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; b.vx += rnd(-5, 5); if (!p.z) c.snd('tap'); p.z = .15; } } });
            if (b.y > bot) for (let i = 1; i < N; i++) if (Math.abs(b.x - i * sw) < r) { b.x = i * sw + (b.x < i * sw ? -r : r); b.vx *= -.3; }
            if (b.y > h - r) { const i = Math.min(N - 1, Math.floor(b.x / sw)), z = i === tg ? 2 : Math.abs(i - tg) === 1 ? 1 : 0; pts += z; pop.push({ i, z }); c.snd(z === 2 ? 'done' : z ? 'ok' : 'bad'); if (z) c.say(z === 2 ? '正中 +2' : '差一點 +1'); b = null; let q; do q = Math.floor(rnd(0, N)); while (q === tg); tg = q; break; } }
          if (!b && !left && (stop += dt) > .8) c.end();
        },
        press() { if (!b && left) { hold = true; pow = 0; } }, release() { if (!hold) return; hold = false; left--; b = { x: r + 2, y: h * .1, vx: w * (.04 + pow * 1.24), vy: -h * .18 }; c.snd('tap'); },
        draw(g) {
          g.save(); g.translate(x0, y0); g.fillStyle = PAP; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(0, 0, w, h); g.strokeRect(0, 0, w, h);
          g.fillStyle = BIS; g.fillRect(tg * sw + 1, bot, sw - 2, h - bot - 1); g.beginPath(); for (let i = 1; i < N; i++) { g.moveTo(i * sw, bot); g.lineTo(i * sw, h); } g.stroke();
          const fx = (tg + .5) * sw; g.fillStyle = INK; g.beginPath(); g.moveTo(fx, h - 6); g.lineTo(fx, bot + 6); g.stroke(); g.beginPath(); g.moveTo(fx, bot + 5); g.lineTo(fx + 18, bot + 12); g.lineTo(fx, bot + 19); g.fill();
          pegs.forEach(p => { g.fillStyle = p.z ? BIS : INK; g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fill(); });
          const mb = (x, y) => { g.fillStyle = '#7fb4d8'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 1.5; g.stroke(); g.beginPath(); g.moveTo(x - r * .5, y + r * .4); g.quadraticCurveTo(x, y - r * .6, x + r * .5, y - r * .1); g.stroke(); };
          if (b) mb(b.x, b.y); else if (left) mb(r + 2, h * .1); for (let i = 0; i < left - (b ? 0 : 1); i++) mb(w - r * 1.6 - i * r * 2.4, r * 1.7);
          if (hold || !b) { g.strokeRect(w * .14, h * .1 - 5, w * .5, 10); g.fillStyle = INK; g.fillRect(w * .14, h * .1 - 5, w * .5 * (hold ? pow : 0), 10); } g.restore();
        }, tally: () => `${pts} 分，剩 ${left} 顆`, score: () => pts >= 6 ? 3 : pts >= 4 ? 2 : pts >= 2 ? 1 : 0
      };
    } },

  star: { name: '連星座', dare: '我只記得這個星座一眼。你記得比我久嗎？', rule: '看清楚亮起的路線，再照順序一筆連起來。',
    make(c) {
      const len = [4, 5, 6 + Math.min(1, c.lv >> 1)]; let rd = -1, st = [], path = [], got = [], show = 0, bad = 0, wait = 0, done = 0, t = 0, over = 0, lock = 0, dwell = 0, on = -1;
      const deal = () => { rd++; st = []; let tries = 0; const m = 44, D = Math.min(c.W, c.H) * .19; while (st.length < 9 && tries++ < 900) { const w = Math.min(c.W, c.H * 1.7), l = (c.W - w) / 2, p = { x: rnd(l + m, l + w - m), y: rnd(m, c.H - m) }; if (st.every(q => hyp(q.x - p.x, q.y - p.y) > D * (1 - tries / 1400))) st.push(p); } path = [0]; while (path.length < len[rd]) { const a = st[path[path.length - 1]], o = st.map((q, i) => i).filter(i => !path.includes(i)).sort((i, j) => hyp(st[i].x - a.x, st[i].y - a.y) - hyp(st[j].x - a.x, st[j].y - a.y)); path.push(o[Math.floor(rnd(0, Math.min(3, o.length)))]); } got = []; show = path.length * .5 + .7; }; deal();
      const near = () => st.findIndex(p => hyp(p.x - c.x, p.y - c.y) < 30);
      return {
        step(dt) {
          t += dt; if (over) { if ((over += dt) > 1.6) c.end(); return; } if (show > 0) { show -= dt; return; } if (wait > 0) { if ((wait -= dt) <= 0) { if (rd === 2) over = .9; else deal(); } return; }
          if (!c.down) { lock = 0; if (got.length && got.length < path.length) got = []; return; } if (lock) return; const i = near(); if (i < 0 || got[got.length - 1] === i) { on = -1; return; }
          if (i === path[got.length]) { got.push(i); c.snd('ok'); if (got.length === path.length) { done++; wait = .8; c.snd('done'); c.say('連起來了'); } }
          else if (got.length && !got.includes(i)) { if (on !== i) { on = i; dwell = 0; } if ((dwell += dt) < .3) return; dwell = 0; bad++; got = []; lock = 1; c.snd('bad'); if (bad >= 4) over = .9; else show = path.length * .5 + .4; }
        },
        draw(g) {
          const line = (a, col, tail) => { if (a.length < 1) return; g.strokeStyle = col; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); a.forEach((i, k) => k ? g.lineTo(st[i].x, st[i].y) : g.moveTo(st[i].x, st[i].y)); if (tail) g.lineTo(c.x, c.y); g.stroke(); };
          const tot = path.length * .5 + .7, k = show > 0 ? Math.min(path.length, Math.ceil((tot - show) / .5)) : 0; if (show > 0) line(path.slice(0, k), BIS); else line(got, PAP, c.down && got.length && !wait);
          st.forEach((p, i) => { const on = show > 0 ? path.slice(0, k).includes(i) : got.includes(i), r = (on ? 12 : 8) + Math.sin(t * 2 + i) * .8; g.fillStyle = on ? BIS : PAP; g.beginPath(); for (let q = 0; q < 10; q++) { const a = q * .6283 - 1.57, z = q % 2 ? r * .48 : r; g.lineTo(p.x + Math.cos(a) * z, p.y + Math.sin(a) * z); } g.fill(); if (i === path[0] && !got.length) { g.strokeStyle = BIS; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 19, 0, 7); g.stroke(); } });
        }, tally: () => show > 0 ? '記住順序' : `第 ${Math.min(3, rd + 1)}/3 個，錯 ${bad}/4`, score: () => done < 1 ? 0 : done < 3 ? 1 : bad < 1 ? 3 : 2,
        hint: () => path.map(i => st[i])
      };
    } }
};
function flame(g, x, y, k, t) { const w = Math.sin(t * 11) * 1.5; [['#d98a3d', 1], ['#f6dc9a', .52]].forEach(([c, q]) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + w, y - 17 * k * q); g.bezierCurveTo(x + 13 * k * q, y - 2, x + 9 * k * q, y + 11 * k, x, y + 11 * k); g.bezierCurveTo(x - 9 * k * q, y + 11 * k, x - 13 * k * q, y - 2, x + w, y - 17 * k * q); g.fill(); }); }

/* 共用外殼：host 內放一張畫布，結束時回報 0–3 */
function runGame(kind, lv, host, snd, done) {
  const G = GAMES[kind], el = document.createElement('div'); el.className = 'mg'; el.innerHTML = `<div class="mgbar"><b>${G.name}</b><span class="mgt" role="status"></span></div><div class="mgbox"><canvas tabindex="0" aria-label="${G.name}：${G.rule}"></canvas><div class="mgsay"></div><div class="mgin"><p>${G.rule}</p><button class="btn">開始</button></div></div>`; el.style.backgroundImage = `linear-gradient(#2b3c6699,#2b3c6699),url(assets/scene-${kind}.webp)`; host.append(el);
  const cv = el.querySelector('canvas'), g = cv.getContext('2d'), box = el.querySelector('.mgbox'), tl = el.querySelector('.mgt'), sy = el.querySelector('.mgsay'), im = {}, keys = {}; let W, H, game, raf = 0, last = 0, fin = false, on = false;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; size();
  const c = { W, H, lv, x: W / 2, y: H - 60, down: false, snd, say(t) { sy.textContent = t; sy.classList.remove('go'); void sy.offsetWidth; sy.classList.add('go'); }, end() { if (fin) return; fin = true; stop(); done(game.score()); },
    img(k, x, y, s, r = 0, sx = 1, sz = 1) { const i = im[k] || (im[k] = Object.assign(new Image(), { src: `assets/i-${k}.webp` })); if (!i.complete || !i.naturalWidth) return; g.save(); g.translate(x, y); r && g.rotate(r); g.scale(sx, sz); g.drawImage(i, -s / 2, -s / 2, s, s); g.restore(); } };
  ['lamp', 'matcha'].forEach(k => im[k] = Object.assign(new Image(), { src: `assets/i-${k}.webp` }));
  const at = e => { const r = cv.getBoundingClientRect(); c.x = (e.clientX - r.left) * c.W / r.width; c.y = (e.clientY - r.top) * c.H / r.height; };
  const dn = () => { if (on && !c.down) { c.down = true; game.press && game.press(); } }, up = () => { if (c.down) { c.down = false; game.release && game.release(); } };
  cv.onpointerdown = e => { e.preventDefault(); at(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} dn(); }; cv.onpointermove = at; cv.onpointerup = cv.onpointercancel = up;
  const kd = e => { if (!on) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) dn(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); keys[e.key] = 1; } }, ku = e => { delete keys[e.key]; if (e.key === ' ' || e.key === 'Enter') up(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const tick = t => { const dt = Math.min(.034, (t - (last || t)) / 1000); last = t; const v = 420 * dt; if (keys.ArrowLeft) c.x -= v; if (keys.ArrowRight) c.x += v; if (keys.ArrowUp) c.y -= v; if (keys.ArrowDown) c.y += v; c.x = Math.max(0, Math.min(c.W, c.x)); c.y = Math.max(0, Math.min(c.H, c.y)); if (on) game.step(dt); if (fin) return; g.clearRect(0, 0, c.W, c.H); game.draw(g); const s = game.tally(); if (tl.textContent !== s) tl.textContent = s; raf = requestAnimationFrame(tick); };
  function stop() { on = false; cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); }
  game = cv.game = G.make(c); game.draw(g); const b = el.querySelector('.btn'); b.focus({ preventScroll: true });
  b.onclick = () => { snd('done'); el.querySelector('.mgin').remove(); size(); c.W = W; c.H = H; c.x = W / 2; c.y = H - 60; game = cv.game = G.make(c); on = true; cv.focus({ preventScroll: true }); raf = requestAnimationFrame(tick); };
  return () => { fin = true; stop(); el.remove(); };
}
