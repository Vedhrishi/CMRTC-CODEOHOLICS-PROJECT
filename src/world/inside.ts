import { Brush, paint, ink, letters, paper } from './pixels'
import { hall, foyer, Prop } from './map'
import { rooms } from '../rooms'
import { prop } from './outside'
export function floor(c: Brush, scene: string) {
  const { r, i, box, line, oval } = paint(c)
  const show = scene === hall || scene === foyer,
    club = scene.startsWith('Booth'),
    school = rooms.includes(scene)
  r(-900, -900, 1800, 1800, '#172238')
  for (let j = 0; j < 800; j++) r(i(1100) - 550, i(700) - 350, 2, 2, '#22314a')
  box(-222, -104, 434, 287, 23, '#67434a', '#412d46', '#5d3951')
  r(-221, -103, 432, 269, show ? '#732440' : '#926856')
  for (let y = -103; y < 166; y += 13)
    for (let x = -221; x < 210; x += 24) {
      r(
        x,
        y,
        23,
        12,
        show
          ? Math.abs(x + 12) < 33 || Math.abs(x) > 173
            ? '#b44144'
            : '#4d3045'
          : club
            ? '#303752'
            : i(3)
              ? '#f5cf8d'
              : '#f5c987',
      )
      if (!show && !club) {
        r(x, y, 22, 1, paper)
        r(x + i(9), y + 7, 8, 1, '#edba7f')
      }
    }
  for (let s of [-1, 1]) {
    let x = s < 0 ? -222 : 200
    box(x, -206, 12, 370, 10, '#8c4b44', '#5c3541', '#ffce83')
    r(x, -205, 3, 369, '#f38b50')
    for (let y = -82; y < 149; y += 52) {
      r(x, y, 13, 6, paper)
      if (show) r(x + 2, y - 4, 8, 11, '#ffce49')
    }
  }
  r(-213, -209, 415, 114, show ? '#512541' : club ? '#24314e' : '#ffe2a7')
  r(-213, -209, 415, 7, '#bb593e')
  r(-213, -202, 415, 4, '#e59956')
  r(-213, -103, 415, 8, '#984e3b')
  for (let x of [-189, -139, 139, 188]) {
    if (show) {
      for (let j = -24; j < 24; j += 8) {
        r(x + j, -196, 8, 98, '#8f2541')
        r(x + j, -196, 4, 95, '#c83242')
        r(x + j, -196, 1, 91, '#f25747')
      }
      r(x - 26, -196, 53, 7, '#ffbf4f')
    } else if (scene === 'Central library') {
      box(x - 22, -183, 44, 82, 4, '#6a3940', '#47293b', '#b97546')
      for (let y = -165; y < -100; y += 16)
        for (let j = -20; j < 20; j += 4)
          r(x + j, y - 12, 3, 9 + i(6), ['#ffb447', '#ca493e', '#6abbad', paper][i(4)])
    } else {
      box(x - 20, -186, 39, 64, 3, '#b1714f', '#953c35', paper)
      for (let u of [-17, 1])
        for (let y of [-183, -155]) {
          r(x + u, y, 15, 26, '#84d6eb')
          r(x + u, y + 14, 15, 12, '#3ea361')
          oval(x + u + 7, y + 14, 7, 6, '#88ba48')
          line(x + u + 1, y + 14, x + u + 13, y + 2, '#ceffed', 2)
        }
      r(x - 22, -126, 43, 5, paper)
    }
  }
  if (scene === 'Indoor sports' || scene === 'Outdoor grounds') {
    r(-195, -92, 390, 256, scene === 'Indoor sports' ? '#328481' : '#4b9b52')
    for (let i = -168; i <= 168; i += 56) r(i, -92, 28, 256, '#daf2841f')
    for (let s of [-1, 1]) {
      r(s * 115, -73, 2, 196, paper)
      r(s * 90, -73, 2, 196, paper)
      r(-115, s * 96 + 23, 232, 2, paper)
      r(-115, s * 34 + 23, 232, 2, paper)
    }
    r(0, -73, 2, 194, paper)
    oval(145, 70, 9, 6, '#0003')
    oval(142, 62, 7, 7, '#e56935')
    line(135, 62, 149, 62, ink)
    line(142, 55, 142, 69, ink)
  }
  if (scene === 'Cafeteria') {
    box(-166, -102, 315, 17, 6, '#934340', '#653341', '#ffc864')
    for (let j = 0; j < 9; j++) {
      let x = -149 + j * 33
      r(x, -115, 10, 12, '#fcf0c9')
      r(x, -116, 10, 3, '#964528')
      oval(x + 19, -105, 9, 4, paper)
      oval(x + 19, -107, 6, 3, '#ed9c26')
    }
  }
  if (club) {
    const hue = Array.from(scene).reduce((a, b) => (a * 23 + b.charCodeAt(0)) % 360, 0)
    for (let s of [-1, 1]) {
      const x = s * 140
      r(x - 44, -187, 84, 75, '#181a36')
      for (let j = 0; j < 9; j++)
        r(x - 41 + j * 9, -182, 3, 53, 'hsl(' + hue + ' 76% ' + (35 + 5 * (j % 5)) + '%)')
      r(x - 42, -160, 82, 24, '#121931')
      paint(c).label(
        scene.includes('CodeOHolics')
          ? s === 1
            ? 'CONTRIBUTORS'
            : 'CODE CHALLENGE'
          : s === 1
            ? 'OUR PROJECTS'
            : 'MEET THE CLUB',
        x,
        -146,
        8,
        '#7ffde4',
        77,
      )
      r(x - 43, -115, 84, 2, '#93ffde')
    }
  }
  if (show) {
    for (let j = 0; j < 4; j++)
      box(
        -165 + j * 4,
        -101 - j * 4,
        330 - j * 8,
        28,
        4,
        j === 3 ? '#cf7841' : '#aa4740',
        '#672541',
        '#ffbb61',
      )
    for (let x of [-152, 147]) {
      r(x - 9, -150, 20, 43, ink)
      for (let v of [-140, -119]) {
        oval(x, v, 8, 8, '#455074')
        oval(x, v, 5, 5, ink)
      }
    }
    box(-118, -132, 26, 41, 6, '#8d3940', '#602e3c', '#ffd465')
    r(-122, -135, 34, 6, '#e3a24b')
    line(-105, -135, -105, -146, ink, 2)
    line(-106, -146, -99, -149, ink, 2)
  } else if (school) {
    box(-134, -97, 62, 24, 10, '#bb603d', '#713844', '#ffb359')
    r(-130, -99, 16, 3, paper)
    r(-119, -103, 13, 3, '#335065')
    r(-8, -202, 4, 12, ink)
    box(-18, -191, 27, 10, 3, paper, '#908989', '#fff')
    oval(3, -186, 4, 4, ink)
    oval(3, -186, 2, 2, '#88edff')
    box(76, -169, 40, 44, 2, ink, '#985047', paper)
    r(78, -167, 36, 40, '#77cdd8')
    letters(c, scene, 96, -150, ink)
  }
  for (let s of [-1, 1]) {
    let x = s * 181
    box(x - 7, -93, 15, 17, 3, '#c55739', '#773944', '#f4a95e')
    for (let j = 0; j < 18; j++)
      line(x, -94, x - 13 + i(26), -103 - i(18), ['#35714b', '#48a346', '#91bd37'][i(3)], 3)
  }
}
export function furniture(c: Brush, p: Prop, scene: string, text: string) {
  const { r, box, oval, label, line } = paint(c, p.x + 500 + p.y)
  const { kind, x, y } = p
  c.save()
  c.translate(x, y)
  if (kind === 'stall') {
    c.scale(0.82,1)
    const name = p.title || '',
      hue = Array.from(name).reduce((a, b) => (a * 29 + b.charCodeAt(0)) % 360, 0)
    const color = 'hsl(' + hue + ' 69% 51%)'
    oval(3, 0, 35, 6, '#0003')
    for (let u of [-28, 25]) r(u, -43, 4, 43, ink)
    box(-33, -15, 65, 15, 3, ink, '#73384b', '#ffce8c')
    box(-35, -47, 70, 14, 3, color, ink, paper)
    for (let j = 0; j < 7; j++) {
      r(-35 + j * 10, -46, 5, 12, paper)
      r(-35 + j * 10, -34, 10, 3, color)
    }
    r(-12, -29, 24, 14, ink)
    label(name.slice(0, 2).toUpperCase(), 0, -19, 9, '#a3edec')
    label(name, 0, -5, 8, paper, 61)
  } else if (kind === 'net') {
    for (let j = -90; j <= 90; j += 4) r(j, -25, 1, 25, '#18223f8a')
    for (let j = 0; j < 7; j++) r(-90, -25 + j * 4, 181, 1, '#18223f8a')
    r(-91, -26, 183, 2, paper)
    for (let x of [-92, 90]) r(x, -28, 3, 30, ink)
  } else if (kind === 'board') {
    const wide = scene === hall || scene === foyer || scene.startsWith('Booth')
    let w = wide ? 86 : 66
    box(-w, -87, w * 2, 65, 4, ink, '#492b37', '#fff1c2')
    r(-w + 3, -84, w * 2 - 6, 59, wide ? '#28234e' : '#195956')
    if (wide) {
      for (let j = 0; j < 12; j++) r(-w + 5 + j * 14, -82, 8, 2, j % 2 ? '#6ae5ce' : '#fa855a')
      for (let j = 0; j < 4; j++) line(-w + 5 + j * 6, -30, -w + 20 + j * 6, -45, '#8851b4', 3)
      label(
        scene.startsWith('Booth') ? 'VIRTUAL CLUB ROOM' : scene === foyer ? 'REGISTRATION' : 'ON STAGE',
        0,
        -66,
        8,
        '#60ede2',
      )
      label(text, 0, -49, 13, paper, 156)
      label('C M R T C', 0, -33, 7, '#ffbf42')
    } else {
      letters(c, rooms.includes(scene) ? scene : 'CMRTC', 0, -76, '#ffdf70')
      label(text, 0, -54, 11, paper, 119)
      line(-33, -47, 34, -47, '#77ac8b')
      label('E  /  OPEN', 0, -33, 8, '#9bdbc3')
    }
  } else if (kind === 'exit') {
    r(-29, -4, 58, 17, ink)
    letters(c, 'EXIT', 0, 1, paper)
  } else if (kind === 'chair') {
    oval(3, 2, 14, 4, '#16173480')
    box(-11, -22, 21, 22, 3, '#502038', '#42192d', '#f4795c')
    r(-9, -21, 17, 19, '#ad2945')
    r(-8, -19, 15, 12, '#d34547')
    r(-12, -7, 24, 5, '#f5674d')
    r(-12, -2, 24, 3, '#651e36')
  } else if (kind === 'poster') prop(c, 0, 0, 'poster')
  else if (kind === 'door') {
    box(-21, -76, 42, 77, 3, ink, '#833e46', paper)
    r(-17, -71, 34, 70, '#965137')
    r(-12, -64, 24, 21, '#588594')
    r(10, -37, 4, 4, '#ffc85e')
  } else {
    let w = kind === 'desk' ? 60 : 30
    oval(4, 1, w + 4, 6, '#52284650')
    for (let a of [-w + 3, w - 6]) r(a, -17, 5, 19, ink)
    box(-w, -17, w * 2, kind === 'desk' ? 19 : 10, 8, '#974539', '#623444', '#e9a051')
    r(-w, -17, w * 2, 3, '#ffce7b')
    r(-w + 2, -20, 17, 3, paper)
    if (kind === 'desk') {
      label('REGISTER HERE', 0, -4, 10, paper)
      r(29, -38, 24, 15, ink)
      r(31, -36, 20, 10, '#76dade')
    } else if (kind === 'pc') {
      r(-22, -51, 46, 33, '#65eaff26')
      r(-19, -49, 40, 28, '#63edff4a')
      box(-17, -47, 34, 23, 3, ink, '#575389', '#9089a7')
      r(-15, -45, 30, 19, '#12426d')
      r(-2, -24, 5, 5, ink)
      for (let j = 0; j < 5; j++) r(-12, -42 + j * 3, 7 + j * 3, 1, j % 2 ? '#89ffba' : '#60cafc')
    } else {
      r(3, -23, 13, 5, '#2a5967')
      r(3, -21, 13, 2, paper)
      r(7, -24, 12, 3, '#ef6647')
    }
  }
  c.restore()
}
