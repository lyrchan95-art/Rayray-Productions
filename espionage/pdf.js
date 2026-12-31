// Typesets a story as a small paperback (5.5 x 8.5 in). Every line is broken here
// rather than by jsPDF, so text is justified, chapters open on a fresh page and no
// paragraph leaves one stranded line behind.
const countWords = t => (t.replace(/^\s*\*[\s*]*\*?\s*$/gm, " ").match(/\S*[\p{L}\p{N}]\S*/gu) || []).length;

const smarten = t => t
  .replace(/\s+--\s+|--/g, "\u2014").replace(/\.\.\./g, "\u2026")
  .replace(/(^|[\s(\[\u2014*_])"/gm, "$1\u201c").replace(/"/g, "\u201d")
  .replace(/(^|[\s(\[\u2014\u201c*_])'/gm, "$1\u2018").replace(/'/g, "\u2019");

let fontData;
async function loadFonts() {
  return fontData ??= Promise.all(["Regular", "Italic"].map(async n => {
    const r = await fetch(`fonts/EBGaramond-${n}.ttf`);
    if (!r.ok) throw new Error("The book font did not load. Check your connection and try again.");
    const b = new Uint8Array(await r.arrayBuffer());
    let s = "";
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  })).catch(e => { fontData = undefined; throw e; });
}

async function makePdf(story) {
  const [reg, ital] = await loadFonts();
  const W = 396, H = 612, L = 54, R = 54, TOP = 72, BOT = 66, SIZE = 11.5, LEAD = 15.6, IND = 16;
  const doc = new jspdf.jsPDF({ unit: "pt", format: [W, H], compress: true });
  doc.addFileToVFS("r.ttf", reg); doc.addFont("r.ttf", "G", "normal");
  doc.addFileToVFS("i.ttf", ital); doc.addFont("i.ttf", "G", "italic");
  const font = (style, size) => { doc.setFont("G", style); doc.setFontSize(size); };
  const width = (t, style, size = SIZE) => { font(style, size); return doc.getTextWidth(t); };
  doc.setProperties({ title: story.title, author: story.author, subject: "Espionage fiction" });

  // A word is a list of {t, i} runs, because *emphasis* may cover part of one.
  const words = text => {
    const out = []; let cur = [], it = false;
    for (const part of smarten(text).split(/(\*+|\s+)/)) {
      if (!part) continue;
      if (/^\*+$/.test(part)) it = !it;
      else if (/^\s+$/.test(part)) { if (cur.length) out.push(cur); cur = []; }
      else cur.push({ t: part, i: it ? "italic" : "normal" });
    }
    if (cur.length) out.push(cur);
    return out.map(runs => { runs.forEach(r => r.w = width(r.t, r.i)); return { runs, w: runs.reduce((a, r) => a + r.w, 0) }; });
  };
  const space = width("n n", "normal") - 2 * width("n", "normal");

  // Total-fit line breaking: minimise squared slack over the whole paragraph.
  const breakLines = (ws, indent, measure) => {
    const n = ws.length, best = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(0);
    best[0] = 0;
    for (let i = 0; i < n; i++) {
      if (best[i] === Infinity) continue;
      const room = measure - (i ? 0 : indent); let w = 0;
      for (let j = i; j < n; j++) {
        w += ws[j].w + (j > i ? space : 0);
        if (w > room && j > i) break;
        const gap = (room - w) / Math.max(1, j - i);
        const cost = best[i] + (j === n - 1 ? 0 : gap * gap + 1);
        if (cost < best[j + 1]) { best[j + 1] = cost; from[j + 1] = i; }
      }
    }
    const lines = [];
    for (let e = n; e > 0; e = from[e]) lines.unshift({ ws: ws.slice(from[e], e), first: from[e] === 0, last: e === n });
    return lines;
  };
  const drawLine = (ln, y, indent) => {
    let x = L + (ln.first ? indent : 0);
    const natural = ln.ws.reduce((a, w) => a + w.w, 0), gaps = ln.ws.length - 1;
    const full = (W - R - x - natural) / Math.max(1, gaps);
    const gap = ln.last ? Math.min(space, full) : gaps && full < space * 7 ? full : space;
    for (const w of ln.ws) {
      for (const r of w.runs) { font(r.i, SIZE); doc.text(r.t, x, y); x += r.w; }
      x += gap;
    }
  };
  const centred = (text, y, style, size, lead = size * 1.15) => {
    font(style, size);
    for (const l of doc.splitTextToSize(smarten(text), W - L - R)) { doc.text(l, W / 2, y, { align: "center" }); y += lead; }
    return y;
  };

  // Title page
  let y = centred(story.title || "Untitled", 200, "normal", 32);
  y = centred("A novel of espionage", y + 6, "italic", 13);
  if (story.author) centred(story.author, 470, "normal", 14);

  const bare = new Set([1]);           // pages with no running head
  const newPage = isBare => { doc.addPage(); if (isBare) bare.add(doc.getNumberOfPages()); y = TOP; };
  // Lays text out into pages of positioned lines without drawing anything yet.
  const layout = (text, startY, floor) => {
    const pages = [[]]; let y = startY, flush = true;
    const turn = () => { pages.push([]); y = TOP; };
    for (const p of text.split(/\n+/).map(s => s.trim()).filter(Boolean)) {
      if (/^[*#\s\u2042-]+$/.test(p)) {
        if (y + LEAD * 3 > floor) turn(); else y += LEAD * .5;
        pages.at(-1).push({ y }); y += LEAD * 1.5; flush = true; continue;
      }
      const ind = flush ? 0 : IND, lines = breakLines(words(p), ind, W - L - R);
      lines.forEach((ln, k) => {
        const left = lines.length - k, room = Math.floor((floor - y) / LEAD + 1e-6) + 1;
        const orphan = k === 0 && room === 1 && lines.length > 1 && y > TOP;
        const widow = left === 2 && room === 1 && k > 0 && y > TOP;
        if (room < 1 || orphan || widow) turn();
        pages.at(-1).push({ y, ln, ind }); y += LEAD;
      });
      flush = false;
    }
    return pages;
  };
  const setParagraphs = text => {
    let pages = layout(text, y, H - BOT);
    // A chapter that spills a few lines onto a last page is reset one line deeper to pull them back.
    if (pages.length > 1 && pages.at(-1).length < 4) {
      const deeper = layout(text, y, H - BOT + LEAD);
      if (deeper.length < pages.length || deeper.at(-1).length >= 4) pages = deeper;
    }
    pages.forEach((items, n) => {
      if (n) newPage();
      for (const { y, ln, ind } of items) {
        if (ln) drawLine(ln, y, ind);
        else { font("normal", SIZE); doc.text("*     *     *", W / 2, y, { align: "center" }); }
      }
    });
  };

  story.chapters.filter(c => c.text.trim()).forEach((c, i) => {
    newPage(true);
    centred(String(i + 1), 128, "normal", 15);
    y = centred(c.title || `Chapter ${i + 1}`, 156, "italic", 22) + 34;
    setParagraphs(c.text);
  });

  // The author's note names the real operations behind the twists that were used.
  const real = DECK.filter(d => (story.used || []).includes(d.id));
  if (real.length) {
    newPage(true);
    y = centred("The tradecraft behind the story", 156, "italic", 19) + 30;
    setParagraphs(real.map(d => `*${d.name}.* ${d.real}`).join("\n\n"));
  }

  const pages = doc.getNumberOfPages();
  for (let p = 2; p <= pages; p++) {
    doc.setPage(p); font("normal", 9.5);
    doc.text(String(p - 1), W / 2, H - 34, { align: "center" });
    if (!bare.has(p)) { font("italic", 9.5); doc.text(smarten(p % 2 || !story.author ? story.title : story.author), W / 2, 42, { align: "center" }); }
  }
  return { doc, pages, words: story.chapters.reduce((a, c) => a + countWords(c.text), 0) };
}
