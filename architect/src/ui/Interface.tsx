import { useEffect, useRef, useState } from 'react'
import { director, PIECES } from '../game/director'
import { input, press } from '../game/input'
import { cafeOf, escapeDistance, HINGE_Z, SPAWN, type PieceId } from '../game/layout'
import { ROUTE_NAME } from '../game/rules'
import { sound } from '../game/audio'
import { isTouch, setDetail, useGame } from '../game/store'

export function Interface() {
  const phase = useGame(s => s.phase), fade = useGame(s => s.fade), live = phase === 'street' || phase === 'collapse'
  return <div className={`ui ${phase}`}>
    {phase === 'loading' && <Loading />}{phase === 'title' && <Title />}{phase === 'architect' && <Table />}{live && <Street />}{phase === 'report' && <Report />}{phase === 'margin' && <Margin />}
    <div className={`blink ${fade ? 'shut' : ''}`} />
  </div>
}
function Loading() {
  const p = useGame(s => s.progress), line = useGame(s => s.line)
  return <div className="sheet loading"><svg viewBox="0 0 400 90" aria-hidden><path pathLength={1} style={{ strokeDashoffset: 1 - p }} d="M10 78H390M30 78V34L44 20H92L106 34V78M52 78V50H66V78M76 78V50H90V78M130 78V28L146 12H206L222 28V78M146 46H158V62H146ZM170 46H182V62H170ZM194 46H206V62H194ZM246 78C262 36 318 36 334 78M262 78C274 50 306 50 318 78M350 78V40L364 26L378 40V78" /></svg><p>{line ?? 'Laying out the sheet'}</p><output>{Math.round(p * 100)} / 100</output></div>
}
function Mute() { const m = useGame(s => s.muted), set = useGame(s => s.set); return <button className="text" onClick={() => { set({ muted: !m }); sound.mute(!m) }}>{m ? 'Sound off' : 'Sound on'}</button> }
function Detail() { const q = useGame(s => s.quality), L = ['low', 'medium', 'high'] as const; return <button className="text" onClick={() => setDetail(L[(L.indexOf(q) + 1) % 3])}>Detail: {q}</button> }
function Title() {
  return <div className="title"><div className="plate"><h1>ARCHITECT</h1><p className="sub">The Paper Century</p>
    <p>Paris, 1911. The city demolished the street where Odile Marchand grew up. She has drawn it again, from memory, and she can walk into her drawings.</p>
    <p>Past a crease in the boulevard it is still 1900. Fold the page and the two years stand face to face.</p>
    <button className="primary" onClick={() => { sound.start(); sound.play('ui'); director.toArchitect() }}>Open the drafting table</button><div className="opts"><Mute /><Detail /></div></div></div>
}
const m = (n: number) => `${n.toFixed(1)} m`
function measure(id: PieceId, p: ReturnType<typeof useGame.getState>['plan']) {
  if (id === 'bridge') return `${p.bridge.x >= 0 ? 'E' : 'W'} ${m(Math.abs(p.bridge.x))} of axis`
  if (id === 'vault') return cafeOf(p).name; if (id === 'mirrors') return `${p.mirrors.x > 0 ? 'East' : 'West'} street, door faces ${p.mirrors.rot ? 'west' : 'east'}`
  if (id === 'stair') return `${Math.abs(p.stair.x) > 20 ? 'Back street' : 'Boulevard'}, ${m(Math.hypot(p.stair.x - SPAWN.x, p.stair.z - SPAWN.z))} from start`
  if (id === 'shortcut') return `${p.shortcut.x > 0 ? 'East' : 'West'} block, saves ${m(2 * Math.abs(41 - p.shortcut.z))}`; return `${Math.abs(p.deadend.x) > 20 ? 'Back street' : 'Pavement'}, ${p.deadend.rot ? 'facing east' : 'facing south'}`
}
function Table() {
  const plan = useGame(s => s.plan), sel = useGame(s => s.selected), pre = useGame(s => s.preview), set = useGame(s => s.set), rot = useGame(s => s.rotatePiece), ref = useRef<HTMLDivElement>(null), piece = PIECES.find(p => p.id === sel), D = escapeDistance(plan)
  useEffect(() => { // dragging happens on the canvas itself, so the sheet stays one surface for mouse and touch
    const cv = document.querySelector('canvas')!, down = (e: PointerEvent) => { if (!e.isPrimary) { director.drag = null; return } const id = director.pick(e.clientX, e.clientY); if (id) { director.drag = id; set({ selected: id }) } }, move = (e: PointerEvent) => { if (director.drag && e.isPrimary) director.dragTo(director.drag, e.clientX, e.clientY) }, up = () => { director.drag = null }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); return () => { director.drag = null; cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
  }, [])
  return <div className="table" ref={ref}>
    {PIECES.map(p => <div key={p.id} className={`tag ${sel === p.id ? 'on' : ''}`} ref={el => { if (el) director.labels[p.id] = el; else delete director.labels[p.id] }}><i /><span>{p.name}</span></div>)}
    <header><h2>Plan of a street that is gone</h2><p>Scale 1:500. Drag a mark to move it, the paper to turn it.</p></header>
    <aside><ul>{PIECES.map(p => <li key={p.id}><button className={sel === p.id ? 'on' : ''} onClick={() => { set({ selected: p.id }); sound.play('ui') }}><b>{p.name}</b><em>{measure(p.id, plan)}</em></button></li>)}</ul></aside>
    <footer>{piece && <div className="note"><p>{piece.note}</p><button onClick={() => { rot(piece.id); sound.play('ui') }}>{piece.id === 'mirrors' || piece.id === 'deadend' ? 'Rotate' : 'Flip side'}{!isTouch && <kbd>R</kbd>}</button></div>}
      <label className="fold"><span>Preview the fold <output>{Math.round(pre * 90)}°</output></span><input type="range" min={0} max={1} step={0.01} value={pre} onChange={e => set({ preview: +e.target.value })} aria-label="Fold angle" /><small>Crease at {m(SPAWN_TO_CREASE)} from the start</small></label>
      <div className="go"><p>Archive to bridge <b>{m(D)}</b></p><button className="primary" onClick={() => { sound.start(); director.dive() }}>Enter the drawing</button></div></footer>
  </div>
}
const SPAWN_TO_CREASE = SPAWN.z - HINGE_Z
function Meter({ name, v }: { name: string; v: number }) { return <div className={`meter ${v > 66 ? 'high' : ''}`} role="meter" aria-label={name} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}><span>{name}</span><div><i style={{ width: `${v}%` }} /></div><output>{v}</output></div> }
function Street() {
  const s = useGame(), [k, label] = s.prompt?.split('|') ?? [], [help, setHelp] = useState(true); useEffect(() => { const t = setTimeout(() => setHelp(false), 14000); return () => clearTimeout(t) }, [])
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.code === 'Escape' || e.code === 'KeyP') s.set({ paused: !useGame.getState().paused }); if (e.code === 'KeyH') setHelp(v => !v) }; addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [])
  const P = ({ id, k, name, on, off }: { id: string; k: string; name: string; on?: boolean; off?: boolean }) => <button className={`power ${on ? 'on' : ''}`} disabled={off} onPointerDown={e => { e.preventDefault(); press(id) }}>{!isTouch && <kbd>{k}</kbd>}<span>{name}</span></button>
  return <div className={`street ${s.vision ? 'vision' : ''}`}>
    <div className="grip" style={{ opacity: (100 - s.composure) / 100 }} />
    <div className="goal"><p>{s.objective}</p></div>
    {s.phase === 'collapse' && <Bells n={s.bells} left={s.left} />}
    <div className="meters"><Meter name="Suspicion" v={s.suspicion} /><Meter name="Instability" v={s.instability} /></div>
    {s.line && <p className="line">{s.line}</p>}
    {s.prompt && <button className="prompt" onPointerDown={e => { e.preventDefault(); press('interact') }}>{!isTouch && <kbd>{k}</kbd>}{label}</button>}
    <div className="powers"><P id="fold" k="F" name={s.folded ? 'Unfold' : 'Fold City'} on={s.folded} off={s.place !== 'city'} /><P id="gravity" k="G" name={s.gravity ? 'Let go' : 'Gravity'} on={s.gravity} off={s.place === 'stair' || s.place === 'passage'} /><P id="mirror" k="M" name="Mirror" off={s.place !== 'city'} /><button className={`power ${s.vision ? 'on' : ''}`} onPointerDown={e => { e.preventDefault(); input.vision = true }} onPointerUp={() => { input.vision = false }} onPointerLeave={() => { if (isTouch) input.vision = false }}>{!isTouch && <kbd>Tab</kbd>}<span>Vision</span></button></div>
    {isTouch ? <><Stick /><button className="jump" onPointerDown={e => { e.preventDefault(); press('jump') }}>Jump</button></> : help && <p className="help">WASD move · drag to look · Shift run · Space jump · E interact · H hide</p>}
    <button className="text pause" onClick={() => s.set({ paused: true })}>Pause</button>
    {s.paused && <div className="veil"><div className="plate"><h2>Paused</h2><button className="primary" onClick={() => s.set({ paused: false })}>Keep walking</button><button onClick={() => director.toArchitect()}>Back to the drafting table</button><Mute /></div></div>}
  </div>
}
function Bells({ n, left }: { n: number; left: number }) {
  return <div className={`bells ${n >= 11 ? 'now' : ''}`} role="timer"><svg viewBox="-50 -50 100 100" aria-hidden><circle r="46" />{Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6 - Math.PI / 2; return <circle key={i} className={i < n ? 'rung' : 'dot'} r="5" cx={Math.cos(a) * 36} cy={Math.sin(a) * 36} /> })}<path d="M0 0V-27" transform={`rotate(${-Math.min(360, left * 6.4)})`} /></svg><p>{n >= 11 ? 'Jump' : n ? `Bell ${n} of 12` : `${Math.ceil(left)} s`}</p></div>
}
function Stick() {
  const ref = useRef<HTMLDivElement>(null), nub = useRef<HTMLElement>(null), id = useRef(-1)
  const mv = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; const r = ref.current!.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.75), y = (e.clientY - r.top - R) / (R * 0.75); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } input.stick.x = x; input.stick.y = -y; nub.current!.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)` }
  const end = () => { id.current = -1; input.stick.x = input.stick.y = 0; nub.current!.style.transform = '' }
  return <div className="stick" ref={ref} onPointerDown={e => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); mv(e) }} onPointerMove={mv} onPointerUp={end} onPointerCancel={end}><i ref={nub} /></div>
}
function Report() {
  const r = useGame(s => s.report), route = useGame(s => s.route); if (!r) return null; const rows: [string, number][] = [['Elegance', r.elegance], ['Subtlety', r.subtlety], ['Paradox', r.paradox], ['Stability remaining', r.stability]]
  return <div className="veil clear"><div className="plate report"><h2>{r.rank}</h2><p className="sub">By way of {route ? ROUTE_NAME[route] : 'an unrecorded route'}</p>{rows.map(([n, v]) => <div className="row" key={n}><span>{n}</span><div><i style={{ width: `${v}%` }} /></div><output>{v}</output></div>)}
    <dl><div><dt>Time</dt><dd>{Math.floor(r.time / 60)}:{String(Math.floor(r.time % 60)).padStart(2, '0')}</dd></div><div><dt>Suspicion created</dt><dd>{r.suspicion}</dd></div></dl><p>Odile wakes at her table with ink on her sleeve and a child’s train ticket in her hand.</p><button className="primary" onClick={() => director.toArchitect()}>Draw it again</button></div></div>
}
function Margin() {
  const why = useGame(s => s.failure); return <div className="title low"><div className="plate"><h2>The Margin</h2><p>{why}</p><p>Out here past the edge of the sheet, every building she never finished is still waiting, up to its windows in spilled ink.</p><button className="primary" onClick={() => director.toArchitect()}>Take a clean sheet</button></div></div>
}
