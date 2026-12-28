// Campus layout in metres. Same frame as src/world/survey.ts: the origin is the
// main gate, -z runs south into the campus, +x is west and -x is east.
//
// Building positions follow the team's survey. Storeys, roofs, outside colours and
// courts follow the 2026 map recording. Signs, Block D's front and the rooms follow
// the college's public 360 degree tour. Anything marked GUESS appears in neither.
export type Rect = [xMin: number, xMax: number, zMin: number, zMax: number]
export type PlaceId = 'campus' | 'block-a' | 'block-b' | 'block-c' | 'library' | 'gym' | 'canteen' | 'ground' | 'court'

export const DAY_SECONDS = 900
export const GROUND_Y = -1.92
export const STOREY = 3.5

export const edge: Rect = [-168, 66, -236, 0]
export const wings = [
  { id: 'block-a', name: 'Block A', rect: [15, 61, -48, -6] as Rect },
  { id: 'block-b', name: 'Block B', rect: [15, 61, -92, -50] as Rect },
  { id: 'block-c', name: 'Block C', rect: [15, 61, -134, -92] as Rect },
] as const
export const library: Rect = [-78.5, -23.5, -188, -154] // Block D, confirmed by its own sign
export const gym: Rect = [-131.5, -82.5, -189.5, -154.5] // the red-brown hall, confirmed by the team
export const canteen: Rect = [-48.5, -25.5, -230, -206]
export const hostel: Rect = [-135.5, -58.5, -262, -206]
export const shed: Rect = [-163.5, -148.5, -143, -105]
export const ground: Rect = [-139, -23, -149, -17]
export const pitch = { x: -81, z: -83, length: 20.12 }
export const court = { x: -37, z: -136, w: 15, l: 26 }

// Smaller places come first because the court lies inside the ground.
export const places: { id: PlaceId; name: string; rect: Rect; level: number }[] = [
  ...wings.map((w) => ({ id: w.id, name: w.name, rect: w.rect, level: 1 })),
  { id: 'library', name: 'Library', rect: library, level: 3 },
  { id: 'gym', name: 'Gym', rect: gym, level: 2 },
  { id: 'canteen', name: 'Canteen', rect: canteen, level: 1 },
  { id: 'court', name: 'Basketball court', rect: [-46, -28, -153, -122], level: 1 },
  { id: 'ground', name: 'Ground', rect: ground, level: 1 },
  { id: 'campus', name: 'Campus', rect: edge, level: 1 },
]
export const inside = (r: Rect, x: number, z: number, pad = 0) =>
  x >= r[0] - pad && x <= r[1] + pad && z >= r[2] - pad && z <= r[3] + pad
export const placeAt = (x: number, z: number) => places.find((p) => inside(p.rect, x, z)) ?? places[places.length - 1]

// The ground lies a short flight below the drive. Steep steps line its west and south sides
// (their height is a GUESS from the recording), and earth banks slope down on the others.
export const STEPS = { n: 6, rise: -GROUND_Y / 6, run: 0.42, west: -14.4, south: -152.6, north: -16.6, east: -139.5 }
const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const tread = (into: number) => (into <= 0 ? 0 : Math.min(STEPS.n, Math.floor(into / STEPS.run) + 1) / STEPS.n)
const across = STEPS.run * (STEPS.n - 1)
/** How far down the ground is, from 0 at the drive to 1. soil gives the earth under the steps. */
function depth(x: number, z: number, soil: boolean) {
  const w = STEPS.west - x, s = z - STEPS.south, bank = (into: number) => (into > 0 ? 1 : 0)
  const west = z > STEPS.north ? smooth(w / across) : soil ? bank(w) : tread(w)
  const south = x < STEPS.east ? smooth(s / across) : soil ? bank(s) : tread(s)
  return Math.min(west, south, smooth((-12 - z) / 4.6), smooth((x + 144) / 4.5))
}
export const heightAt = (x: number, z: number) => GROUND_Y * depth(x, z, false) || 0
export const soilAt = (x: number, z: number) => GROUND_Y * depth(x, z, true)
// Block D stands on a plinth with five black steps under its canopy.
export const PLINTH = 0.75
export const frontD = -159
export const frontK = -158
export function floorAt(x: number, z: number) {
  if (x > library[0] && x < library[1] && z > library[2] && z < frontD) return PLINTH
  if (x > -57.5 && x < -44.5 && z >= frontD && z < frontD + 3.2) return PLINTH * Math.min(1, Math.max(0, (frontD + 3.2 - z) / 1.9))
  return heightAt(x, z)
}

export const levelFor = (xp: number) => 1 + Math.floor(Math.sqrt(xp / 50))
export const xpFor = (level: number) => 50 * (level - 1) ** 2

export const foods = [
  { id: 'samosa', name: 'Samosa', price: 5, energy: 15 },
  { id: 'chai', name: 'Chai', price: 3, energy: 8 },
  { id: 'dosa', name: 'Dosa', price: 12, energy: 35 },
  { id: 'biryani', name: 'Biryani', price: 25, energy: 70 },
] as const
export type FoodId = (typeof foods)[number]['id']

export const chores = [
  { id: 'pick-litter', points: 5, xp: 5, perDay: 5, name: 'Pick up litter', where: 'Around the drive and ground', verb: 'Pick up litter', spots: [[-9, -30], [8, -58], [-19, -75], [-24, -100], [9, -118]] },
  { id: 'water-plants', points: 8, xp: 8, perDay: 3, name: 'Water the plants', where: 'Beds in front of the blocks', verb: 'Water the plants', spots: [[12.2, -17], [12.2, -38], [12.2, -84], [12.2, -104]] },
  { id: 'sweep-corridor', points: 10, xp: 10, perDay: 3, name: 'Sweep the corridor', where: 'Inside Block A', verb: 'Sweep', spots: [[27.2, -14], [27.2, -23], [27.2, -32], [27.2, -41]] },
  { id: 'arrange-books', points: 12, xp: 12, perDay: 3, name: 'Arrange the books', where: 'Library, level 3', verb: 'Put the book back', spots: [[-31, -180], [-37, -180], [-43, -180], [-49, -180]] },
] as const
export type ChoreId = (typeof chores)[number]['id']

// Each wall is a rectangle facing one axis. u runs left to right for the viewer.
export type PaintWall = { id: string; name: string; x: number; y: number; z: number; w: number; h: number; ry: number }
export const paintWalls: PaintWall[] = [
  { id: 'wall-gate', name: 'the gate wall', x: 24, y: 1.25, z: -0.42, w: 14, h: 2.1, ry: Math.PI },
  { id: 'wall-east', name: 'the east wall', x: -167.6, y: 1.25, z: -70, w: 14, h: 2.1, ry: Math.PI / 2 },
  { id: 'wall-court', name: 'the library side wall', x: -23.38, y: 1.7, z: -173, w: 12, h: 2.6, ry: Math.PI / 2 },
  { id: 'wall-block-a', name: 'the Block A end wall', x: 24, y: 1.55, z: -5.7, w: 10, h: 2.4, ry: 0 },
]

export const people = [
  { id: 'arjun', name: 'Arjun' }, { id: 'ananya', name: 'Ananya' },
  { id: 'dev', name: 'Dev' }, { id: 'meera', name: 'Meera' },
  { id: 'kabir', name: 'Kabir' }, { id: 'sana', name: 'Sana' },
  { id: 'rahul', name: 'Rahul' }, { id: 'priya', name: 'Priya' },
] as const
export const female = new Set(['ananya', 'meera', 'sana', 'priya'])

// [x, z, facing] for the benches along the drive
export const benchSeats: [number, number, number][] = [[-9.2, -28, Math.PI / 2], [-9.2, -112, Math.PI / 2], [-9.2, -48, Math.PI / 2], [-9.2, -84, Math.PI / 2]]
// Notice boards: [x, z, facing]. One inside the gate, one by the Block B porch.
export const noticeBoards: [number, number, number][] = [[-5.5, -9, Math.PI / 2], [9, -61, -Math.PI / 2]]

/** Upper floors: a gallery two metres wide round each block's courtyard. */
export function gallery(id: string) {
  const w = wings.find((q) => q.id === id)
  if (!w) return null
  const zc = (w.rect[2] + w.rect[3]) / 2
  return { x0: 27, x1: 49, z0: zc - 9, z1: zc + 9, up: [27.95, zc - 8], down: [27.95, zc + 8] } as const
}
/** Each block has one lift, on the gallery beside the stairs. Its doors face the courtyard. GUESS */
export function liftAt(id: string) {
  const w = wings.find((q) => q.id === id)
  return w ? { x: 30, z: (w.rect[2] + w.rect[3]) / 2 - 9 } : null
}
/** Penalty practice at the north-west goal, shooting north. */
export const goal = { x: -44, z: -24, w: 3.2, h: 2.1, spot: -34 }
/** A leaking tap on the wall beside the shut store-room door in Block C. ry faces the player. Keep it off maps, signs and help: players find it themselves. */
export const tap: { x: number; y?: number; z: number; ry: number } = { x: 26.4, z: -133.64, ry: 0 }
