import * as THREE from 'three'

export type Box = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; tag?: string; open?: boolean }
type Part = { p: number[]; n: number[]; u: number[]; i: number[] }
export type Hole = { a0: number; a1: number; y0: number; y1: number }
export type Axis = 'x' | 'z'

/** Collects box-built architecture into one mesh per material and zone, plus colliders. */
export class Kit {
  zone = 'site'
  boxes: Box[] = []
  private parts = new Map<string, Part>()
  constructor(private mats: Record<string, THREE.Material>) {}

  private part(mat: string) {
    if (!this.mats[mat]) throw new Error('Unknown material ' + mat)
    const key = this.zone + '|' + mat
    let p = this.parts.get(key)
    if (!p) this.parts.set(key, (p = { p: [], n: [], u: [], i: [] }))
    return p
  }
  quad(mat: string, a: number[], b: number[], c: number[], d: number[], uv?: number[][]) {
    const t = this.part(mat), s = t.p.length / 3, size = (this.mats[mat].userData.size as number) ?? 1
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz) || 1
    nx /= l; ny /= l; nz /= l
    const pts = [a, b, c, d], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz)
    pts.forEach((q, k) => {
      t.p.push(q[0], q[1], q[2]); t.n.push(nx, ny, nz)
      if (uv) t.u.push(uv[k][0], uv[k][1])
      else if (ay > ax && ay > az) t.u.push(q[0] / size, q[2] / size)
      else if (ax > az) t.u.push(q[2] / size, q[1] / size)
      else t.u.push(q[0] / size, q[1] / size)
    })
    t.i.push(s, s + 1, s + 2, s, s + 2, s + 3)
  }
  solid(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tag?: string) {
    const b: Box = { x0, x1, y0, y1, z0, z1, tag }
    this.boxes.push(b)
    return b
  }
  box(mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, solid = false, bottom = false) {
    this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
    this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])
    this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    if (bottom || y0 > 0.3) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
    if (solid) this.solid(x0, x1, y0, y1, z0, z1)
  }
  /** A box given by its span along a wall (a), height and depth range across the wall (c). */
  slab(axis: Axis, mat: string, a0: number, a1: number, y0: number, y1: number, c0: number, c1: number, solid = false) {
    const lo = Math.min(c0, c1), hi = Math.max(c0, c1)
    if (axis === 'x') this.box(mat, a0, a1, y0, y1, lo, hi, solid)
    else this.box(mat, lo, hi, y0, y1, a0, a1, solid)
  }
  /** A wall with rectangular openings. axis is the direction the wall runs in. */
  wall(axis: Axis, mat: string, a0: number, a1: number, y0: number, y1: number, c0: number, c1: number, holes: Hole[] = [], solid = true) {
    const cuts = [...new Set([a0, a1, ...holes.flatMap((h) => [h.a0, h.a1])])].filter((v) => v >= a0 && v <= a1).sort((p, q) => p - q)
    let run: { s: number; key: string; hs: Hole[] } | undefined
    const flush = (end: number) => {
      if (!run) return
      let y = y0
      for (const h of [...run.hs].sort((p, q) => p.y0 - q.y0)) {
        if (h.y0 > y + 0.001) this.slab(axis, mat, run.s, end, y, h.y0, c0, c1, solid && y < 2)
        y = Math.max(y, h.y1)
      }
      if (y < y1 - 0.001) this.slab(axis, mat, run.s, end, y, y1, c0, c1, solid && y < 2)
    }
    for (let k = 0; k < cuts.length - 1; k++) {
      const s = cuts[k], m = (s + cuts[k + 1]) / 2
      const hs = holes.filter((h) => m > h.a0 && m < h.a1), key = hs.map((h) => h.y0 + ':' + h.y1).join()
      if (run && run.key === key) continue
      flush(s)
      run = { s, key, hs }
    }
    flush(a1)
  }
  /** Low gable roof over a rectangle. */
  gable(mat: string, end: string, x0: number, x1: number, z0: number, z1: number, y: number, rise: number, ridge: Axis) {
    if (ridge === 'z') {
      const m = (x0 + x1) / 2
      this.quad(mat, [m, y + rise, z1], [x1, y, z1], [x1, y, z0], [m, y + rise, z0])
      this.quad(mat, [x0, y, z1], [m, y + rise, z1], [m, y + rise, z0], [x0, y, z0])
      this.tri(end, [x0, y, z1], [x1, y, z1], [m, y + rise, z1]); this.tri(end, [x1, y, z0], [x0, y, z0], [m, y + rise, z0])
    } else {
      const m = (z0 + z1) / 2
      this.quad(mat, [x0, y, z1], [x1, y, z1], [x1, y + rise, m], [x0, y + rise, m])
      this.quad(mat, [x0, y + rise, m], [x1, y + rise, m], [x1, y, z0], [x0, y, z0])
      this.tri(end, [x1, y, z1], [x1, y, z0], [x1, y + rise, m]); this.tri(end, [x0, y, z0], [x0, y, z1], [x0, y + rise, m])
    }
  }
  tri(mat: string, a: number[], b: number[], c: number[]) { this.quad(mat, a, b, c, c) }
  cylinder(mat: string, x: number, z: number, y0: number, y1: number, r0: number, r1 = r0, seg = 16, solid = false) {
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, b = ((k + 1) / seg) * Math.PI * 2, t = this.part(mat), s = t.p.length / 3
      for (const [w, r, y] of [[a, r0, y0], [b, r0, y0], [b, r1, y1], [a, r1, y1]]) {
        t.p.push(x + Math.sin(w) * r, y, z + Math.cos(w) * r); t.n.push(Math.sin(w), 0, Math.cos(w)); t.u.push((w * r0) / 2, y / 2)
      }
      t.i.push(s, s + 1, s + 2, s, s + 2, s + 3)
      this.tri(mat, [x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1], [x + Math.sin(b) * r1, y1, z + Math.cos(b) * r1], [x, y1, z])
    }
    if (solid) this.solid(x - r0, x + r0, y0, y1, z - r0, z + r0)
  }
  geometry(mat: string, g: THREE.BufferGeometry, m = new THREE.Matrix4()) {
    const q = g.clone().applyMatrix4(m), t = this.part(mat), s = t.p.length / 3
    const n = q.attributes.position.count, idx = q.index ? Array.from(q.index.array) : Array.from({ length: n }, (_, k) => k)
    t.p.push(...Array.from(q.attributes.position.array)); t.n.push(...Array.from(q.attributes.normal.array))
    t.u.push(...(q.attributes.uv ? Array.from(q.attributes.uv.array) : new Array(n * 2).fill(0)))
    for (const k of idx) t.i.push(k + s)
  }
  build() {
    const group = new THREE.Group()
    for (const [key, t] of this.parts) {
      const mat = this.mats[key.split('|')[1]], g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3))
      g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(t.u, 2))
      g.setIndex(t.i)
      const m = new THREE.Mesh(g, mat)
      m.name = key
      m.castShadow = !mat.userData.noShadow
      m.receiveShadow = true
      m.matrixAutoUpdate = false
      group.add(m)
    }
    this.parts.clear()
    return group
  }
}

/** Uniform grid over the colliders so each step only tests nearby walls. */
export class Colliders {
  private cells = new Map<number, Box[]>()
  constructor(public boxes: Box[]) { boxes.forEach((b) => this.add(b)) }
  private key(i: number, j: number) { return (i + 512) * 2048 + (j + 512) }
  add(b: Box) {
    for (let i = Math.floor(b.x0 / 4); i <= Math.floor(b.x1 / 4); i++)
      for (let j = Math.floor(b.z0 / 4); j <= Math.floor(b.z1 / 4); j++) {
        const k = this.key(i, j), c = this.cells.get(k)
        if (c) c.push(b)
        else this.cells.set(k, [b])
      }
  }
  near(x: number, z: number) { return this.cells.get(this.key(Math.floor(x / 4), Math.floor(z / 4))) ?? [] }
  /** Pushes a standing circle out of every wall it touches. */
  push(p: { x: number; z: number }, y: number, r: number, height = 1.7) {
    for (let pass = 0; pass < 2; pass++)
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]])
        for (const b of this.near(p.x + dx, p.z + dz)) {
          if (b.open || b.y1 < y + 0.35 || b.y0 > y + height) continue
          const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1))
          const ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez)
          if (d >= r) continue
          if (d > 1e-5) { p.x = cx + (ex / d) * r; p.z = cz + (ez / d) * r }
          else {
            const s = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], k = s.indexOf(Math.min(...s))
            if (k === 0) p.x = b.x0 - r
            else if (k === 1) p.x = b.x1 + r
            else if (k === 2) p.z = b.z0 - r
            else p.z = b.z1 + r
          }
        }
  }
  /** Distance a ray travels before it meets something solid, up to max. walls leaves out posts, pillars and trunks. */
  ray(o: THREE.Vector3, d: THREE.Vector3, max: number, walls = false) {
    let best = max
    const seen = new Set<Box>(), steps = Math.ceil(max / 2)
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps) * max
      for (const b of this.near(o.x + d.x * t, o.z + d.z * t)) {
        if (seen.has(b)) continue
        seen.add(b)
        if (walls && Math.max(b.x1 - b.x0, b.z1 - b.z0) < 0.8) continue
        let lo = 0, hi = best
        for (const [p, v, a, c] of [[o.x, d.x, b.x0, b.x1], [o.y, d.y, b.y0, b.y1], [o.z, d.z, b.z0, b.z1]]) {
          if (Math.abs(v) < 1e-6) { if (p < a || p > c) hi = -1; continue }
          const q = (a - p) / v, w = (c - p) / v
          lo = Math.max(lo, Math.min(q, w)); hi = Math.min(hi, Math.max(q, w))
        }
        if (hi >= lo && lo > 0) best = Math.min(best, lo)
      }
    }
    return best
  }
}
