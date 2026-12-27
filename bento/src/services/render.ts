import type { BoxStyle, Placement } from '../core/types'
import { SCENES, sceneUrl, type SceneId } from '../data'
import { sizeOf } from '../store'
import { imgOf } from '../ui/BoxView'
import { loadImage } from './web'

async function drawBox(g: CanvasRenderingContext2D, items: Placement[], scene: SceneId, box: BoxStyle | undefined, x: number, y: number, w: number) {
  const s = SCENES[scene], imgs = await Promise.all(items.map(i => loadImage(imgOf(i.sid))))
  g.drawImage(await loadImage(sceneUrl(scene, box)), x, y, w, w / s.aspect)
  items.forEach((i, k) => {
    const [iw, ih] = sizeOf(i.sid), u = s.unit * w
    g.save(); g.translate(x + s.ox * w + i.x * u, y + (s.oy * w) / s.aspect + i.y * u); g.rotate((i.rot * Math.PI) / 180)
    g.drawImage(imgs[k], (-iw * u * i.scale) / 2, (-ih * u * i.scale) / 2, iw * u * i.scale, ih * u * i.scale); g.restore()
  })
}

/** 1080x1350 share card. */
export async function shareCard(items: Placement[], name: string, line: string, box?: BoxStyle): Promise<Blob> {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const g = c.getContext('2d')!
  await Promise.all([document.fonts.load('800 90px "Grandstander Variable"'), document.fonts.load('700 60px "Figtree Variable"')])
  g.fillStyle = '#FBF3E8'; g.fillRect(0, 0, 1080, 1350)
  await drawBox(g, items, 'table', box, 0, 170, 1080)
  g.fillStyle = '#1F1D1B'; g.font = '800 92px "Grandstander Variable"'; g.fillText('bento', 56, 122)
  const w = g.measureText('bento').width; g.fillStyle = '#F2564A'; g.fillText('!', 60 + w, 122)
  g.fillStyle = '#1F1D1B'; g.font = '700 62px "Figtree Variable"'; g.fillText(name, 56, 1180, 968)
  g.fillStyle = '#6F675E'; g.font = '500 38px "Figtree Variable"'; g.fillText(line, 56, 1244, 968)
  g.fillText('Design it. Stick it. Eat it for real.', 56, 1300, 968)
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('canvas'))), 'image/jpeg', 0.92))
}

/** Cut a circle out of a photo and give it the same white die-cut edge as the library stickers. */
export async function cutSticker(photo: string, cx: number, cy: number, r: number): Promise<string> {
  const im = await loadImage(photo), S = 280, c = document.createElement('canvas'); c.width = c.height = S
  const g = c.getContext('2d')!, m = S / 2, R = m - 24, px = r * im.width
  g.shadowColor = 'rgba(96,68,44,.42)'; g.shadowBlur = 9; g.shadowOffsetY = 4
  g.fillStyle = '#fff'; g.beginPath(); g.arc(m, m, R + 10, 0, 7); g.fill(); g.shadowColor = 'transparent'
  g.beginPath(); g.arc(m, m, R, 0, 7); g.clip()
  g.drawImage(im, cx * im.width - px, cy * im.height - px, px * 2, px * 2, m - R, m - R, R * 2, R * 2)
  return c.toDataURL('image/webp', 0.86)
}
