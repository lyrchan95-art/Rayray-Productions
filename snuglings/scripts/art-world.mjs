import { C, E, e, eyes, flame, flower, G, g, L, leaf, mix, P, p, R, r, rg, shine, star4, star5, vg } from './art-lib.mjs';
const W = 1080, H = 1920;
/** repeatable scatter */
const rnd = (seed) => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
const scatter = (seed, n, x0, x1, y0, y1, fn) => { const q = rnd(seed); let o = ''; for (let i = 0; i < n; i++) o += fn(x0 + q() * (x1 - x0), y0 + q() * (y1 - y0), q(), i); return o; };
const cloud = (x, y, s, c = '#fff', o = 0.9) => G(`<path d="M-120 30 C-160 30 -160 -24 -112 -26 C-104 -70 -40 -78 -18 -46 C8 -84 78 -70 80 -24 C126 -28 134 30 92 30 Z" fill="${c}" opacity="${o}"/>`, `translate(${x} ${y}) scale(${s})`);
const hill = (d, c1, c2) => p(d, vg([[0, c1], [1, c2]]));
const soft = (d, c, w = 8, o = '') => `<path d="${d}" fill="${c}" stroke="${C.ink}" stroke-opacity=".55" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${o}/>`;
const tuft = (x, y, s, c) => L(`M${x - 12 * s} ${y} q-4 ${-20 * s} ${-12 * s} ${-26 * s} M${x} ${y} v${-34 * s} M${x + 12 * s} ${y} q4 ${-20 * s} ${12 * s} ${-26 * s}`, c, 7 * s);
const sunflower = (x, y, s) => G(L('M0 0 C-6 -50 6 -100 0 -160', '#5FA86B', 13) + leaf(0, -40, 0.5, -60, '#86CF8A', false) + leaf(0, -64, 0.5, 58, '#86CF8A', false) + Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-46" rx="15" ry="26" fill="#FFCB52" stroke="${C.ink}" stroke-opacity=".5" stroke-width="5" transform="translate(0 -170) rotate(${i * 30})"/>`).join('') + e(0, -170, 31, 31, '#A8704F', `stroke="${C.ink}" stroke-opacity=".5" stroke-width="6"`) + e(-8, -178, 12, 9, '#C99070'), `translate(${x} ${y}) scale(${s})`);
const shroom = (x, y, s, cap, stem = '#F6E3CF') => G(soft('M-26 0 C-34 -60 -22 -100 -18 -130 H18 C22 -100 34 -60 26 0 Q0 14 -26 0 Z', stem) + soft('M-110 -116 C-112 -196 -56 -240 0 -240 C56 -240 112 -196 110 -116 Q0 -84 -110 -116 Z', cap) + e(-46, -170, 21, 16, '#fff', 'opacity=".75"') + e(24, -198, 23, 16, '#fff', 'opacity=".75"') + e(62, -146, 15, 11, '#fff', 'opacity=".75"'), `translate(${x} ${y}) scale(${s})`);
const pine = (x, y, s, c, snow) => G(soft('M-14 0 V-50 H14 V0 Z', '#8A6A7C') + soft('M-90 -40 Q0 -20 90 -40 L40 -120 H62 L26 -190 H42 L0 -270 L-42 -190 H-26 L-62 -120 H-40 Z', c) + (snow ? p('M0 -270 L-42 -190 Q-20 -204 0 -190 Q20 -204 42 -190 Z', '#fff') + p('M-62 -120 Q-34 -138 -12 -122 Q14 -140 34 -122 Q50 -132 62 -120 L42 -156 H-42 Z', '#fff', 'opacity=".85"') : ''), `translate(${x} ${y}) scale(${s})`);
const lantern = (x, y, s) => G(`<circle r="110" fill="${rg([[0, '#FFE59A', 0.7], [1, '#FFE59A', 0]])}"/>` + L('M0 -90 V-44', C.ink, 5, 'opacity=".5"') + soft('M-34 -34 Q0 -56 34 -34 Q46 0 34 34 Q0 54 -34 34 Q-46 0 -34 -34 Z', '#FFD98A') + L('M-14 -42 Q-20 0 -14 42 M14 -42 Q20 0 14 42', '#F0A860', 5), `translate(${x} ${y}) scale(${s})`);

const windmill = (x, y, s) => G(soft('M-60 0 L-40 -210 H40 L60 0 Z', '#FFF1DC') + soft('M-52 -206 Q0 -290 52 -206 Z', C.coral) + soft('M-20 0 V-50 Q0 -74 20 -50 V0 Z', '#B98A62') + e(0, -130, 15, 18, '#9ED3EC', `stroke="${C.ink}" stroke-opacity=".5" stroke-width="7"`) + [20, 110, 200, 290].map((a) => G(L('M0 0 V-160', C.ink, 9, 'opacity=".6"') + soft('M6 -40 H44 V-154 H6 Z', '#FFFDF7', 6), `translate(0 -212) rotate(${a})`)).join('') + e(0, -212, 13, 13, C.gold, `stroke="${C.ink}" stroke-width="6"`), `translate(${x} ${y}) scale(${s})`);
const kiln = (x, y, s) => G(soft('M-110 0 C-120 -110 -60 -170 -36 -190 V-250 H36 V-190 C60 -170 120 -110 110 0 Z', '#E8A07E') + L('M-94 -60 H-52 M-30 -100 H10 M40 -58 H92 M-60 -140 H-24 M26 -146 H56', C.ink, 6, 'opacity=".25"') + soft('M-46 0 V-54 Q0 -108 46 -54 V0 Z', '#7A3F4C') + flame(0, -4, 0.62) + cloud(26, -300, 0.5, '#FFF3E8', 0.7) + cloud(66, -360, 0.36, '#FFF3E8', 0.5), `translate(${x} ${y}) scale(${s})`);
const ship = (x, y, s) => G(soft('M-180 -40 H170 C160 20 130 46 90 50 H-110 C-150 40 -174 0 -180 -40 Z', '#B98A72') + L('M-160 -10 H150', C.ink, 5, 'opacity=".3"') + L('M-20 -40 V-300 M90 -40 V-210', C.ink, 12, 'opacity=".6"') + soft('M-34 -290 C-130 -240 -140 -150 -130 -80 Q-80 -104 -34 -80 Z', '#FFF6E9') + soft('M-6 -290 C60 -250 70 -160 62 -84 Q26 -100 -6 -84 Z', '#FFE1D8') + soft('M100 -204 C150 -180 160 -120 154 -76 Q126 -90 100 -78 Z', '#FFF6E9') + soft('M-20 -300 L30 -318 L-20 -336 Z', C.coral, 6) + [-90, -20, 50].map((k) => e(k, 12, 13, 13, '#FFE59A', `stroke="${C.ink}" stroke-opacity=".5" stroke-width="6"`)).join(''), `translate(${x} ${y}) rotate(-7) scale(${s})`);
const observatory = (x, y, s) => G(soft('M-90 0 V-120 H90 V0 Z', '#D9CDF2') + soft('M-100 -116 C-100 -226 100 -226 100 -116 Z', '#A693DE') + p('M8 -198 L44 -186 L22 -122 H-6 Z', '#4A3F7A') + L('M16 -150 L76 -232', C.ink, 26) + L('M16 -150 L76 -232', C.gold, 13) + soft('M-24 0 V-46 Q0 -72 24 -46 V0 Z', '#6E5CA8') + e(-58, -66, 12, 14, '#FFE59A') + e(58, -66, 12, 14, '#FFE59A'), `translate(${x} ${y}) scale(${s})`);
const palm = (x, y, s) => G(L('M0 0 C-10 -120 20 -240 70 -330', C.ink, 44, 'opacity=".55"') + L('M0 0 C-10 -120 20 -240 70 -330', '#D9A877', 32) + [-150, -110, -60, -10, 40].map((a) => G(soft('M0 0 C50 -50 140 -50 190 10 C140 0 60 20 0 0 Z', '#79D3A4'), `translate(70 -330) rotate(${a})`)).join('') + e(56, -312, 18, 18, '#A8704F') + e(88, -308, 18, 18, '#A8704F'), `translate(${x} ${y}) scale(${s})`);
const shell = (x, y, s, c) => G(soft('M0 0 C-50 -10 -56 -60 -30 -76 C-20 -90 20 -90 30 -76 C56 -60 50 -10 0 0 Z', c, 6) + L('M0 -6 V-78 M-8 -8 L-30 -66 M8 -8 L30 -66', C.ink, 4, 'opacity=".35"'), `translate(${x} ${y}) scale(${s})`);

const zones = {
  'sunpetal-meadow': () => r(0, 0, W, H, 0, vg([[0, '#8FD3F5'], [0.36, '#D6F1FA'], [0.52, '#FFF3D0']]))
    + `<circle cx="830" cy="330" r="330" fill="${rg([[0, '#FFF3B8', 0.95], [0.4, '#FFF3B8', 0.4], [1, '#FFF3B8', 0]])}"/>` + e(830, 330, 96, 96, '#FFE48A')
    + cloud(230, 300, 1.35) + cloud(620, 180, 0.8, '#fff', 0.7) + cloud(940, 560, 1, '#fff', 0.75) + cloud(120, 620, 0.7, '#fff', 0.7)
    + hill('M0 860 C220 740 420 800 620 850 C800 890 940 780 1080 800 V1920 H0 Z', '#C3EBC0', '#9BDDAE') + windmill(800, 850, 0.92)
    + scatter(3, 9, 40, 620, 800, 880, (x, y, q) => soft(`M${x - 34} ${y} Q${x - 40} ${y - 60 - q * 20} ${x} ${y - 66 - q * 20} Q${x + 40} ${y - 60} ${x + 34} ${y} Z`, '#7CCB95', 6))
    + hill('M0 1000 C260 900 520 980 760 960 C900 950 1000 910 1080 920 V1920 H0 Z', '#A9E3AC', '#7FD09A')
    + p('M560 960 C500 1060 700 1130 560 1260 C420 1390 380 1560 420 1920 H760 C700 1600 720 1450 800 1310 C880 1170 640 1070 620 962 Z', '#F7DFB4') + p('M584 962 C560 1060 740 1140 640 1270 C520 1420 500 1600 540 1920 H640 C600 1600 640 1440 720 1300 C800 1160 640 1060 610 962 Z', '#FFF0CF', 'opacity=".7"')
    + scatter(11, 46, 20, 1060, 1040, 1900, (x, y, q) => tuft(x, y, 0.7 + q * 0.6, '#5FB884'))
    + scatter(29, 34, 20, 1060, 1060, 1890, (x, y, q) => (Math.abs(x - 590) < 190 ? '' : flower(x, y, 13 + q * 9, q > 0.5 ? '#fff' : '#FFB9CF', C.gold, 4)))
    + sunflower(80, 1180, 1.15) + sunflower(196, 1130, 0.86) + sunflower(1010, 1190, 1.2) + sunflower(904, 1120, 0.84) + sunflower(40, 1900, 1.9) + sunflower(1050, 1920, 1.8),
  'ember-ridge': () => r(0, 0, W, H, 0, vg([[0, '#FF9E80'], [0.28, '#FFC08F'], [0.5, '#FFE3B8']]))
    + e(250, 300, 100, 100, '#FFEFC2') + `<circle cx="250" cy="300" r="320" fill="${rg([[0, '#FFF3C8', 0.8], [1, '#FFF3C8', 0]])}"/>` + cloud(820, 240, 1.2, '#FFE6D2', 0.75) + cloud(120, 560, 0.9, '#FFE6D2', 0.7)
    + hill('M300 900 L560 500 C590 470 700 470 730 500 L1080 960 V1100 H200 Z', '#D9849A', '#C77A94') + p('M560 500 C590 470 700 470 730 500 L714 530 Q646 508 578 530 Z', '#FFD36E') + p('M620 510 C600 600 680 640 640 730 C610 800 700 840 680 920 H740 C770 840 690 800 712 730 C740 650 660 600 680 512 Z', '#FF9A5C') + p('M640 512 C628 600 700 640 668 730 C648 800 716 840 704 920 H722 C740 840 676 800 690 730 C716 650 646 600 662 512 Z', '#FFE08A') + cloud(650, 420, 0.9, '#FFF1E4', 0.85) + cloud(720, 330, 0.6, '#FFF1E4', 0.6)
    + hill('M0 780 C120 700 260 760 340 860 L420 960 H0 Z', '#E79E98', '#DE9290')
    + hill('M0 940 C260 860 480 930 700 920 C860 910 980 880 1080 890 V1920 H0 Z', '#F0B79A', '#E3A18E') + kiln(180, 960, 0.86) + kiln(940, 930, 0.7)
    + p('M690 918 C640 980 820 1010 760 1070 C700 1130 880 1160 1080 1150 V1080 C960 1080 860 1070 880 1020 C900 970 780 960 740 916 Z', '#FF9A5C') + p('M706 918 C670 980 840 1010 784 1070 C750 1110 920 1130 1080 1124 V1102 C940 1100 830 1080 850 1024 C870 970 760 960 724 917 Z', '#FFE08A')
    + hill('M0 1130 C300 1060 640 1150 1080 1170 V1920 H0 Z', '#F6C9A8', '#E8AE97')
    + scatter(17, 24, 30, 1050, 1210, 1880, (x, y, q) => soft(`M${x - 34 * (0.5 + q)} ${y} Q${x - 30 * (0.5 + q)} ${y - 36 * (0.5 + q)} ${x} ${y - 38 * (0.5 + q)} Q${x + 34 * (0.5 + q)} ${y - 30 * (0.5 + q)} ${x + 36 * (0.5 + q)} ${y} Z`, q > 0.5 ? '#C98A92' : '#D99C95', 6))
    + scatter(41, 16, 40, 1040, 1160, 1860, (x, y, q) => L(`M${x} ${y} q18 10 30 -4 q14 -10 30 6`, '#FF9A5C', 6 + q * 4, 'opacity=".8"'))
    + scatter(5, 18, 30, 1050, 420, 1100, (x, y, q) => e(x, y, 4 + q * 6, 4 + q * 6, '#FFE59A', 'opacity=".85"')),
  'whisper-woods': () => r(0, 0, W, H, 0, vg([[0, '#6FB7B5'], [0.35, '#A3DBCF'], [0.55, '#D3F1DF']]))
    + `<circle cx="540" cy="560" r="520" fill="${rg([[0, '#F6FFE0', 0.75], [1, '#F6FFE0', 0]])}"/>`
    + [60, 230, 400, 700, 860, 1020].map((x, i) => p(`M${x - 36} 1000 C${x - 20} 700 ${x - 30} 300 ${x - 22} 0 H${x + 26} C${x + 30} 300 ${x + 20} 700 ${x + 40} 1000 Z`, i % 2 ? '#7FC4B8' : '#8CCEC0', 'opacity=".7"')).join('')
    + scatter(8, 16, -40, 1120, -20, 200, (x, y, q) => e(x, y, 150 + q * 60, 90 + q * 40, q > 0.5 ? '#5DAE9F' : '#6DBBA8'))
    + hill('M0 940 C240 880 460 950 700 920 C880 900 1000 930 1080 910 V1920 H0 Z', '#A5DDC0', '#7EC6AA')
    + shroom(130, 1010, 1.35, C.lav) + shroom(950, 1000, 1.6, '#FF9C95') + shroom(300, 985, 0.7, '#FFD0A6') + shroom(780, 975, 0.6, C.lav)
    + soft('M-60 1120 C20 700 10 300 -40 -20 H80 C100 340 70 760 170 1120 Z', '#6E8F92') + soft('M1140 1140 C1050 740 1070 300 1110 -20 H990 C980 360 1010 760 900 1140 Z', '#6E8F92')
    + L('M60 260 C240 330 360 300 540 250 C740 300 860 320 1010 250', C.ink, 6, 'opacity=".45"') + lantern(230, 398, 1) + lantern(540, 344, 0.86) + lantern(850, 394, 1)
    + hill('M0 1090 C280 1030 620 1120 1080 1060 V1920 H0 Z', '#8FD1B0', '#66B598')
    + p('M470 1090 C420 1250 380 1500 300 1920 H800 C720 1500 660 1250 610 1092 Z', '#B9E6CC', 'opacity=".7"')
    + scatter(23, 44, 20, 1060, 1130, 1900, (x, y, q) => tuft(x, y, 0.7 + q * 0.7, '#4E9F86'))
    + shroom(70, 1420, 0.5, '#FF9C95') + shroom(1020, 1500, 0.56, C.lav) + shroom(960, 1540, 0.32, '#FFD0A6') + shroom(40, 1880, 1, C.lav)
    + scatter(13, 34, 30, 1050, 420, 1500, (x, y, q) => e(x, y, 16 + q * 10, 16 + q * 10, '#FFF3A8', 'opacity=".25"') + e(x, y, 5 + q * 3, 5 + q * 3, '#FFF9CF')),
  'dewdrop-shores': () => r(0, 0, W, H, 0, vg([[0, '#8ED5F2'], [0.34, '#CDEFF6'], [0.46, '#FFEFE0']]))
    + e(300, 400, 90, 90, '#FFF6D0') + `<circle cx="300" cy="400" r="300" fill="${rg([[0, '#FFF6D0', 0.8], [1, '#FFF6D0', 0]])}"/>` + cloud(800, 260, 1.3) + cloud(520, 480, 0.8, '#fff', 0.7) + cloud(80, 240, 0.8, '#fff', 0.8)
    + r(0, 800, W, 460, 0, vg([[0, '#6CC9DC'], [1, '#A9EBE6']])) + ship(730, 830, 0.92) + p('M480 872 q40 -14 80 0 q40 14 80 0 q40 -14 80 0 q40 14 80 0 q40 -14 80 0 q30 10 60 4 V940 H480 Z', '#76CEDF')
    + scatter(9, 24, 0, 1020, 850, 1150, (x, y, q) => L(`M${x} ${y} q20 -12 40 0 q20 12 40 0`, '#fff', 5 + q * 4, 'opacity=".6"'))
    + p('M0 1190 C160 1150 300 1230 480 1190 C680 1146 860 1230 1080 1180 V1920 H0 Z', '#fff', 'opacity=".8"') + hill('M0 1222 C160 1182 300 1262 480 1222 C680 1178 860 1262 1080 1212 V1920 H0 Z', '#FFF1D2', '#F6D9AC')
    + p('M0 1270 C200 1230 340 1300 520 1264 C720 1226 880 1300 1080 1256 V1300 C880 1340 720 1262 520 1300 C340 1336 200 1270 0 1306 Z', '#F3D7A8', 'opacity=".6"')
    + p('M560 1560 C700 1480 980 1500 1080 1540 V1700 C900 1720 640 1690 560 1560 Z', '#E9C694', 'opacity=".5"') + palm(1000, 1420, 1.35)
    + scatter(31, 40, 20, 1060, 1340, 1890, (x, y, q) => e(x, y, 5 + q * 6, 4 + q * 3, '#E3BF8C'))
    + shell(120, 1440, 0.9, C.pink) + shell(960, 1760, 1.1, C.lav) + shell(210, 1780, 0.8, '#FFD9A8') + shell(70, 1660, 0.6, C.sky) + star5(860, 1420, 34, C.coral, false) + star5(330, 1860, 40, '#FFB59A', false, 20),
  'starlight-peaks': () => r(0, 0, W, H, 0, vg([[0, '#6A5CB0'], [0.3, '#9C8AD8'], [0.52, '#DCC9F2']]))
    + ['#8FE3C0', '#8ECDF0', '#FFB3D1'].map((c, i) => p(`M-40 ${240 + i * 110} C200 ${80 + i * 100} 420 ${380 + i * 80} 640 ${210 + i * 90} C820 ${90 + i * 90} 980 ${280 + i * 80} 1120 ${150 + i * 100} V${260 + i * 100} C980 ${400 + i * 80} 820 ${230 + i * 90} 640 ${350 + i * 90} C420 ${520 + i * 80} 200 ${230 + i * 100} -40 ${380 + i * 110} Z`, c, 'opacity=".38"')).join('')
    + scatter(77, 60, 10, 1070, 20, 760, (x, y, q) => star4(x, y, 6 + q * 14, q > 0.8 ? '#FFE9A8' : '#fff'))
    + p('M860 184 C780 190 750 280 806 322 C850 354 912 330 920 282 C870 306 820 250 860 184 Z', '#FFF6D8')
    + hill('M0 860 L200 560 L330 740 L520 460 L700 740 L860 560 L1080 840 V1100 H0 Z', '#B4A3E6', '#A793DC') + p('M200 560 L132 662 Q170 640 200 668 Q232 636 268 654 Z M520 460 L424 602 Q470 570 516 610 Q560 570 610 600 Z M860 560 L790 646 Q830 630 862 660 Q900 626 936 652 Z', '#fff')
    + hill('M0 980 C260 880 520 980 760 930 C900 900 1000 930 1080 900 V1920 H0 Z', '#E6DDF9', '#CFC2F0') + observatory(270, 950, 0.95) + pine(880, 960, 0.8, '#7F9FD0', 1) + pine(990, 985, 1, '#7F9FD0', 1) + pine(60, 1010, 0.9, '#7F9FD0', 1)
    + hill('M0 1110 C300 1040 700 1140 1080 1070 V1920 H0 Z', '#FBF9FF', '#DDD3F6') + p('M420 1100 C480 1300 360 1500 280 1920 H760 C740 1560 760 1300 640 1098 Z', '#E7DFFA', 'opacity=".8"')
    + scatter(51, 12, 30, 1050, 1200, 1880, (x, y, q) => (Math.abs(x - 540) < 230 ? '' : G(soft('M-30 20 L-22 -40 L0 -80 L22 -36 L30 20 Z', q > 0.5 ? '#A9DDF3' : '#C5B6F2', 6) + p('M-10 0 L-6 -34 L4 -54 L4 0 Z', '#fff', 'opacity=".6"'), `translate(${x} ${y}) scale(${0.7 + q * 0.7})`)))
    + scatter(63, 50, 10, 1070, 400, 1890, (x, y, q) => e(x, y, 4 + q * 6, 4 + q * 6, '#fff', 'opacity=".85"')),
};
const badges = {
  'sunpetal-meadow': () => r(0, 0, 512, 512, 0, vg([[0, '#A9DDF5'], [1, '#FFF3D0']])) + e(380, 130, 46, 46, '#FFE48A') + cloud(130, 130, 0.6) + hill('M0 300 C140 230 300 300 512 250 V512 H0 Z', '#B4E6B4', '#7FD09A') + windmill(330, 330, 0.72) + sunflower(150, 420, 1.05),
  'ember-ridge': () => r(0, 0, 512, 512, 0, vg([[0, '#FFA98A'], [1, '#FFE3B8']])) + hill('M60 400 L220 150 Q262 128 304 150 L470 400 Z', '#D9849A', '#B96F8C') + p('M220 150 Q262 128 304 150 L296 172 Q262 156 228 172 Z M244 158 C230 220 290 240 262 300 L250 380 H306 L300 300 C310 240 262 220 278 158 Z', '#FFD36E') + cloud(270, 100, 0.55, '#FFF1E4', 0.9) + hill('M0 380 C160 330 320 390 512 350 V512 H0 Z', '#F0B79A', '#E3A18E') + kiln(130, 420, 0.6),
  'whisper-woods': () => r(0, 0, 512, 512, 0, vg([[0, '#74BCB8'], [1, '#D3F1DF']])) + hill('M0 360 C160 310 340 370 512 330 V512 H0 Z', '#8FD1B0', '#66B598') + shroom(300, 430, 1.15, '#FF9C95') + shroom(140, 440, 0.72, C.lav) + lantern(140, 150, 0.7) + scatter(4, 10, 30, 480, 80, 340, (x, y, q) => e(x, y, 5 + q * 4, 5 + q * 4, '#FFF9CF')),
  'dewdrop-shores': () => r(0, 0, 512, 512, 0, vg([[0, '#8ED5F2'], [1, '#DDF4F6']])) + r(0, 270, 512, 130, 0, '#7FD3DF') + ship(270, 290, 0.78) + hill('M0 370 C160 330 340 400 512 350 V512 H0 Z', '#FFF1D2', '#F6D9AC') + shell(150, 450, 0.8, C.pink) + star5(370, 430, 30, C.coral, false),
  'starlight-peaks': () => r(0, 0, 512, 512, 0, vg([[0, '#6A5CB0'], [1, '#DCC9F2']])) + scatter(7, 16, 20, 490, 30, 220, (x, y, q) => star4(x, y, 7 + q * 12, '#fff')) + hill('M20 400 L180 170 L280 310 L370 200 L500 400 Z', '#B4A3E6', '#9C88D6') + p('M180 170 L128 246 Q156 232 180 254 Q204 230 228 238 Z M370 200 L326 254 Q350 244 370 262 Q392 240 410 252 Z', '#fff') + hill('M0 380 C160 330 320 390 512 350 V512 H0 Z', '#FBF9FF', '#DDD3F6') + observatory(270, 420, 0.7),
};
const badge = (id) => `<clipPath id="ring"><circle cx="256" cy="256" r="228"/></clipPath><g clip-path="url(#ring)">${badges[id]()}</g><circle cx="256" cy="256" r="228" fill="none" stroke="#FFF6E9" stroke-width="34"/><circle cx="256" cy="256" r="244" fill="none" stroke="${C.ink}" stroke-width="11"/><circle cx="256" cy="256" r="210" fill="none" stroke="${C.ink}" stroke-width="7" stroke-opacity=".35"/>`;

/** One room, three lights. The cushion sits at 50% / 81% and nothing overlaps the space above it. */
const room = (t) => {
  const v = { day: { wall: '#FFE7D6', wall2: '#FFF3E4', floor: '#EFC9A4', sky: ['#9ADAF5', '#E8F8FD'], rug: C.coral, cush: C.mint, dim: 0 }, evening: { wall: '#F9C9B4', wall2: '#FFDDBF', floor: '#D9A283', sky: ['#FF9A7E', '#FFD9A0'], rug: '#EF7F78', cush: '#F6B48C', dim: 0.05 }, night: { wall: '#7C73B4', wall2: '#978CC9', floor: '#6E6299', sky: ['#38346E', '#6A5FAE'], rug: '#8F80CF', cush: '#A9BCEB', dim: 0.1 } }[t];
  const night = t === 'night'; const wood = night ? '#8A74A0' : '#C99070';
  let o = r(0, 0, W, 1370, 0, vg([[0, v.wall], [1, v.wall2]]));
  for (let x = 30; x < W; x += 90) o += r(x, 0, 34, 1330, 0, '#fff', 'opacity=".13"');
  o += r(0, 1330, W, 590, 0, vg([[0, v.floor], [1, mix(v.floor, '#8A5A6A', 0.18)]])) + [1420, 1530, 1660, 1810].map((y) => L(`M0 ${y} H${W}`, C.ink, 5, 'opacity=".1"')).join('') + soft(`M-20 1310 H1100 V1352 H-20 Z`, mix(v.wall2, '#ffffff', 0.45), 6);
  // window, right
  o += soft('M640 1130 V760 C640 640 740 590 815 590 C890 590 990 640 990 760 V1130 Z', '#FFF9F0', 9) + `<clipPath id="win"><path d="M670 1104 V764 C670 668 752 622 815 622 C878 622 960 668 960 764 V1104 Z"/></clipPath><g clip-path="url(#win)">` + r(640, 590, 360, 540, 0, vg([[0, v.sky[0]], [1, v.sky[1]]]))
    + (night ? scatter(5, 18, 660, 980, 620, 1000, (x, y, q) => star4(x, y, 6 + q * 9, '#fff')) + e(870, 740, 44, 44, '#FFF6D8') + e(890, 728, 38, 38, '#4A4585') : t === 'evening' ? e(800, 960, 66, 66, '#FFF0C2') + cloud(890, 760, 0.6, '#FFE3CF') : cloud(760, 760, 0.6) + cloud(910, 850, 0.46))
    + hill('M640 1030 C740 960 860 1040 1000 980 V1140 H640 Z', night ? '#5A639F' : '#A9E0AE', night ? '#4C5490' : '#86CF9A') + '</g>' + L('M815 622 V1104 M670 866 H960', '#FFF9F0', 16) + L('M815 622 V1104 M670 866 H960', C.ink, 4, 'opacity=".3"') + soft('M616 1120 H1014 V1156 H616 Z', '#FFF9F0', 8);
  o += soft('M640 570 C610 760 640 900 584 1010 C566 900 560 700 590 570 Z', C.coral, 8) + soft('M990 570 C1020 760 990 900 1046 1010 C1066 900 1070 700 1040 570 Z', C.coral, 8) + L('M560 566 H1070', C.ink, 18, 'opacity=".7"');
  o += G(soft('M-34 0 L-26 -56 H26 L34 0 Z', C.lav, 7) + leaf(-4, -56, 0.7, -34, '#7FD9A8', false) + leaf(6, -56, 0.9, 6, '#7FD9A8', false) + leaf(8, -56, 0.64, 46, '#7FD9A8', false), 'translate(700 1120)');
  // the old clock, missing its hours
  o += e(150, 1532, 120, 20, C.ink, 'opacity=".14"') + G(soft('M-86 0 V-400 C-86 -482 86 -482 86 -400 V0 Z', wood, 10) + soft('M-104 0 H104 V30 H-104 Z', wood, 9) + e(0, -372, 68, 68, '#FFF9F0', `stroke="${C.ink}" stroke-opacity=".6" stroke-width="9"`) + L('M0 -372 V-408 M0 -372 L24 -356', C.ink, 8) + soft('M-50 -276 H50 V-50 Q0 -26 -50 -50 Z', night ? '#5F5790' : '#F9DCC0', 8) + L('M0 -276 V-150', C.gold, 8) + e(0, -130, 30, 30, C.gold, `stroke="${C.ink}" stroke-opacity=".6" stroke-width="8"`) + star5(0, -130, 13, '#fff', false), 'translate(150 1500)');
  // shelf
  o += soft('M300 900 H520 V926 H300 Z', wood, 8) + soft('M326 900 V826 H352 V900 Z', C.sky, 6) + soft('M352 900 V812 H380 V900 Z', C.pink, 6) + soft('M380 900 V836 H404 V900 Z', C.gold, 6) + soft('M438 900 C420 890 420 850 446 846 H480 C506 850 506 890 488 900 Z', '#FFF1DC', 7) + L('M504 860 q26 4 4 28', C.ink, 7, 'opacity=".55"');
  // fairy lights
  o += L('M0 330 Q270 470 540 340 Q810 470 1080 330', C.ink, 5, 'opacity=".4"') + [80, 190, 300, 410, 670, 780, 890, 1000].map((x, i) => { const u = (x % 540) / 540; const y = 335 + 4 * 66 * u * (1 - u); const c = [C.gold, C.pink, C.mint, C.sky][i % 4]; return (t === 'day' ? '' : `<circle cx="${x}" cy="${y + 18}" r="70" fill="${rg([[0, '#FFE9A8', 0.8], [1, '#FFE9A8', 0]])}"/>`) + e(x, y + 18, 14, 19, c, `stroke="${C.ink}" stroke-opacity=".45" stroke-width="5"`); }).join('');
  // lamp and big plant at the edges
  o += L('M400 1300 V1060', C.ink, 0) + G(L('M0 0 V-300', C.ink, 20, 'opacity=".6"') + soft('M-60 6 Q0 -22 60 6 Z', wood, 7) + (t === 'day' ? '' : `<circle cx="0" cy="-330" r="330" fill="${rg([[0, '#FFE9A8', night ? 0.5 : 0.85], [1, '#FFE9A8', 0]])}"/>`) + soft('M-74 -290 L-44 -400 H44 L74 -290 Q0 -266 -74 -290 Z', t === 'day' ? '#FFF1DC' : '#FFE59A', 8), 'translate(400 1420)');
  o += G([-62, 62, -30, 30, 0].map((a, i) => G(soft(`M0 0 C-52 -40 -50 -130 0 ${-170 - (i % 2) * 30} C50 -130 52 -40 0 0 Z`, night ? '#6FB6A8' : i > 1 ? '#8FDDAE' : '#74C898', 9) + L('M0 -20 V-120', C.ink, 5, 'opacity=".25"'), `translate(0 -90) rotate(${a})`)).join('') + soft('M-70 -104 H70 L52 20 Q0 34 -52 20 Z', C.coral, 9) + L('M-62 -66 H62', '#fff', 9, 'opacity=".6"'), 'translate(980 1440)');
  // rug, then cushion
  o += e(540, 1640, 440, 150, mix(v.rug, '#ffffff', 0.2), `stroke="${C.ink}" stroke-opacity=".5" stroke-width="9"`) + e(540, 1640, 392, 126, 'none', 'stroke="#fff" stroke-width="12" stroke-dasharray="34 24" stroke-linecap="round" opacity=".85"')
    + `<clipPath id="cush"><path d="M300 1590 C270 1530 330 1500 540 1500 C750 1500 810 1530 780 1590 C810 1660 740 1690 540 1690 C340 1690 270 1660 300 1590 Z"/></clipPath>` + soft('M300 1590 C270 1530 330 1500 540 1500 C750 1500 810 1530 780 1590 C810 1660 740 1690 540 1690 C340 1690 270 1660 300 1590 Z', v.cush, 10)
    + `<g clip-path="url(#cush)" opacity=".5">${[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [0, 1, 2].map((j) => ((i + j) % 2 ? '' : r(270 + i * 68, 1496 + j * 66, 68, 66, 4, '#fff')))).join('')}</g>` + L('M330 1560 Q540 1620 750 1560', C.ink, 6, 'opacity=".18"');
  o += r(0, 0, W, H, 0, night ? '#2F2A66' : '#7A3A3A', `opacity="${v.dim}"`);
  return o;
};

const cookieHeart = 'M0 34 C-44 4 -34 -32 -12 -28 C-4 -26 0 -18 0 -14 C0 -18 4 -26 12 -28 C34 -32 44 4 0 34 Z';
const plate = (c = '#FFF6E9') => e(256, 416, 176, 32, C.ink, 'opacity=".12"') + P('M96 330 C96 330 116 426 256 426 C396 426 416 330 416 330 Z', c) + E(256, 330, 164, 40, mix(c, '#ffffff', 0.4));
/** A round pillow tucked under a scalloped blanket, tied with a bow. */
const orb = (body, blanket, bow, deco) => e(256, 448, 124, 16, C.ink, 'opacity=".12"') + E(256, 280, 166, 162, body)
  + L('M256 442 C206 400 196 330 208 280 M256 442 C306 400 316 330 304 280', C.ink, 6, 'opacity=".16"')
  + G(p(cookieHeart, '#fff', `stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"`), 'translate(256 366) scale(1.15)')
  + P('M88 268 C84 160 164 112 256 112 C348 112 428 160 424 268 C420 306 372 308 362 278 C356 316 304 318 294 286 C288 322 224 322 218 286 C208 318 156 316 150 278 C140 308 92 306 88 268 Z', blanket)
  + L('M112 236 C124 168 186 138 256 138 C326 138 388 168 400 236', '#fff', 8, 'stroke-dasharray="16 18" opacity=".9"') + shine(168, 190, 30, 14, -40)
  + P('M256 106 C226 58 172 62 170 98 C168 134 222 140 256 106 Z', bow) + P('M256 106 C286 58 340 62 342 98 C344 134 290 140 256 106 Z', bow) + E(256, 108, 21, 19, bow) + deco;
const bottle = (fill, deco = '') => e(256, 446, 110, 15, C.ink, 'opacity=".12"') + P('M212 150 H300 V206 C356 230 384 276 384 330 C384 402 330 440 256 440 C182 440 128 402 128 330 C128 276 156 230 212 206 Z', '#F4FBFF') + `<clipPath id="b"><path d="M144 306 C200 286 300 330 368 300 C374 390 330 426 256 426 C182 426 138 390 144 306 Z"/></clipPath>` + `<g clip-path="url(#b)">${fill}</g>` + R(198, 86, 116, 70, 20, '#D9A877') + shine(178, 290, 14, 42, 18) + deco;
const items = {
  'berry-snack': () => plate('#BFE3F8') + [[186, 292], [326, 292], [256, 304], [220, 246], [292, 246], [256, 200]].map(([x, y]) => E(x, y, 44, 42, '#F2607A') + shine(x - 14, y - 16, 12, 7)).join('') + leaf(262, 172, 0.7, 40) + leaf(250, 172, 0.6, -40),
  'honey-cake': () => e(256, 440, 190, 24, C.ink, 'opacity=".12"') + E(256, 412, 196, 36, '#fff') + P('M112 220 V390 C112 430 400 430 400 390 V220 Z', '#F6C77D') + L('M112 288 C170 322 342 322 400 288 M112 344 C170 378 342 378 400 344', '#FFF9F0', 20) + P('M112 220 C112 170 400 170 400 220 C400 244 392 270 376 270 C358 270 362 244 340 246 C318 248 326 300 300 300 C276 300 282 254 256 256 C232 258 236 282 214 282 C190 282 196 244 172 246 C152 248 154 268 136 268 C118 266 112 244 112 220 Z', '#FFB73D') + shine(200, 206, 40, 10, -4) + E(256, 168, 30, 30, C.coral) + leaf(262, 144, 0.36, 30, '#7FD9A8', false),
  'veggie-bento': () => e(256, 444, 180, 18, C.ink, 'opacity=".12"') + R(82, 180, 348, 250, 48, C.coral) + R(112, 210, 288, 190, 30, '#FFF9F0') + L('M250 214 V396', C.ink, 9) + L('M254 304 H396', C.ink, 9) + e(180, 304, 48, 72, '#fff') + scatter(9, 18, 140, 220, 240, 370, (x, y) => e(x, y, 6, 4, '#E8DCCB')) + E(180, 304, 15, 15, '#F2607A') + star5(296, 258, 28, '#FF9A4D', true, 0, 8) + star5(354, 262, 28, '#FF9A4D', true, 12, 8) + E(298, 354, 27, 24, '#7FD9A8') + E(350, 354, 27, 24, '#7FD9A8') + L('M190 150 L330 90 M206 170 L350 116', C.ink, 20) + L('M190 150 L330 90 M206 170 L350 116', '#D9A877', 6),
  'star-fruit': () => `<circle cx="256" cy="256" r="240" fill="${rg([[0, '#FFF3B0', 0.95], [1, '#FFF3B0', 0]])}"/>` + star5(256, 272, 172, '#FFD84F') + star5(256, 274, 88, '#FFF0A8', false) + shine(194, 196, 30, 14, -40) + eyes(262, 270, 40, 0.85, { iris: '#c98a2a' }) + L('M250 306 q12 12 24 0', C.ink, 7) + e(204, 302, 17, 10, '#FF9A8A', 'opacity=".6"') + e(316, 302, 17, 10, '#FF9A8A', 'opacity=".6"') + leaf(256, 112, 0.5, 24) + star4(424, 128, 28) + star4(90, 150, 22) + star4(420, 398, 20),
  'cozy-orb': () => orb('#FFF1DC', '#FFB3C1', C.coral, ''),
  'great-orb': () => orb('#D9CEF7', '#8ECDF0', C.lav, [[250, 200], [330, 220], [186, 244]].map(([x, y]) => star4(x, y, 18, '#fff')).join('')),
  'ultra-orb': () => orb('#FFB3A6', '#FFCB52', C.coral, star4(300, 200, 28) + star4(214, 236, 18) + star4(368, 246, 15) + star4(438, 92, 36, C.gold) + star4(70, 130, 24, C.gold) + star4(446, 396, 24, C.coral)),
  'mini-potion': () => bottle(r(100, 260, 300, 200, 0, g('#FF9DB5')), G(p(cookieHeart, '#fff'), 'translate(256 366) scale(1.1)') + e(310, 340, 9, 9, '#fff', 'opacity=".7"')),
  'full-tonic': () => bottle(['#FF8A7A', '#FFC06E', '#FFE98A', '#8FE3C0', '#8ECDF0', '#B8A9E8'].map((c, i) => r(100, 288 + i * 24, 300, 26, 0, c)).join(''), star4(256, 364, 34) + star4(392, 146, 22, C.gold) + star4(110, 190, 18, C.gold)),
  'revive-feather': () => `<circle cx="256" cy="256" r="230" fill="${rg([[0, '#FFF3B0', 0.8], [1, '#FFF3B0', 0]])}"/>` + G(P('M0 190 C-10 120 -84 80 -82 -30 C-80 -130 -20 -180 26 -200 C70 -120 96 -40 66 40 C50 90 14 120 0 190 Z', '#FFE9B0') + p('M4 100 C-40 60 -58 20 -56 -30 C-54 -100 -20 -146 16 -168 C0 -80 -4 0 4 100 Z', '#FFB9A6', 'opacity=".7"') + L('M0 216 C2 120 2 -40 20 -150 M4 60 L-40 20 M4 60 L46 12 M6 0 L-46 -46 M6 0 L56 -50', C.ink, 7, 'opacity=".6"'), 'translate(250 256) rotate(24)') + star4(118, 150, 26, C.gold) + star4(404, 380, 22, C.gold),
  'yarn-ball': () => e(256, 440, 130, 16, C.ink, 'opacity=".12"') + L('M346 376 C400 440 440 380 456 424', C.ink, 26) + L('M346 376 C400 440 440 380 456 424', C.coral, 10) + E(240, 270, 164, 160, C.coral) + L('M106 208 C190 170 300 180 392 246 M86 266 C180 226 300 240 398 312 M100 330 C180 290 280 310 360 376 M206 118 C300 160 350 230 372 350 M150 146 C240 200 290 290 304 412', '#C65F62', 9, 'opacity=".65"') + shine(172, 176, 34, 16, -36),
  'bubble-wand': () => L('M150 440 L268 264', C.ink, 36) + L('M150 440 L268 264', C.lav, 16) + `<circle cx="312" cy="196" r="84" fill="#DFF5FF" fill-opacity=".7" stroke="${C.ink}" stroke-width="40"/><circle cx="312" cy="196" r="84" fill="none" stroke="${C.mint}" stroke-width="18"/>` + p('M264 176 a56 56 0 0 1 44 -34', 'none', 'stroke="#fff" stroke-width="13" stroke-linecap="round"') + [[126, 190, 48], [196, 92, 32], [416, 340, 40], [90, 300, 24]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#CDEBFA" fill-opacity=".75" stroke="${C.ink}" stroke-width="9"/>` + e(x - q * 0.35, y - q * 0.35, q * 0.24, q * 0.16, '#fff')).join(''),
  brush: () => G(R(-28, 60, 56, 170, 28, C.lav) + [-60, -36, -12, 12, 36, 60].map((x) => L(`M${x} -110 V-176`, C.ink, 20) + L(`M${x} -110 V-176`, '#FFF1DC', 8)).join('') + R(-92, -124, 184, 200, 74, C.lav) + G(p(cookieHeart, '#fff'), 'translate(0 -16) scale(1.3)'), 'translate(256 262) rotate(32)') + star4(116, 170, 24, C.gold) + star4(420, 390, 20, C.gold),
  'music-box': () => e(256, 446, 180, 18, C.ink, 'opacity=".12"') + P('M112 232 L144 104 H400 L400 232 Z', '#F9D5E2') + p('M140 214 L162 126 H380 V214 Z', '#FFF3F7') + R(92, 230, 328, 200, 34, C.pink) + L('M94 282 H418', C.ink, 7, 'opacity=".3"') + G(p(cookieHeart, C.gold, `stroke="${C.ink}" stroke-width="5"`), 'translate(256 350) scale(1.4)') + L('M420 330 H458 V292', C.ink, 13) + E(458, 284, 15, 15, C.gold) + E(264, 206, 19, 26, C.lav) + E(264, 164, 21, 20, '#FFF1DC') + L('M96 150 V76 L142 64 V134', C.ink, 10) + E(82, 152, 17, 13, C.ink) + E(128, 138, 17, 13, C.ink),
  'power-snack': () => e(256, 440, 120, 15, C.ink, 'opacity=".12"') + P('M256 84 C330 84 420 250 420 340 C420 420 360 436 256 436 C152 436 92 420 92 340 C92 250 182 84 256 84 Z', '#FFF9F0') + P('M176 436 V330 C176 310 336 310 336 330 V436 Z', '#5B5470') + p('M262 150 L214 236 H252 L238 304 L304 208 H264 L284 150 Z', '#FF8A5C', `stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"`) + shine(180, 210, 16, 40, 28),
  'guard-cookie': () => e(256, 446, 130, 15, C.ink, 'opacity=".12"') + P('M256 74 C310 106 368 118 420 116 C428 250 390 380 256 438 C122 380 84 250 92 116 C144 118 202 106 256 74 Z', '#E0AC74') + L('M256 116 C300 138 344 150 384 152 C386 254 354 344 256 394 C158 344 126 254 128 152 C168 150 212 138 256 116 Z', '#FFF6E9', 12, 'stroke-dasharray="4 24"') + [[190, 206], [320, 214], [236, 312], [300, 304], [256, 172]].map(([x, y]) => E(x, y, 17, 15, '#7A4A3E')).join('') + G(p(cookieHeart, C.coral, `stroke="${C.ink}" stroke-width="5"`), 'translate(254 244) scale(1.1)'),
  'swift-candy': () => G(P('M-96 0 L-196 -76 L-176 0 L-196 76 Z', C.mint) + P('M96 0 L196 -76 L176 0 L196 76 Z', C.mint) + E(0, 0, 114, 98, C.mint) + `<clipPath id="k"><ellipse rx="108" ry="92"/></clipPath><g clip-path="url(#k)">${L('M-80 110 C-60 30 -40 -30 -60 -110 M0 110 C20 30 40 -30 20 -110 M80 110 C100 30 110 -30 96 -110', '#fff', 26)}</g>` + shine(-46, -50, 28, 13, -30), 'translate(256 256) rotate(-24)') + L('M72 398 h70 M50 436 h110', C.ink, 11, 'opacity=".4"'),
  'pocket-hourglass': () => `<circle cx="256" cy="256" r="236" fill="${rg([[0, '#E6DBFF', 0.9], [1, '#E6DBFF', 0]])}"/>` + P('M156 116 C156 216 236 226 236 256 C236 286 156 296 156 396 H356 C356 296 276 286 276 256 C276 226 356 216 356 116 Z', '#EAF7FF') + p('M182 176 C196 214 246 224 256 250 C266 224 316 214 330 176 Q256 196 182 176 Z M256 256 V340 M174 386 C176 346 226 336 256 326 C286 336 336 346 338 386 Z', C.gold) + L('M256 250 V336', C.gold, 8) + R(126, 74, 260, 46, 22, '#C99070') + R(126, 392, 260, 46, 22, '#C99070') + star4(256, 368, 17) + shine(190, 156, 9, 24, 10) + star4(420, 160, 28, C.gold) + star4(92, 340, 24, C.lav) + L('M424 236 A180 180 0 0 1 400 360', C.lav, 13) + L('M88 276 A180 180 0 0 1 112 152', C.lav, 13),
};

// UI icons: 96 x 96, ink line + one accent, 6px stroke
const I = (d, fill = 'none', w = 6) => `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ic = (x, y, rad, fill = 'none', w = 6) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}"/>`;
const dot = (x, y, q, c = C.ink) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}"/>`;
const heartD = 'M48 80 C10 54 14 22 33 20 C42 19 47 26 48 31 C49 26 54 19 63 20 C82 22 86 54 48 80 Z';
const starD = 'M48 13 L58.500 36 L83 39 L65 56 L70 81 L48 68.500 L26 81 L31 56 L13 39 L37.500 36 Z';
const orbI = (c) => ic(48, 54, 31, '#FFF6E9') + I('M17 52 C18 14 78 14 79 52 C77 62 67 61 65 54 C62 63 52 63 48 55 C44 63 34 63 31 54 C29 61 19 62 17 52 Z', c, 5) + I('M48 21 C40 6 26 10 28 18 C30 26 42 26 48 21 C54 26 66 26 68 18 C70 10 56 6 48 21 Z', C.coral, 5);
const T = (c, inner) => ic(48, 48, 38, c) + inner;
const ui = {
  home: () => I('M14 46 L48 16 L82 46') + I('M23 42 V78 H73 V42 L48 20 Z', '#FFF6E9') + I('M40 78 V58 Q48 48 56 58 V78 Z', C.coral),
  map: () => I('M12 26 L36 16 L60 26 L84 16 V70 L60 80 L36 70 L12 80 Z', '#FFF6E9') + I('M36 16 V70 M60 26 V80', 'none', 4) + I('M48 60 C36 46 38 34 48 34 C58 34 60 46 48 60 Z', C.mint, 5),
  party: () => `<path d="M48 44 C62 44 74 62 70 72 C66 82 56 76 48 76 C40 76 30 82 26 72 C22 62 34 44 48 44 Z" fill="${C.lav}" stroke="${C.ink}" stroke-width="6"/>` + [[20, 44, 8, 10], [36, 26, 8, 11], [60, 26, 8, 11], [76, 44, 8, 10]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${C.lav}" stroke="${C.ink}" stroke-width="6"/>`).join(''),
  collection: () => I('M48 26 C38 16 22 16 12 20 V74 C24 70 38 72 48 80 C58 72 72 70 84 74 V20 C74 16 58 16 48 26 Z', '#FFF6E9') + I('M48 26 V80') + `<path d="M66 32 V54 L72 48 L78 54 V31" fill="${C.sky}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>` + I('M22 36 H36 M22 48 H36', 'none', 5),
  shop: () => I('M20 34 H76 L82 80 H14 Z', C.gold) + I('M34 44 V28 C34 8 62 8 62 28 V44'),
  heart: () => I(heartD, C.coral) + `<path d="M28 34 q2 -6 8 -7" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  carrot: () => I('M50 26 C34 22 26 30 26 42 C26 60 40 76 50 86 C62 76 74 60 74 42 C74 30 66 22 50 26 Z', '#FF9A4D') + I('M28 46 H42 M60 58 H70 M36 64 H46', 'none', 5) + I('M50 26 C44 16 36 12 30 12 M50 26 V8 M50 26 C56 16 64 12 70 12', 'none', 6),
  moon: () => I('M58 14 C28 18 18 48 32 68 C46 88 76 84 84 62 C60 70 42 44 58 14 Z', C.lav) + dot(74, 26, 4, C.ink),
  star: () => I(starD, C.gold),
  coin: () => ic(48, 48, 34, C.gold) + `<circle cx="48" cy="48" r="23" fill="none" stroke="${C.ink}" stroke-opacity=".35" stroke-width="4"/>` + I('M48 60 C34 50 38 38 45 39 C47 39 48 42 48 43 C48 42 49 39 51 39 C58 38 62 50 48 60 Z', '#fff', 4),
  gem: () => I('M28 18 H68 L86 42 L48 84 L10 42 Z', C.sky) + I('M10 42 H86 M34 42 L48 84 L62 42 L48 18 Z', 'none', 4),
  feed: () => I('M14 46 H82 C82 68 66 80 48 80 C30 80 14 68 14 46 Z', C.coral) + I('M36 32 C30 26 42 22 36 14 M52 32 C46 26 58 22 52 14', 'none', 6) + I('M30 80 H66'),
  play: () => ic(46, 50, 32, C.mint) + I('M18 40 C34 32 56 36 76 56 M16 58 C32 50 50 54 64 76 M34 22 C52 32 64 48 66 74', 'none', 5) + I('M76 68 C82 78 88 70 90 80'),
  train: () => I('M32 48 H64', 'none', 10) + I('M22 28 H34 V68 H22 Z M62 28 H74 V68 H62 Z', C.lav) + I('M12 38 V58 M84 38 V58', 'none', 8),
  rest: () => I('M44 24 C22 30 16 54 28 70 C42 86 66 80 72 62 C52 66 38 46 44 24 Z', C.sky) + I('M58 20 H76 L60 38 H78', 'none', 6),
  groom: () => I('M14 30 C14 20 22 16 30 16 H66 C76 16 82 22 82 30 V44 H14 Z', C.lav) + I('M22 44 V62 M35 44 V66 M48 44 V68 M61 44 V66 M74 44 V62', 'none', 6) + I('M26 82 Q48 90 70 82', 'none', 5),
  explore: () => ic(48, 48, 34, '#FFF6E9') + I('M64 32 L54 54 L32 64 L42 42 Z', C.coral, 5) + dot(48, 48, 4) + I('M48 14 V20 M48 76 V82 M14 48 H20 M76 48 H82', 'none', 5),
  fight: () => [1, -1].map((s) => `<g transform="translate(48 48) scale(${s} 1) rotate(45)">` + `<path d="M-8 -40 Q0 -50 8 -40 V14 H-8 Z" fill="${s > 0 ? C.coral : '#FFF6E9'}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>` + I('M-18 16 H18') + I('M0 18 V36', 'none', 9) + '</g>').join(''),
  catch: () => orbI(C.pink),
  item: () => I('M38 14 H58 V32 C72 38 78 50 78 60 C78 76 66 84 48 84 C30 84 18 76 18 60 C18 50 24 38 38 32 Z', '#FFF6E9') + `<path d="M22 58 C36 50 58 66 74 57 C76 72 64 80 48 80 C32 80 21 73 22 58 Z" fill="${C.mint}"/>` + I('M32 14 H64'),
  run: () => I('M12 34 H56 C70 34 70 14 56 14 C48 14 46 20 46 24 M12 50 H74 C90 50 90 72 74 72 C66 72 64 66 64 62 M12 66 H42 C54 66 54 84 42 84 C36 84 34 80 34 76', 'none', 7),
  fire: () => T('#FFB9A8', I('M48 76 C28 76 24 56 36 42 C38 50 44 48 44 42 C44 30 50 24 56 20 C56 34 72 40 70 56 C68 70 60 76 48 76 Z', C.coral, 5)),
  water: () => T('#C6E7FA', I('M48 18 C36 36 28 46 28 56 C28 68 36 76 48 76 C60 76 68 68 68 56 C68 46 60 36 48 18 Z', '#6FB8EA', 5)),
  grass: () => T('#CFF4E3', I('M24 68 C18 34 44 22 74 26 C76 56 58 78 30 68 Z', '#6FD3A4', 5) + I('M26 72 C36 56 48 46 60 40', 'none', 5)),
  electric: () => T('#FFF0B8', I('M54 16 L28 52 H46 L40 80 L68 42 H50 Z', '#FFC93C', 5)),
  ice: () => T('#E6F7FD', [0, 60, 120].map((a) => `<g transform="rotate(${a} 48 48)">` + `<path d="M48 20 V76 M40 27 L48 35 L56 27 M40 69 L48 61 L56 69" fill="none" stroke="#4E9FD0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')),
  earth: () => T('#F0DEC9', I('M20 68 L40 30 L54 52 L62 42 L78 68 Z', '#C08F63', 5)),
  shadow: () => T('#D9CFF5', I('M56 22 C32 24 24 48 36 64 C46 78 66 76 74 62 C54 64 44 42 56 22 Z', '#7D69C0', 5)),
  light: () => T('#FFF6D6', [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a} 48 48)">${I('M48 14 V22', 'none', 6)}</g>`).join('') + ic(48, 48, 15, C.gold, 5)),
  lock: () => I('M30 44 V32 C30 10 66 10 66 32 V44') + I('M20 44 H76 V82 H20 Z', C.gold) + dot(48, 60, 5) + I('M48 62 V70'),
  check: () => ic(48, 48, 36, C.mint) + I('M30 49 L43 62 L67 36', 'none', 9),
  close: () => I('M26 26 L70 70 M70 26 L26 70', 'none', 11),
  back: () => I('M58 22 L32 48 L58 74', 'none', 11),
  plus: () => I('M48 20 V76 M20 48 H76', 'none', 11),
  sparkle: () => `<path d="M44 14 Q49 43 78 48 Q49 53 44 82 Q39 53 10 48 Q39 43 44 14 Z" fill="${C.gold}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>` + I('M76 14 V30 M68 22 H84', 'none', 5),
  'evolution-arrow': () => I('M12 38 H50 V20 L84 48 L50 76 V58 H12 Z', C.mint),
  gift: () => I('M18 46 H78 V82 H18 Z', C.coral) + I('M12 30 H84 V46 H12 Z', '#FFF6E9') + I('M48 30 V82') + I('M48 30 C24 30 26 8 40 14 C46 17 48 26 48 30 C48 26 50 17 56 14 C70 8 72 30 48 30 Z', C.gold, 5),
  gear: () => [0, 45, 90, 135].map((a) => `<g transform="rotate(${a} 48 48)">${I('M48 12 V84', 'none', 16)}</g>`).join('') + ic(48, 48, 24, C.lav) + ic(48, 48, 8, '#FFF6E9', 5),
  'sound-on': () => I('M14 38 H28 L48 20 V76 L28 58 H14 Z', C.sky) + I('M60 36 Q68 48 60 60 M70 26 Q86 48 70 70'),
  'sound-off': () => I('M14 38 H28 L48 20 V76 L28 58 H14 Z', '#E7DDF0') + I('M62 38 L82 58 M82 38 L62 58', 'none', 7),
};
/** Room keepsakes, one from each age. Each stands on the bottom edge of its square. */
const floorShade = e(256, 486, 150, 18, C.ink, 'opacity=".14"');
const decor = {
  'sunflower-jug': () => floorShade + L('M236 300 C226 220 190 190 172 160 M262 300 C262 210 268 170 270 110 M284 300 C300 230 340 216 356 190', '#5DB487', 16) + leaf(212, 236, 0.62, -70) + leaf(296, 250, 0.6, 70)
    + [[166, 150, 44], [270, 92, 52], [362, 180, 42]].map(([x, y, s]) => flower(x, y, s, '#FFD15C', '#8A5A4A', 9)).join('')
    + P('M176 290 H336 C330 330 380 360 372 420 C366 470 330 482 256 482 C182 482 146 470 140 420 C132 360 182 330 176 290 Z', C.sky) + L('M150 396 q18 -22 36 0 q18 22 36 0 q18 -22 36 0 q18 22 36 0 q18 -22 36 0 q16 20 32 0', '#fff', 11) + shine(188, 372, 12, 26, 20),
  'warm-kiln': () => floorShade + P('M196 120 H316 V60 C316 44 196 44 196 60 Z', '#C98A74') + P('M80 482 V300 C80 180 160 110 256 110 C352 110 432 180 432 300 V482 Z', '#F0A080') + L('M100 260 H180 M332 260 H412 M90 360 H138 M374 360 H424 M196 176 H316', C.ink, 7, 'opacity=".28"')
    + P('M156 482 V360 C156 270 356 270 356 360 V482 Z', '#5b3a4c') + flame(230, 478, 1.05, -6) + flame(292, 480, 0.8, 8) + shine(146, 208, 30, 14, -48),
  'lamplighter-lantern': () => floorShade + P('M196 470 C196 452 236 446 240 430 V210 H272 V430 C276 446 316 452 316 470 Z', '#7C6BB0') + `<circle cx="256" cy="150" r="150" fill="${rg([[0, '#FFE9A8', 0.95], [1, '#FFE9A8', 0]])}"/>` + P('M196 92 H316 L340 214 H172 Z', '#FFF3C4') + flame(256, 200, 0.62) + L('M226 92 L216 214 M286 92 L296 214', C.ink, 7) + P('M176 92 C196 44 316 44 336 92 Z', '#7C6BB0') + E(256, 40, 15, 15, C.gold) + R(160, 208, 192, 26, 12, '#7C6BB0'),
  'bottle-ship': () => floorShade + R(120, 440, 272, 40, 14, '#C99070') + P('M70 316 C70 236 130 206 220 206 H350 C376 206 380 260 432 260 H462 V350 H432 C380 350 376 424 350 424 H220 C130 424 70 396 70 316 Z', '#EAF8FF') + p('M84 344 C130 326 170 360 220 344 C270 328 310 360 372 342 C370 396 356 414 344 414 H220 C140 414 92 394 84 344 Z', '#8ECDF0')
    + P('M150 334 H312 C304 372 284 378 230 378 C178 378 160 368 150 334 Z', '#D9A078') + L('M230 334 V228', C.ink, 9) + P('M238 232 C292 246 296 306 290 322 H238 Z', '#FFFFFF') + P('M222 244 C184 262 176 306 178 322 H222 Z', C.pink) + R(446, 252, 40, 106, 12, '#C99070') + shine(140, 246, 36, 11, -18),
  'first-snow-globe': () => floorShade + `<circle cx="256" cy="230" r="176" fill="#DDF1FC" stroke="${C.ink}" stroke-width="11"/>` + `<clipPath id="gl"><circle cx="256" cy="230" r="170"/></clipPath><g clip-path="url(#gl)">${p('M60 320 C150 270 220 330 300 296 C370 270 420 300 460 320 V430 H60 Z', '#fff')}${G(P('M0 0 L-58 0 L-34 -44 H-48 L-20 -86 H-32 L0 -134 L32 -86 H20 L48 -44 H34 L58 0 Z', '#7CCFB0'), 'translate(196 330)')}${R(270, 262, 90, 70, 8, '#FFD9B0')}${P('M254 268 L315 208 L376 268 Z', C.coral)}${r(302, 290, 28, 42, 6, '#8A5A6A')}</g>` + [[150, 160], [220, 110], [300, 140], [360, 190], [262, 186], [330, 96], [130, 236]].map(([x, y]) => e(x, y, 9, 9, '#fff')).join('') + shine(168, 128, 38, 15, -42) + P('M130 392 H382 L410 482 H102 Z', '#B8A9E8') + star5(256, 438, 24, C.gold, true, 0, 7),
};
const smallHeart = (x, y, s, rot) => G(p(cookieHeart, C.coral, `stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"`) + e(-12, -10, 5, 4, '#fff'), `translate(${x} ${y}) rotate(${rot}) scale(${s})`);
const effects = {
  'heart-burst': () => smallHeart(256, 150, 2.1, 0) + smallHeart(120, 230, 1.4, -16) + smallHeart(398, 220, 1.5, 14) + smallHeart(180, 360, 1.1, -8) + smallHeart(336, 370, 1.2, 10),
  'zzz-float': () => [[120, 330, 1], [230, 210, 1.4], [350, 60, 1.9]].map(([x, y, s]) => G(L('M0 0 H60 L0 70 H60', C.ink, 30) + L('M0 0 H60 L0 70 H60', C.lav, 13), `translate(${x} ${y}) scale(${s})`)).join(''),
  'level-up-ring': () => `<circle cx="256" cy="256" r="196" fill="none" stroke="${C.ink}" stroke-width="36"/><circle cx="256" cy="256" r="196" fill="none" stroke="${C.gold}" stroke-width="20"/>` + [0, 60, 120, 180, 240, 300].map((a) => { const q = ((a - 90) * Math.PI) / 180; return star5(256 + Math.cos(q) * 196, 256 + Math.sin(q) * 196, 36, '#FFF0A8', true, 0, 9); }).join(''),
  'evolution-glow': () => `<circle cx="256" cy="256" r="250" fill="${rg([[0, '#FFFFFF', 1], [0.35, '#FFF6D0', 0.85], [0.7, '#FFD9E6', 0.35], [1, '#D9CEF7', 0]])}"/>` + Array.from({ length: 12 }, (_, i) => `<path d="M246 256 L236 20 H276 L266 256 Z" fill="#FFF9E0" opacity=".45" transform="rotate(${i * 30} 256 256)"/>`).join(''),
  'catch-shake': () => star4(256, 100, 56, C.gold) + star4(110, 200, 40, C.pink) + star4(404, 200, 40, C.sky) + star4(150, 380, 32, C.mint) + star4(370, 380, 32, C.lav),
  'hit-flash': () => p('M256 40 L300 160 L420 110 L360 224 L480 270 L356 302 L400 430 L284 350 L236 476 L212 344 L84 400 L150 286 L32 236 L156 206 L108 88 L220 160 Z', '#fff', `stroke="${C.ink}" stroke-width="13" stroke-linejoin="round"`) + p('M256 150 L282 216 L350 206 L306 256 L350 300 L284 300 L256 366 L230 302 L164 312 L206 258 L164 206 L232 214 Z', C.gold),
  'heal-sparkle': () => [[256, 150, 1.5], [120, 270, 1.05], [390, 280, 1.15], [226, 390, 0.85]].map(([x, y, s]) => G(p('M-16 -50 H16 V-16 H50 V16 H16 V50 H-16 V16 H-50 V-16 H-16 Z', C.mint, `stroke="${C.ink}" stroke-width="11" stroke-linejoin="round"`), `translate(${x} ${y}) scale(${s})`)).join('') + star4(330, 90, 24) + star4(150, 130, 18),
  'shiny-sparkle': () => [[90, 130, 44], [420, 90, 34], [440, 330, 46], [70, 370, 32], [256, 40, 24]].map(([x, y, s]) => `<g stroke="${C.ink}" stroke-width="7" stroke-linejoin="round">${star4(x, y, s, C.gold)}</g>`).join(''),
};

export function drawAll(draw) {
  for (const [id, fn] of Object.entries(zones)) draw('zones', id, W, H, fn);
  for (const id of Object.keys(badges)) draw('zones', `${id}-badge`, 512, 512, () => badge(id));
  for (const t of ['day', 'evening', 'night']) draw('home', `cozy-room-${t}`, W, H, () => room(t));
  for (const [id, fn] of Object.entries(decor)) draw('home', id, 512, 512, fn);
  for (const [id, fn] of Object.entries(items)) draw('items', id, 512, 512, fn);
  for (const [id, fn] of Object.entries(ui)) draw('ui', id, 96, 96, fn, 6);
  for (const [id, fn] of Object.entries(effects)) draw('effects', id, 512, 512, fn);
}
