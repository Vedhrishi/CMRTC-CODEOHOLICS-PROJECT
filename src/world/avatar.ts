import { Brush, paint, ink } from './pixels'
export type Look = { skin: number; hair: number; shirt: number; glasses: boolean; bag: boolean }
export const shirts = [
  '#ffc139',
  '#47b4bc',
  '#f36c48',
  '#8375df',
  '#f9f4de',
  '#365383',
  '#db597a',
  '#222c47',
]
export const skins = ['#f9c687', '#df9359', '#b66a44', '#88472f', '#f5ad75']
export const look = (n = 0): Look => ({
  skin: n % 5,
  hair: n % 4,
  shirt: n % 8,
  glasses: n % 3 === 2,
  bag: n % 3 !== 1,
})
export function avatar(c: Brush, x: number, y: number, a: Look, t = 0, dir = 0, pose = 'idle') {
  const { r, oval } = paint(c)
  const stride = pose === 'walk' ? Math.round(Math.sin(t / 85) * 2) : 0,
    back = dir === 2,
    side = dir % 2 === 1,
    sit = pose === 'sit',
    wave = pose === 'wave'
  const face = skins[a.skin],
    shirt = shirts[a.shirt],
    hair = a.hair === 2 ? '#603128' : '#302438'
  c.save()
  c.translate(Math.round(x), Math.round(y))
  if (dir === 3) c.scale(-1, 1)
  oval(1, 0, 10, 3, '#23223e50')
  for (let s of [-1, 1]) {
    const u = s * (side ? 1 : 3) + (side ? s * stride : 0),
      v = sit ? -4 : Math.min(0, s * stride)
    r(u - 2, v - 9, 5, 9, ink)
    r(u - 1, v - 6, 3, 4, '#45516c')
    r(u - 2, v - 2, 6, 2, ink)
    r(u - 1, v - 2, 4, 1, '#e2e7dd')
  }
  c.translate(0, sit ? 3 : -Math.abs(stride))
  if (a.bag) {
    r(-8, -17, 7, 11, ink)
    r(-7, -15, 5, 8, '#a64c2c')
    r(-7, -12, 3, 1, '#ffb458')
  }
  r(-6, -19, 13, 13, ink)
  r(-5, -18, 11, 10, shirt)
  r(-5, -9, 11, 2, '#56234345')
  for (let s of [-1, 1]) {
    if (a.bag) r(s * 4, -17, 2, 7, '#5c3240')
    if (wave && s === 1) {
      r(6, -19, 5, 7, ink)
      r(7, -18, 3, 4, shirt)
      r(9, -24, 5, 7, ink)
      r(10, -23, 3, 5, face)
    } else {
      const u = side ? -3 - stride : s < 0 ? -7 : 5
      r(u, -15, 5, 8, ink)
      r(u + 1, -15, 3, 4, shirt)
      r(u + 1, -11, 3, 3, face)
    }
  }
  if (back && a.bag) {
    r(-5, -17, 11, 11, ink)
    r(-4, -16, 9, 9, '#ce6338')
    r(-3, -12, 7, 4, '#934049')
    r(-1, -11, 3, 1, '#ffca59')
  }
  if (!back && !side) {
    r(-2, -17, 5, 2, '#984735')
    r(0, -14, 1, 5, '#fff1bb')
    r(-1, -12, 3, 3, '#f9faf4')
  }
  if (pose === 'idle' && t % 2200 < 900) c.translate(0, -1)
  r(-6, -32, 13, 16, ink)
  r(-8, -30, 17, 12, ink)
  r(-7, -31, 15, 13, hair)
  r(-5, -30, 11, 14, face)
  r(-6, -26, 13, 8, face)
  r(-4, -17, 9, 1, '#b36038')
  if (!back) {
    for (let u of side ? [4] : [-3, 3]) {
      if (a.glasses) {
        r(u - 2, -24, 6, 5, ink)
        r(u - 1, -23, 4, 3, '#bfdef2')
        r(-1, -23, 3, 1, ink)
      }
      r(u, -23, 2, t % 3700 < 110 ? 1 : 3, ink)
      r(u + 1, -23, 1, 1, 'white')
    }
    r(side ? 4 : 0, -19, 2, 1, '#813836')
  }
  if (side || back) r(-7, -30, back ? 15 : 9, back ? 13 : 10, hair)
  r(-8, -30, 17, 5, hair)
  r(-6, -32, 13, 5, hair)
  r(-4, -33, 9, 2, hair)
  r(-7, -26, 3, 4, hair)
  r(-4, -27, 3, 3, hair)
  r(4, -27, 4, 2, hair)
  r(-5, -30, 5, 1, '#785056')
  r(1, -31, 3, 1, '#62414a')
  if (a.hair === 1) {
    r(-8, -29, 3, 15, hair)
    r(6, -29, 3, 15, hair)
    oval(-6, -32, 4, 4, hair)
    r(-8, -31, 4, 1, '#f86b60')
  }
  if (a.hair === 2) {
    for (let j = 0; j < 4; j++) oval(-6 + j * 4, -30, 3, (j % 2) + 3, hair)
  }
  if (a.hair === 3) {
    r(-8, -32, 16, 5, ink)
    r(-6, -34, 12, 5, '#bf3942')
    r(-7, -32, 15, 4, '#f45243')
    r(-4, -29, 15, 2, '#8a2d46')
  }
  c.restore()
}
