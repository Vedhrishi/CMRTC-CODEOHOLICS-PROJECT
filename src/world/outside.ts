import { Brush, paint, ink, paper, letters } from './pixels'
export function garden(c: Brush) {
  const { r, i, line, oval } = paint(c)
  r(-1100, -1500, 2200, 2400, '#99c954')
  for (let n = 0; n < 24000; n++) {
    let x = i(1940) - 970,
      y = i(1600) - 1050
    r(x, y, i(5) + 1, 2, ['#8bbe4a', '#c9db62', '#78af50', '#afd254'][i(4)])
    if (n % 4 === 0) {
      r(x, y - 2, 1, 3, '#599854')
      r(x + 2, y - 1, 1, 2, '#599854')
    }
  }
  function path(x: number, y: number, w: number, h: number) {
    r(x - 6, y - 6, w + 12, h + 12, '#58874e')
    r(x - 5, y - 5, w + 10, h + 9, '#fff1bf')
    r(x - 2, y - 2, w + 4, h + 4, '#c29877')
    r(x, y, w, h, '#dab287')
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    for (let b = 0; b < h + 8; b += 6)
      for (let a = b % 12 ? 0 : -12; a < w + 14; a += 24) {
        const u = x + a,
          v = y + b
        let color = ['#f5d49b', '#f5d8a4', '#f1ce94', '#f4d39f', '#edc993'][i(5)]
        for (let j = -5; j <= 5; j++) {
          let w = 11 - 2 * Math.abs(j)
          r(u - w, v + j, 2 * w + 1, 1, color)
        }
        line(u - 10, v, u, v - 5, '#ffe4ac')
        r(u + i(7), v + 2, i(3), 1, '#ecc594')
      }
    c.restore()
  }
  for (let x of [-600, -300, 0, 300, 600]) path(x - 64, -910, 128, 980)
  for (let y of [-785, -509, -225, 107]) path(-810, y - 31, 1620, 62)
  path(-84, -125, 168, 267)
  for (let y of [-93, -369, -645]) path(-810, y - 22, 1620, 44)
  r(-950, 150, 1900, 110, '#566074')
  r(-950, 155, 1900, 100, '#777c86')
  for (let x = -950; x < 950; x += 40) {
    r(x, 205, 21, 3, paper)
    r(x, 145, 20, 5, '#cc573a')
    r(x + 20, 145, 20, 5, paper)
  }
  for (let y = 157; y < 250; y += 12) r(-49, y, 98, 7, '#f2e2ba')
  for (let n = 0; n < 700; n++) r(i(1600) - 800, 156 + i(98), i(7), 1, '#646a7a')
  for (let s of [-1, 1]) {
    for (let x = 85; x < 810; x += 12) {
      r(s * x - 6, 15, 12, 4, '#886054')
      r(s * x - 6, 8, 12, 7, '#dfaa72')
      r(s * x - 6, 6, 12, 3, paper)
      r(s * x - 6, -21, 12, 2, ink)
      for (let j = -4; j < 6; j += 4) r(s * x + j, -25, 1, 31, ink)
      if ((x - 85) % 48 === 0) {
        r(s * x - 5, -31, 10, 48, '#864939')
        r(s * x - 5, -30, 7, 45, '#df784d')
        r(s * x - 7, -34, 14, 4, paper)
      }
    }
    for (let y = -880; y < 100; y += 24)
      if (y > 15 || (y < -138 && Math.abs((-y % 276) - 93) > 50)) {
        const u = s * (y > -125 ? 84 : 65)
        r(u - 4, y, 8, 24, y % 48 ? '#d67852' : '#ffedb6')
      }
    for (let y = -861; y < 90; y += 49) {
      const x = s * (y > -125 ? 95 : 86)
      oval(x, y, 16, 6, '#497544')
      for (let j = 0; j < 70; j++) {
        let u = x - 13 + i(26),
          v = y - i(9)
        r(u, v, 4, 4, j % 3 ? '#479448' : '#88c648')
        if (j % 3 === 0) r(u, v - 1, 2, 2, ['#ff784b', '#ffd14f', '#fff3ac', '#ed4661'][i(4)])
      }
    }
  }
  for (let j = 0; j < 110; j++) {
    let x = i(130) - 65,
      y = i(320) - 190
    if (Math.abs(x) > 36) line(x, y, x + 2, y - 1, ['#c58a3d', '#81a33e', '#e99532'][i(3)], 2)
  }
}
const palettes = [
  ['#19544a', '#237052', '#368e45', '#63af3e', '#98cd40', '#cdda51'],
  ['#154c46', '#176457', '#20845c', '#3da756', '#6fc94f', '#a6dc5a'],
  ['#773550', '#b83645', '#db4a3c', '#f76b38', '#ff9142', '#ffbc4c'],
  ['#2d6042', '#568536', '#7ca336', '#aabe31', '#dfd94a', '#ffeb79'],
]
export function tree(c: Brush, x: number, y: number, k = 0, size = 1) {
  const { r, i, oval, line } = paint(c, Math.abs(x * 64 + y))
  const p = palettes[k]
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  oval(19, 0, 39, 13, '#19364445')
  oval(28, 5, 29, 7, '#19364424')
  oval(1, 0, 12, 4, '#1541388a')
  for (let z of [-1, 1]) {
    line(0, -18, z * 10, -2, '#543536', 4)
    line(-2, -20, z * 10, -1, '#995237', 2)
    line(-1, -25, z * 19, -48, '#5b3434', 5)
  }
  r(-5, -54, 12, 49, '#573337')
  r(-4, -44, 7, 41, '#995236')
  r(-4, -28, 3, 23, '#c87842')
  r(0, -17, 1, 11, '#733431')
  for (let [a, b, w] of [
    [0, -45, 29],
    [-20, -44, 20],
    [21, -50, 22],
    [-18, -63, 20],
    [8, -66, 25],
    [0, -79, 17],
  ]) {
    oval(a, b, w, w * 0.72, p[0])
    for (let j = 0; j < 100; j++) {
      let u = i(w * 2) - w,
        v = i(w * 1.45) - w * 0.73
      if (u * u + v * v * 1.8 > w * w) continue
      let col = Math.max(0, Math.min(4, Math.floor(1.8 - u * 0.045 - v * 0.13 + i(2))))
      oval(a + u, b + v, i(5) + 3, i(4) + 2, p[col])
      r(a + u - 2, b + v - 3, 4, 2, p[col + 1])
      r(a + u - 4, b + v - 1, 2, 1, p[col + 1])
    }
  }
  for (let j = 0; j < 110; j++) {
    let u = i(66) - 33,
      v = i(36) - 78
    r(u, v, i(4) + 1, 2, p[i(3) + 2])
    r(u - 1, v + 2, 2, 2, p[i(4) + 1])
  }
  c.restore()
}
export function palm(c: Brush, x: number, y: number) {
  const { r, line, oval, i } = paint(c, x + 80)
  oval(x + 9, y, 18, 5, '#20384950')
  for (let j = 0; j < 76; j += 4) {
    let u = x - Math.round(Math.sin(j / 45) * 6)
    r(u, y - j, 6, 5, '#673c34')
    r(u, y - j, 4, 4, '#b57745')
    r(u, y - j, 2, 3, '#e9ad60')
  }
  for (let s of [-1, 1])
    for (let q of [0, 1, 2, 3]) {
      for (let j = 0; j < 35; j++) {
        let u = x - 4 + s * j * (1 - q * 0.18),
          v = y - 76 - j * (0.93 + q * 0.52) + 0.036 * j * j
        line(u, v, u + s * 3, v + 7 + i(6), '#185447', 2)
        line(u, v - 1, u + s * 2, v + 6, ['#328145', '#499d41', '#7bbc38', '#a4cb40'][q], 2)
      }
    }
}
export function block(c: Brush, x: number, y: number, title: string, floors = 3) {
  const { r, line, box, oval } = paint(c, x)
  const h = floors * 36 + 15
  oval(x + 10, y, 122, 17, '#32314440')
  c.save()
  c.translate(x, y)
  box(-107, -h, 214, h, 22, '#efb97f', '#a65d4a', '#ffd496')
  for (let f = 0; f < floors; f++) {
    let v = -36 * (f + 1)
    r(-106, v, 213, 6, '#b76d4e')
    for (let a = -102; a < 105; a += 26) {
      r(a, v + 6, 20, 26, '#8a4840')
      r(a + 1, v + 7, 19, 22, '#364362')
      for (let j = 0; j < 3; j++) {
        r(a + 2 + j * 6, v + 10, 5, 15, '#51869a')
        r(a + 2 + j * 6, v + 11, 3, 7, '#89c3c6')
        r(a + 2 + j * 6, v + 20, 5, 4, '#385475')
      }
      r(a - 1, v + 27, 22, 3, paper)
      r(a - 4, v, 4, 36, '#ffe2a2')
    }
    r(-109, v - 2, 218, 5, '#cb5236')
    r(-109, v - 3, 218, 2, '#fff1c1')
    line(109, v - 3, 129, v - 23, '#9f3e34', 4)
    for (let u = 0; u < 3; u++) r(111 + u * 6, v + 4 - u * 6, 4, 20, '#58384a')
  }
  box(-112, -h - 2, 224, 12, 24, '#e57849', '#ab4737', '#ffdda0')
  r(-113, -h - 4, 226, 3, paper)
  for (let u of [-102, -50, 46, 99]) {
    r(u - 4, -h, 9, h, '#a74435')
    r(u - 4, -h, 6, h, '#e3673f')
    r(u - 4, -h, 2, h, '#ff9555')
  }
  box(-33, -h - 11, 62, h + 10, 8, '#ffe0a5', '#bd6448', '#fff3c4')
  for (let a = -25; a < 26; a += 9) {
    r(a, -h + 4, 7, h - 44, '#243853')
    r(a + 1, -h + 6, 5, h - 52, '#437487')
    r(a + 1, -h + 6, 2, h - 72, '#8ad0d6')
  }
  r(-24, -31, 48, 30, ink)
  r(-20, -26, 16, 26, '#446e82')
  r(2, -26, 16, 26, '#325364')
  for (let j = 0; j < 3; j++) {
    r(-29 - j * 3, j * 3 - 2, 58 + j * 6, 3, '#916352')
    r(-29 - j * 3, j * 3 - 2, 58 + j * 6, 2, '#fff0c1')
  }
  box(-48, -48, 96, 16, 4, ink, '#343455', paper)
  if (title.length <= 15) letters(c, title, 0, -44, '#ffdf71')
  else paint(c).label(title, 0, -37, 9, paper, 90)
  c.restore()
}
export function gate(c: Brush) {
  const { r, box, oval, line } = paint(c)
  oval(8, 12, 107, 10, '#45253c33')
  for (let s of [-1, 1]) {
    let x = 79 * s
    for (let j = 0; j < 16; j++) r(s * (66 + j), -20 - j, 1, 33, '#263144')
    r(x - 9, -43, 18, 59, '#883e3a')
    box(x - 9, -64, 17, 78, 6, '#f8be79', '#9e513e', '#ffe6a2')
    for (let j = 0; j < 12; j++) {
      r(x - 9, -61 + j * 6, 17, 1, '#d68b56')
      r(x - 6 + (j % 2) * 7, -61 + j * 6, 1, 6, '#d68b56')
    }
    r(x - 9, -62, 3, 73, '#ffe5a7')
    r(x + 5, -62, 3, 73, '#ce7653')
    for (let y of [-65, -50, 5, 12]) {
      r(x - 12, y, 23, 5, '#a24733')
      r(x - 12, y, 23, 2, paper)
    }
    box(x - 12, -87, 23, 27, 5, '#d04b33', '#943739', '#ff945a')
    r(x - 13, -89, 26, 4, paper)
    r(x - 10, -84, 3, 15, '#ff9760')
    r(x - 5, -99, 10, 9, ink)
    r(x - 4, -98, 8, 7, '#fff5b9')
    r(x - 6, -100, 12, 2, '#954239')
    r(x - 3, -102, 6, 2, '#cd5833')
    r(x - 5, -38, 10, 16, '#452f3c')
    r(x - 3, -36, 6, 10, '#ffdb64')
    r(x - 2, -35, 3, 8, paper)
    for (let j = 0; j < 4; j++) {
      let u = s * (68 - j * 3)
      r(u, -34 + j * 3, 2, 46 - j * 3, ink)
      r(u, -31 + j * 3, 1, 41 - j * 3, '#677477')
    }
    line(s * 58, -22, s * 68, -32, ink, 2)
  }
  box(-108, -85, 216, 30, 6, '#723538', '#632d35', '#ffcd78')
  r(-110, -86, 220, 3, '#fff0ad')
  r(-108, -83, 216, 24, '#1c2d49')
  r(-104, -81, 208, 1, '#d59350')
  r(-110, -59, 220, 2, '#ffd377')
  r(-110, -57, 220, 3, '#b64a32')
  c.save()
  c.scale(1.5, 1)
  letters(c, 'CMR TECHNICAL CAMPUS', 0, -77, '#fff1be', 1, 2)
  c.restore()
  for (let s of [-1, 1]) {
    oval(s * 98, -71, 3, 3, '#ffbc4e')
    r(s * 98 - 1, -72, 3, 3, paper)
  }
}
export function bus(c: Brush, x: number, y: number) {
  const { r, box, oval } = paint(c)
  c.save()
  c.translate(x, y)
  oval(4, 0, 66, 9, '#21213d56')
  box(-61, -44, 119, 39, 9, '#f8aa20', '#d56822', '#ffec91')
  r(-60, -40, 117, 21, ink)
  for (let j = -57; j < 48; j += 14) {
    r(j, -38, 12, 16, '#3a5c75')
    r(j, -38, 11, 7, '#6397ad')
    r(j + 1, -38, 2, 10, '#abd5d4')
  }
  r(-60, -15, 118, 3, '#9b4226')
  r(-61, -6, 121, 3, ink)
  r(40, -38, 15, 33, ink)
  r(42, -36, 11, 21, '#5291a3')
  for (let a of [-43, 29]) {
    oval(a, -4, 9, 9, ink)
    oval(a, -4, 5, 5, '#91a0a3')
    oval(a, -4, 3, 3, '#484354')
  }
  r(-28, -18, 44, 10, '#ffce3c')
  letters(c, 'CMRTC', -6, -17, ink)
  c.restore()
}
export function prop(c: Brush, x: number, y: number, kind: string) {
  const { r, box, oval, line } = paint(c)
  c.save()
  c.translate(x, y)
  oval(3, 0, 17, 4, '#2621374f')
  if (kind === 'lamp') {
    r(-2, -47, 5, 47, ink)
    r(-1, -46, 1, 45, '#65767a')
    r(-5, -4, 11, 5, ink)
    r(-7, -56, 15, 14, ink)
    r(-5, -54, 11, 10, '#ffce55')
    r(-4, -54, 8, 8, paper)
    r(-8, -57, 17, 3, ink)
    r(-5, -60, 11, 4, ink)
    r(-1, -63, 3, 3, ink)
  } else if (kind === 'bench') {
    for (let a of [-14, 12]) r(a, -18, 3, 19, ink)
    for (let v of [-17, -12, -6]) box(-18, v, 36, 4, 2, '#c46032', '#793736', '#ffae56')
  } else {
    r(-3, -39, 6, 40, '#58333a')
    r(-2, -39, 2, 38, '#b05735')
    box(-17, -42, 34, 32, 3, ink, '#87402c', '#ffe18e')
    r(-15, -40, 30, 28, '#ffcd52')
    if (kind === 'credit') {
      letters(c, 'BUILT', 0, -36, ink)
      letters(c, 'BY', 0, -26, ink)
      r(-7, -16, 15, 2, ink)
    } else {
      r(-13, -38, 26, 23, '#53377e')
      line(-9, -19, 5, -35, '#ff7960', 3)
      line(0, -18, 8, -27, '#ffc341', 2)
      r(-10, -35, 8, 2, paper)
    }
  }
  c.restore()
}
