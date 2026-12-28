/** Where someone was at one moment, on this browser's own clock (performance.now). */
export type Spot = { t: number; x: number; y: number; z: number; yaw: number; moving: boolean }

/** Others are drawn this far behind, so there is nearly always a newer spot to move towards. */
export const DELAY = 450
const GUESS = 250 // carry on in a straight line this long when the next spot is late
const STILL = 600 // a longer gap means they stood still, not that they walked slowly
const JUMP = 12 // metres; further than this is a new place, not a walk

const turn = (a: number, b: number) => ((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI

/** Turns the room's clock into this browser's, going by the quickest message lately. */
export class Clock {
  private gap = -Infinity
  private at = 0
  local(room: number, now: number) {
    // Forgets slowly, so a lasting change in the connection is followed
    this.gap = Math.max(room - now, this.gap - (now - this.at) * 0.005)
    this.at = now
    return room - this.gap
  }
}

/** The last few places someone was, and where they are in between. */
export class Track {
  private spots: Spot[] = []
  push(s: Spot) {
    const last = this.spots.at(-1)
    if (last && s.t <= last.t) return
    if (last && Math.hypot(s.x - last.x, s.y - last.y, s.z - last.z) > JUMP) this.spots = []
    else if (last && !last.moving && s.t - last.t > STILL) this.spots.push({ ...last, t: s.t - 250 })
    this.spots.push(s)
    if (this.spots.length > 12) this.spots.splice(0, this.spots.length - 12)
  }
  at(t: number): Spot {
    const all = this.spots,
      last = all[all.length - 1]
    if (t >= last.t) {
      const old = all[all.length - 2]
      if (!last.moving || !old || last.t - old.t > STILL) return last
      const k = Math.min(t - last.t, GUESS) / (last.t - old.t)
      return { ...last, t, x: last.x + (last.x - old.x) * k, y: last.y, z: last.z + (last.z - old.z) * k }
    }
    let i = all.length - 1
    while (i > 0 && all[i - 1].t > t) i--
    const b = all[i],
      a = all[i - 1]
    if (!a) return b
    const k = (t - a.t) / (b.t - a.t)
    return {
      t,
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      z: a.z + (b.z - a.z) * k,
      yaw: a.yaw + turn(a.yaw, b.yaw) * k,
      moving: b.moving,
    }
  }
}
