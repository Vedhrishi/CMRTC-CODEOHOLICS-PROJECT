export type Brush = CanvasRenderingContext2D
export const ink = '#20283c',
  paper = '#fff2cc'
export function paint(c: Brush, seed = 7) {
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const i = (n: number) => Math.floor(rng() * n)
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function oval(x: number, y: number, a: number, b: number, color: string) {
    for (let j = -Math.floor(b); j <= b; j++) {
      let w = Math.round(a * Math.sqrt(1 - (j * j) / (b * b)))
      r(x - w, y + j, 2 * w + 1, 1, color)
    }
  }
  function line(x: number, y: number, u: number, v: number, color: string, w = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y))))
    for (let j = 0; j <= n; j++) r(x + ((u - x) * j) / n, y + ((v - y) * j) / n, w, w, color)
  }
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    d: number,
    front: string,
    side: string,
    top: string,
  ) {
    for (let j = d; j > 0; j--) {
      r(x + j, y - j, w, h, side)
      r(x + j, y - j, w, 1, top)
    }
    r(x, y, w, h, front)
  }
  const label = (t: string, x: number, y: number, size: number, color: string, max = 900) => {
    c.textAlign = 'center'
    c.font = 'bold ' + size + 'px monospace'
    c.fillStyle = color
    c.fillText(t, x, y, max)
  }
  return { i, r, line, oval, box, label, rng }
}
export const glyphs =
  'A:0e11111f111111 B:1e11111e11111e C:0f10101010100f D:1e11111111111e E:1f10101e10101f F:1f10101e101010 G:0f10101711110f H:1111111f111111 I:1f04040404041f J:0702020212120c K:11121418141211 L:1010101010101f M:111b1515111111 N:11191513111111 O:0e11111111110e P:1e11111e101010 Q:0e11111115120d R:1e11111e141211 S:0f10100e01011e T:1f040404040404 U:1111111111110e V:11111111110a04 W:1111111515150a X:11110a040a1111 Y:11110a04040404 Z:1f01020408101f 0:0e11131519110e 1:040c040404040e 2:0e11010204081f 3:1e01010e01011e 4:02060a121f0202 5:1f10101e01011e 6:0f10101e11110e 7:1f010204080808 8:0e11110e11110e 9:0e11110f01011e'
    .split(' ')
    .map((s) => s.split(':'))
export function letters(c: Brush, text: string, x: number, y: number, color: string, s = 1, sy = s) {
  x -= Math.round(((text.length * 6 - 1) * s) / 2)
  c.fillStyle = color
  for (let ch of text.toUpperCase()) {
    const g = glyphs.find(([l]) => l === ch)?.[1] || ''
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 5; b++)
        if (parseInt(g.slice(a * 2, a * 2 + 2), 16) & (16 >> b)) c.fillRect(x + b * s, y + a * sy, s, sy)
    x += s * 6
  }
}
