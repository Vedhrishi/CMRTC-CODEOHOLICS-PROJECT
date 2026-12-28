import { clear, distance, Point, Prop } from './map'

const snap = (v: number) => Math.round(v / 6) * 6
const id = (p: Point) => p.x + p.y * 4096
const steps = [
  { x: 6, y: 0 },
  { x: -6, y: 0 },
  { x: 0, y: 6 },
  { x: 0, y: -6 },
  { x: 6, y: 6 },
  { x: -6, y: -6 },
  { x: -6, y: 6 },
  { x: 6, y: -6 },
]
type Node = Point & { f: number; g: number }
class Frontier {
  heap: Node[] = []
  push(node: Node) {
    let j = this.heap.length
    while (j > 0) {
      let p = (j - 1) >> 1
      if (this.heap[p].f <= node.f) break
      this.heap[j] = this.heap[p]
      j = p
    }
    this.heap[j] = node
  }
  pop() {
    const node = this.heap[0],
      tail = this.heap.pop()!
    if (this.heap.length) {
      let j = 0
      while (j * 2 + 1 < this.heap.length) {
        let k = j * 2 + 1
        if (this.heap[k + 1]?.f < this.heap[k].f) k++
        if (tail.f <= this.heap[k].f) break
        this.heap[j] = this.heap[k]
        j = k
      }
      this.heap[j] = tail
    }
    return node
  }
}
export function route(from: Point, to: Point, scene: string, props: Prop[]) {
  const start = { x: snap(from.x), y: snap(from.y), f: 0, g: 0 },
    goal = { x: snap(to.x), y: snap(to.y) }
  const open = new Frontier(),
    came = new Map<number, Point>(),
    cost = new Map([[id(start), 0]]),
    blocked = new Set<number>()
  open.push(start)
  let end: Point = start
  // For a click on a wall or tree, snap to the nearest walkable cell.
  if (!clear(goal, scene, props)) {
    let nearest = Infinity,
      found: Point | undefined
    for (let i = -18; i <= 18; i++)
      for (let j = -18; j <= 18; j++) {
        const p = { x: goal.x + 6 * i, y: goal.y + 6 * j },
          d = distance(p, goal)
        if (d < nearest && clear(p, scene, props)) {
          nearest = d
          found = p
        }
      }
    if (!found) return []
    Object.assign(goal, found)
  }
  for (let n = 0; n < 36000 && open.heap.length; n++) {
    const p = open.pop()
    if (p.g !== cost.get(id(p))) continue
    if (distance(p, goal) < distance(end, goal)) end = p
    if (id(p) === id(goal)) break
    for (let { x, y } of steps) {
      const q = { x: p.x + x, y: p.y + y },
        k = id(q),
        g = p.g + (x && y ? Math.SQRT2 * 6 : 6)
      if (g >= (cost.get(k) ?? Infinity) || blocked.has(k)) continue
      if (!cost.has(k) && !clear(q, scene, props)) {
        blocked.add(k)
        continue
      }
      came.set(k, p)
      cost.set(k, g)
      const dx = Math.abs(q.x - goal.x),
        dy = Math.abs(q.y - goal.y)
      open.push({ ...q, g, f: g + Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy) })
    }
  }
  const path: Point[] = []
  while (end !== start) {
    path.unshift({ x: end.x, y: end.y })
    end = came.get(id(end))!
  }
  return path
}
