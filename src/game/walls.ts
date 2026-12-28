import * as THREE from 'three'
import type { Art, Drawing } from './client'
import { paintWalls, type PaintWall } from './plan'

type Stroke = Art['strokes'][number]
const PX = 1024
const HEX = /^#[0-9a-f]{6}$/i
const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or)

/** Drawings on the four painting walls. u runs left to right and v from the bottom up. */
export class Walls {
  group = new THREE.Group()
  private faces = new Map<string, { wall: PaintWall; mesh: THREE.Mesh; c: CanvasRenderingContext2D; t: THREE.CanvasTexture; saved: Stroke[] }>()
  drawings: Drawing[] = []
  draft: Stroke[] = []
  constructor() {
    for (const w of paintWalls) {
      const cv = document.createElement('canvas'); cv.width = PX; cv.height = Math.round((PX * w.h) / w.w)
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w.w, w.h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
      mesh.position.set(w.x, w.y, w.z); mesh.rotation.y = w.ry; mesh.receiveShadow = true; mesh.name = w.id
      this.group.add(mesh)
      this.faces.set(w.id, { wall: w, mesh, c: cv.getContext('2d')!, t, saved: [] })
    }
  }
  face(id: string) { return this.faces.get(id)! }
  /** Other players' art is untrusted, so every value is checked before it is drawn. */
  show(wall: string, list: Drawing[], add = false) {
    const f = this.faces.get(wall)
    if (!f) return
    const known = new Set(this.drawings.map((d) => d.id)), fresh = add ? list.filter((d) => !known.has(d.id)) : list
    this.drawings = (add ? this.drawings : this.drawings.filter((d) => d.wall !== wall)).concat(fresh)
    if (!add) f.saved = []
    for (const d of fresh) {
      if (!Array.isArray(d.art?.strokes)) continue
      for (const s of d.art.strokes.slice(0, 200)) {
        if (!Array.isArray(s?.points)) continue
        f.saved.push({ color: HEX.test(s.color) ? s.color : '#222222', size: num(s.size, 0.002, 0.1, 0.03), points: s.points.slice(0, 600).filter(Array.isArray).map((p) => [num(p[0], 0, 1, 0), num(p[1], 0, 1, 0)]) })
      }
    }
    this.redraw(wall)
  }
  redraw(id: string, withDraft = false) {
    const f = this.face(id), { width: w, height: h } = f.c.canvas
    f.c.clearRect(0, 0, w, h)
    for (const s of withDraft ? [...f.saved, ...this.draft] : f.saved) this.stroke(f.c, s, w, h)
    f.t.needsUpdate = true
  }
  private stroke(c: CanvasRenderingContext2D, s: Stroke, w: number, h: number) {
    if (!s.points.length) return
    const size = s.size * h
    c.save()
    c.strokeStyle = c.fillStyle = s.color; c.lineCap = c.lineJoin = 'round'; c.lineWidth = size
    c.shadowColor = s.color; c.shadowBlur = size * 0.7
    c.beginPath()
    s.points.forEach(([u, v], k) => (k ? c.lineTo(u * w, (1 - v) * h) : c.moveTo(u * w, (1 - v) * h)))
    if (s.points.length === 1) { c.arc(s.points[0][0] * w, (1 - s.points[0][1]) * h, size / 2, 0, 7); c.fill() } else c.stroke()
    // Drips, as real spray paint would leave
    c.shadowBlur = 0
    const [u, v] = s.points[s.points.length - 1], run = ((u * 997) % 1) * 60
    if (size > 6 && run > 22) { c.lineWidth = Math.max(2, size * 0.16); c.beginPath(); c.moveTo(u * w, (1 - v) * h); c.lineTo(u * w, (1 - v) * h + run); c.stroke() }
    c.restore()
  }
}
