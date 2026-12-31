{
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const STORE = "dead-letter-stories";
const parts = Object.keys(ROLES);

// ---------- state ----------
let stories = [clone(SAMPLE)], cur = stories[0], undo = [], busy = null, sample = null;
let deal = [], dealNotes = {};
const total = s => s.chapters.reduce((a, c) => a + countWords(c.text), 0);
const chap = () => cur.chapters[cur.ch];

function readLocal() { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch { return null; } }
function writeLocal() { try { localStorage.setItem(STORE, JSON.stringify({ open: cur.id, stories: stories.filter(s => !s.sample) })); } catch { } }

// A story is stored privately for the viewer. One write runs at a time.
let db = null, uid = null, saveTimer, saving = false, dirty = new Set();
function touch() {
  if (cur.sample) { cur.sample = false; cur.id = "s" + Date.now().toString(36); }
  cur.updated = Date.now(); dirty.add(cur.id); writeLocal();
  $("saved").textContent = db ? "Saving…" : "Saved in this browser";
  clearTimeout(saveTimer); saveTimer = setTimeout(flush, 1200);
}
async function flush() {
  if (!db || saving) return;
  saving = true;
  try {
    while (dirty.size) {
      const id = [...dirty][0], s = stories.find(x => x.id === id);
      dirty.delete(id);
      if (!s) continue;
      try { await db.doc(`data/users/${uid}/${id}`).set({ title: s.title, updated: s.updated, json: JSON.stringify(s) }); }
      catch (e) { dirty.add(id); throw e; }
    }
    $("saved").textContent = "Saved";
  } catch { $("saved").textContent = "Saved in this browser only"; }
  saving = false;
}
async function connectStore() {
  const [d, u] = await Promise.all([claude.use("db"), claude.use("user")]);
  const id = d && u && await u.id();
  if (!id) return;
  const snap = await d.collection(`data/users/${id}`).get();
  for (const row of snap.docs) {
    let s; try { s = JSON.parse(row.data().json); } catch { continue; }
    const at = stories.findIndex(x => x.id === s.id);
    if (at < 0) stories.push(s);
    else if (s.updated > stories[at].updated && !busy) { const open = stories[at] === cur; stories[at] = s; if (open) cur = s; }
  }
  db = d; uid = id;
  stories.filter(s => !s.sample && !snap.docs.some(r => r.data().updated >= s.updated && r.id === s.id)).forEach(s => dirty.add(s.id));
  // Open the latest saved story, unless the reader has already started on something.
  if (cur.sample && !undo.length && !busy) { const own = stories.filter(s => !s.sample).sort((a, b) => b.updated - a.updated)[0]; if (own) cur = own; }
  if (!busy) render();
  flush();
}
const remember = () => { undo.push(JSON.stringify(cur)); if (undo.length > 30) undo.shift(); $("undo").disabled = false; };

// ---------- prompts ----------
const card = k => { const c = cur.cast[k]; return `${ROLES[k].label.toUpperCase()}: ${c.name}, ${c.cover}. Wants: ${c.wants} Secret (the reader and hero do not know unless the manuscript has revealed it): ${c.secret} Voice: ${c.voice} Physical tell: ${c.tell}`; };
const manuscript = () => cur.chapters.map((c, i) => `## Chapter ${i + 1}: ${c.title}\n${c.text.trim() || "(not written)"}`).join("\n\n");
const file = () => {
  const era = ERAS.find(e => e.id === cur.era) || ERAS[0];
  return `STORY: "${cur.title}". Setting: ${era.setting}. Methods that existed there: ${era.craft}. Use no method or word from a later period.
PREMISE: ${cur.premise}
HERO (the writer plays this person): ${cur.you}
${parts.map(card).join("\n")}
ESTABLISHED FACTS, never contradict them:
${cur.facts.map(f => "- " + f).join("\n") || "- none yet"}
The asset's trust in the hero: ${cur.trust}/10. The enemy's suspicion of the hero: ${cur.heat}/10.
CHAPTER PLAN:
${cur.chapters.map((c, i) => `${i + 1}. ${c.title}: ${c.beat}`).join("\n")}`;
};
const STYLE = `You are co-writing literary spy fiction. Close third person, past tense, unless the manuscript does otherwise; match its voice exactly.
Write the way a good human novelist does: concrete objects, subtext, dialogue where people avoid saying the thing. Tension comes from what each person knows and hides. Each character acts only on what they could know at this point. Keep every character's voice and tell consistent with their card and with how they already speak in the manuscript, but use a tell sparingly.
Avoid: summary of feelings, moralising last lines, "not X but Y" constructions, strings of three, stock phrases such as "a breath she didn't know she was holding". Tradecraft is background colour: keep it to what serves the scene.
Plain text paragraphs separated by blank lines. *Asterisks* for italics. No headings, no notes to the writer.`;
const LEDGER = `After the prose, write a line containing only ===FILE=== and then one JSON object, no code fence:
{"facts":["0 to 3 new facts later scenes must respect, including lies told and who believes them"],"trust":0-10,"heat":0-10,"next":["three short, very different things the hero could do next, each under 14 words"]}`;
const twistLine = () => { const t = cur.twist && DECK.find(d => d.id === cur.twist.id); return t ? `\nTHE TWIST TO LAND NOW: ${t.name}. ${t.turn}${cur.twist.note ? ` In this story: ${cur.twist.note}` : ""} Reveal it through action or dialogue, and make it follow from details already in the manuscript.` : ""; };

// ---------- asking Claude ----------
const REASONS = { rate_limited: "Claude is busy or your limit is reached. Wait a little, then try again.", not_granted: "Claude was not given permission to write here. Reload the page to be asked again." };
function say(msg, bad) { $("status").textContent = msg; $("status").className = bad ? "bad" : ""; }
function setBusy(ctrl) {
  busy = ctrl; document.body.classList.toggle("busy", !!ctrl);
  document.querySelectorAll("[data-ai]").forEach(b => b.disabled = !!ctrl || !sample);
  document.querySelectorAll("[data-lock]").forEach(b => b.disabled = !!ctrl);
  $("stop").hidden = !ctrl; $("undo").disabled = !!ctrl || !undo.length; $("text").readOnly = !!ctrl;
}
const clamp = (v, old) => Number.isFinite(+v) && v !== null && v !== "" ? Math.max(0, Math.min(10, Math.round(+v))) : old;

// Streams prose into a chapter, then reads the case-file update that follows it.
// `base` is what stays in front of the new text: the chapter so far, or "" for a rewrite.
async function compose(instruction, chapterIndex, base, ctrl) {
  const story = cur, target = story.chapters[chapterIndex];
  const before = target.text, join = base.trim() ? base.trimEnd() + "\n\n" : "";
  let prose = "";
  const show = text => {
    prose = text.split(/\n?\s*={2,}\s*FILE/)[0].replace(/\n=+\s*$/, "").trim();
    if (!prose) return;
    target.text = join + prose;
    if (story === cur && story.ch === chapterIndex) { $("text").value = target.text; fit(); }
    meter();
  };
  try {
    const out = await sample(`${STYLE}\n\n${file()}\n\nMANUSCRIPT SO FAR:\n${manuscript()}\n\n${instruction}${twistLine()}\n\n${LEDGER}`,
      { modelTier: "complex", signal: ctrl.signal, onText: ({ text }) => show(text) });
    show(out.text);
    if (!prose) throw { message: "Claude sent back an empty page. Try again." };
    if (out.truncated) say("The page was cut short. Ask Claude to continue from here.", true);
    const m = out.text.split(/={2,}\s*FILE\s*={2,}/)[1], json = m && m.slice(m.indexOf("{"), m.lastIndexOf("}") + 1);
    try {
      const f = JSON.parse(json);
      story.facts.push(...(Array.isArray(f.facts) ? f.facts : []).slice(0, 3).map(String));
      story.trust = clamp(f.trust, story.trust); story.heat = clamp(f.heat, story.heat);
      story.next = (Array.isArray(f.next) ? f.next : []).slice(0, 3).map(String);
    } catch { /* the prose still stands without its case-file update */ }
    if (story.twist) { if (!story.used.includes(story.twist.id)) story.used.push(story.twist.id); story.twist = null; deal = []; }
  } catch (e) {
    if (!prose) target.text = before;      // nothing arrived, so nothing changes
    throw e;
  }
}
async function run(label, job) {
  if (busy || !sample) return;
  const ctrl = new AbortController();
  remember(); setBusy(ctrl); say(label);
  try { await job(ctrl); if (!$("status").classList.contains("bad")) say(""); }
  catch (e) { say(ctrl.signal.aborted ? "Stopped. What was written so far is kept." : REASONS[e?.code] || e?.message || "Claude could not be reached. Try again.", !ctrl.signal.aborted); }
  finally { touch(); setBusy(null); render(); }
}

function playScene() {
  const move = $("move").value.trim(), k = cur.plays, c = cur.cast[k], i = cur.ch;
  run(`${c.name} is answering…`, async ctrl => {
    await compose(`YOUR PART: you are playing ${c.name}, the ${ROLES[k].label.toLowerCase()}. Inhabit them fully: pursue what they want, protect their secret, lie if they would lie. Push back; do not make it easy for the hero.
WRITER'S MOVE for the hero: ${move || "(none given: open or continue the scene so that your character forces the hero to react)"}
Continue Chapter ${i + 1} from exactly where it stops, in 180 to 260 words. Turn the writer's move into finished prose, then give your character's response. Stop at a moment where the hero has to decide something, and do not decide it for them.`, i, chap().text, ctrl);
    cur.draft = ""; 
  });
}
function rewrite() {
  const note = $("move").value.trim(), i = cur.ch, n = Math.max(countWords(chap().text), 150);
  run(`Rewriting chapter ${i + 1}…`, async ctrl => {
    await compose(`Rewrite Chapter ${i + 1} from the beginning in about ${n} words. Keep the events other chapters depend on. WRITER'S NOTE: ${note || "sharper subtext, stronger opening and closing images, cut anything explained twice"}`, i, "", ctrl);
    cur.draft = "";
  });
}
function finish() {
  run("Writing the rest of the novel…", async ctrl => {
    for (let i = 0; i < cur.chapters.length; i++) {
      // Share out whatever is left, so an overlong chapter shortens the later ones.
      const have = countWords(cur.chapters[i].text), later = cur.chapters.slice(i + 1);
      const left = cur.goal - total(cur) + later.reduce((a, c) => a + countWords(c.text), 0) + have;
      const aim = Math.round(left / (later.length + 1)), need = aim - have;
      if (need < Math.max(60, aim * .15)) continue;
      cur.ch = i; render();
      say(`Writing chapter ${i + 1} of ${cur.chapters.length}…`);
      await compose(`Write ${have ? `the rest of Chapter ${i + 1}, continuing from exactly where it stops` : `Chapter ${i + 1} in full`}. Length: ${need} words, within 8 percent. Fulfil its line in the chapter plan${i === cur.chapters.length - 1 ? " and end the novel: resolve the central question and pay off a detail from Chapter 1" : ", and close on a turn that pulls the reader into the next chapter"}. You play the whole cast here.`, i, cur.chapters[i].text, ctrl);
      touch();
    }
  });
}

// ---------- twists ----------
function dealTwists() {
  const fresh = DECK.filter(d => !cur.used.includes(d.id) && !deal.includes(d.id)), pool = fresh.length >= 3 ? fresh : DECK;
  deal = [...pool].sort(() => Math.random() - .5).slice(0, 3).map(d => d.id); dealNotes = {};
  renderTwists();
  if (!sample || busy) return;
  const mine = deal, ctrl = new AbortController();
  setBusy(ctrl); say("Claude is fitting these to your story…");
  sample.json(`${file()}\n\nMANUSCRIPT SO FAR:\n${manuscript()}\n\nHere are three plot mechanisms from real espionage history:\n${mine.map(id => { const d = DECK.find(x => x.id === id); return `${id}: ${d.name}. ${d.turn}`; }).join("\n")}\n\nFor each, say how it could strike THIS story next, naming characters, in at most 40 words. It must be surprising and yet follow from something already written or on the character cards. Reply with JSON only: {"${mine[0]}":"...","${mine[1]}":"...","${mine[2]}":"..."}`, { modelTier: "default", signal: ctrl.signal })
    .then(v => { if (deal === mine) mine.forEach(id => { if (typeof v?.[id] === "string") dealNotes[id] = v[id]; }); say(""); })
    .catch(e => say(ctrl.signal.aborted ? "" : REASONS[e?.code] || "Claude could not fit the twists. The cards still work as they are.", !ctrl.signal.aborted))
    .finally(() => { setBusy(null); renderTwists(); });
}
function renderTwists() {
  $("twists").replaceChildren(...deal.map(id => {
    const d = DECK.find(x => x.id === id), on = cur.twist?.id === id;
    const b = el("button", { type: "button", textContent: on ? "Playing in the next scene. Tap to cancel" : "Play this twist next", className: on ? "on" : "" });
    b.setAttribute("aria-pressed", on); b.dataset.lock = ""; b.disabled = !!busy;
    b.onclick = () => { cur.twist = on ? null : { id, note: dealNotes[id] || "" }; touch(); renderTwists(); };
    return el("li", {}, el("h3", { textContent: d.name }), el("p", { textContent: dealNotes[id] || d.turn }), el("p", { className: "real", textContent: d.real }), b);
  }));
}

// ---------- new story ----------
function newStory(eraId, premise, you) {
  const e = ERAS.find(x => x.id === eraId);
  const cast = Object.fromEntries(parts.map((k, i) => { const { wants, secret, voice, tell } = ROLES[k]; return [k, { name: e.names[i], cover: e.covers[i], wants, secret, voice, tell }]; }));
  return { id: "s" + Date.now().toString(36), title: "Untitled operation", author: cur.author, era: e.id, goal: 3000, updated: Date.now(),
    you: you || e.you, premise: premise || `A quiet job in ${e.label.replace(/^\d+, /, "")} goes wrong because someone on the inside talked.`, plays: "handler", ch: 0, trust: 3, heat: 2, used: [], facts: [], next: [], twist: null, draft: "",
    cast, chapters: BEATS.map(([title, beat]) => ({ title, beat, text: "" })) };
}
async function openFile(ev) {
  ev.preventDefault();
  const s = newStory(new FormData($("newform")).get("era"), $("premise").value.trim(), $("hero").value.trim());
  $("new").close(); stories.push(s); cur = s; undo = []; deal = []; touch(); render();
  if (!sample) return;
  const e = ERAS.find(x => x.id === s.era);
  await run("Claude is casting the story…", async ctrl => {
    const v = await sample.json(`Plan an original spy novel of ${s.goal} words in six chapters.
Setting: ${e.setting}. Methods of the time: ${e.craft}.
Premise from the writer: ${s.premise}
Hero, played by the writer: ${s.you}
Invent a cast whose secrets collide: at least two of them must be lying about the same thing. Give each a voice that could be recognised without a name tag. Avoid real people in speaking parts and avoid cliché names.
Reply with JSON only:
{"title":"2 to 5 words","hero":"name, then who they are in under 15 words","cast":{${parts.map(k => `"${k}":{"name":"","cover":"public role","wants":"","secret":"","voice":"how they talk","tell":"small physical habit"}`).join(",")}},"chapters":[six of {"title":"2 or 3 words","beat":"what happens, under 30 words"}]}`, { modelTier: "complex", signal: ctrl.signal });
    if (typeof v?.title === "string") s.title = v.title;
    if (typeof v?.hero === "string") s.you = v.hero;
    parts.forEach(k => { for (const f of ["name", "cover", "wants", "secret", "voice", "tell"]) if (typeof v?.cast?.[k]?.[f] === "string" && v.cast[k][f]) s.cast[k][f] = v.cast[k][f]; });
    s.chapters.forEach((c, i) => { const n = v?.chapters?.[i]; if (typeof n?.title === "string") c.title = n.title; if (typeof n?.beat === "string") c.beat = n.beat; });
  });
}

// ---------- drawing the page ----------
const fit = () => { const t = $("text"), y = scrollY; t.style.height = "auto"; t.style.height = t.scrollHeight + 4 + "px"; if (scrollY !== y) scrollTo(0, y); };
function meter() {
  const n = total(cur);
  $("count").textContent = `${n.toLocaleString("en")} of ${cur.goal.toLocaleString("en")} words`;
  cur.chapters.forEach((c, i) => { const b = $("chapters").children[i]; if (b) { const w = countWords(c.text); b.querySelector("i").style.width = Math.min(100, w / (cur.goal / cur.chapters.length) * 100) + "%"; b.querySelector("small").textContent = w + " words"; } });
  $("pdf").disabled = !n;
}
function render() {
  $("stories").replaceChildren(...stories.map(s => el("option", { value: s.id, textContent: s.title + (s.sample ? " (sample)" : ""), selected: s === cur })));
  $("title").value = cur.title; $("author").value = cur.author;
  $("era").textContent = ERAS.find(e => e.id === cur.era)?.label || "";
  $("sampleNote").hidden = !cur.sample;
  $("chapters").replaceChildren(...cur.chapters.map((c, i) => {
    const b = el("button", { type: "button" }, el("span", { textContent: `${i + 1}. ${c.title}` }), el("b", {}, el("i")), el("small"));
    b.setAttribute("aria-current", i === cur.ch); b.dataset.lock = ""; b.disabled = !!busy;
    b.onclick = () => { cur.ch = i; writeLocal(); render(); };
    return b;
  }));
  $("chtitle").value = chap().title; $("beat").value = chap().beat; $("text").value = chap().text; $("move").value = cur.draft;
  parts.forEach(k => {
    const c = cur.cast[k], box = $("cast-" + k);
    box.querySelector("input[type=radio]").checked = cur.plays === k;
    box.querySelector("strong").textContent = c.name; box.querySelector(".cover").textContent = c.cover;
    box.querySelectorAll("[data-f]").forEach(f => f.value = c[f.dataset.f]);
  });
  $("play").textContent = `Play the scene with ${cur.cast[cur.plays].name}`;
  $("you").value = cur.you; $("prem").value = cur.premise;
  for (const [id, v] of [["trust", cur.trust], ["heat", cur.heat]]) { $(id).value = v; $(id + "n").textContent = v + " of 10"; }
  $("facts").replaceChildren(...cur.facts.map((f, i) => {
    const x = el("button", { type: "button", textContent: "Remove", ariaLabel: "Remove fact: " + f }); x.dataset.lock = ""; x.disabled = !!busy;
    x.onclick = () => { remember(); cur.facts.splice(i, 1); touch(); render(); };
    return el("li", {}, el("span", { textContent: f }), x);
  }));
  $("nofacts").hidden = !!cur.facts.length;
  $("next").replaceChildren(...cur.next.map(t => { const b = el("button", { type: "button", textContent: t }); b.dataset.lock = ""; b.disabled = !!busy; b.onclick = () => { $("move").value = cur.draft = t; touch(); $("move").focus(); }; return b; }));
  meter(); fit(); renderTwists(); setBusy(busy);
}

// ---------- wiring ----------
const bind = (id, set, after) => $(id).addEventListener("input", e => { set(e.target.value); touch(); after?.(); });
const relabel = () => { const o = [...$("stories").options].find(o => o.selected); if (o) { o.value = cur.id; o.textContent = cur.title; } $("sampleNote").hidden = true; };
bind("title", v => cur.title = v, relabel); bind("author", v => cur.author = v, relabel);
bind("text", v => chap().text = v, () => { meter(); fit(); relabel(); });
bind("move", v => cur.draft = v, relabel);
bind("chtitle", v => chap().title = v, () => { $("chapters").children[cur.ch].querySelector("span").textContent = `${cur.ch + 1}. ${chap().title}`; relabel(); });
bind("beat", v => chap().beat = v, relabel); bind("you", v => cur.you = v, relabel); bind("prem", v => cur.premise = v, relabel);
for (const id of ["trust", "heat"]) bind(id, v => cur[id] = +v, () => { $(id + "n").textContent = cur[id] + " of 10"; relabel(); });
parts.forEach(k => {
  const box = $("cast-" + k);
  box.querySelector("input[type=radio]").onchange = () => { cur.plays = k; touch(); render(); };
  box.querySelectorAll("[data-f]").forEach(f => f.addEventListener("input", () => {
    cur.cast[k][f.dataset.f] = f.value; touch(); relabel();
    box.querySelector("strong").textContent = cur.cast[k].name; box.querySelector(".cover").textContent = cur.cast[k].cover;
    $("play").textContent = `Play the scene with ${cur.cast[cur.plays].name}`;
  }));
});
$("stories").onchange = e => { cur = stories.find(s => s.id === e.target.value) || cur; undo = []; deal = []; writeLocal(); say(""); render(); };
$("play").onclick = playScene; $("rewrite").onclick = rewrite; $("finish").onclick = finish;
$("move").addEventListener("keydown", e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !$("play").disabled) playScene(); });
$("stop").onclick = () => busy?.abort();
$("undo").onclick = () => { if (!undo.length) return; const at = stories.indexOf(cur), id = cur.id; cur = JSON.parse(undo.pop()); cur.id = id; cur.sample = false; stories[at] = cur; touch(); say("Undone."); render(); };
$("deal").onclick = dealTwists;
$("newbtn").onclick = () => $("new").showModal(); $("cancel").onclick = () => $("new").close();
$("newform").onsubmit = openFile;
$("eras").replaceChildren(...ERAS.map((e, i) => el("label", {}, el("input", { type: "radio", name: "era", value: e.id, checked: !i }), el("span", { textContent: e.label }))));

$("pdf").onclick = async () => {
  say("Setting the pages…");
  try {
    const { doc, pages, words } = await makePdf(cur);
    const filename = (cur.title.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "novel") + ".pdf";
    const downloads = await window.claude?.use?.("downloads");
    if (downloads) await downloads.save({ filename, data: doc.output("blob") });
    else if (window.claude?.use) throw new Error("Downloads are not available in this view. Open the page signed in on claude.ai.");
    else doc.save(filename);
    say(`PDF ready: ${words.toLocaleString("en")} words on ${pages} pages.`);
  } catch (e) { say(e?.code ? "The PDF was not saved. Press the button again to retry." : e?.message || "The PDF could not be made.", true); }
};
addEventListener("resize", fit);
document.fonts?.ready.then(fit);

const local = readLocal();
if (local?.stories?.length) { stories.push(...local.stories); cur = stories.find(s => s.id === local.open) || cur; }
render();

const offline = () => { $("noclaude").hidden = false; };
if (window.claude?.use) {
  claude.use("sample").then(s => { if (s) { sample = s; setBusy(busy); } else offline(); }, offline);
  connectStore().catch(() => { });
} else offline();
}
