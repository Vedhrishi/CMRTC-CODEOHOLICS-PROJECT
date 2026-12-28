import {doors,units,walkable} from './survey'
import { rooms } from '../rooms'
export type Point = { x: number; y: number }
export type Prop = Point & { kind: string; title?: string; index?: number; size?: number }
export type Place = Point & { name: string; action: string; board: string }
export const places: Place[] = [
  ['Block A', 'Classrooms', 'Rooms'],
  ['Auditorium', 'Registration desk', 'Events'],
  ['Administration', 'Verification help desk', 'Account'],
  ['Placement office', 'Alumni & companies', 'Placement'],
  ['Block B', 'Classrooms', 'Rooms'],
  ['Central library', 'Study resources', 'Resources'],
  ['Block C', 'Classrooms', 'Rooms'],
  ['Computer centre', 'Project showcase', 'Projects'],
  ['Block D', 'Classrooms', 'Rooms'],
  ['Club square', 'Virtual club booths', 'Clubs'],
  ['Seminar halls', 'Campus sessions', 'Events'],
  ['Research centres', 'Project showcase', 'Projects'],
  ['Block K','Campus sessions','Events'],['Basketball court','Fixtures & signups','Sports'],
  ['Back gate exterior','North entrance','Notices'],
  ['Girls hostel exterior', 'Residential boundary', 'Notices'],['Boys hostel exterior', 'Residential boundary', 'Notices'],
  ['Cafeteria', 'Social tables', 'People'],
  ['Indoor sports', 'Fixtures & signups', 'Sports'],
  ['Outdoor grounds', 'Fixtures & signups', 'Sports'],
  ['Labs', 'Project showcase', 'Projects'],
  ['Staff room', 'Help desk', 'Account'],
  ['Dispensary', 'Campus updates', 'Notices'],
  ['Guest house exterior', 'Campus updates', 'Notices'],
  ['Exam section', 'Bulletins', 'Notices'],
  ['Training lab', 'Careers', 'Placement'],
].map(([name,action,board])=>{
 const d=doors.find(o=>o.name===name)!
 return {x:(d.x-(d.west?4:0))*units,y:(d.z-(d.west?4.5:0))*units,name,action,board}
})
export const gateName = 'Main gate'
export const hall = 'Auditorium',
  foyer = 'Auditorium foyer'
export function placeFor(name: string) {
  return places.find(
    (p) =>
      p.name ===
      (rooms.includes(name)
        ? 'Block ' + name[0]
        : name === foyer
          ? hall
          : name.startsWith('Booth · ')
            ? 'Club square'
            : name),
  )
}
export const outside: Prop[] = places.map(({ x, y, name }) => ({ x, y, title: name, kind: 'building' }))
outside.push({kind:'credit',x:-21,y:6},{kind:'poster',x:21,y:6},{kind:'poster',x:-4*44,y:-4*152})
export function interior(name: string, clubs: string[] = []): Prop[] {
  const props: Prop[] = [
    { x: 0, y: 148, kind: 'exit' },
    { x: 0, y: -91, kind: 'board' },
  ]
  if (name === 'Club square') {
    clubs.forEach((title, j) =>
      props.push({ kind: 'stall', title, x: ((j % 5) - 2) * 78, y: Math.floor(j / 5) * 59 - 46 }),
    )
    return props
  }
  if (name === 'Indoor sports' || name === 'Outdoor grounds')
    return [...props, { kind: 'net', x: 0, y: 18 }]
  if (name === foyer)
    return [
      ...props,
      { x: 0, y: 0, kind: 'desk' },
      { x: -80, y:-87,kind:'door' },{ x: 80, y:-87,kind:'door' },
      { x: -129, y: -73, kind: 'poster' },
      { x: 129, y: -73, kind: 'poster' },
    ]
  if (name.startsWith('Block '))
    return [...props, ...[-1, 1].map((s) => ({ x: 130 * s, y: -82, kind: 'door' }))]
  let rows =
    name === hall
      ? 6
      : rooms.includes(name)
        ? name[0] === 'D'
          ? 3
          : 4
        : name === 'Administration' || name === 'Placement office'
          ? 1
          : 3
  for (let j = 0; j < rows; j++)
    for (let s of [-1, 1])
      for (let a = 0; a < (name === hall ? 5 : 2); a++) {
        let x = s * (name === hall ? 39 + a * 27 : 62 + a * 78),
          y = (name === hall ? -39 : -34) + j * (name === hall ? 30 : 50)
        props.push({
          x,
          y,
          kind:
            name === hall
              ? 'chair'
              : name.startsWith('Booth') || ['Labs', 'Computer centre', 'Training lab'].includes(name)
                ? 'pc'
                : 'bench',
          index: props.length - 2,
        })
      }
  return props
}
export const key = (p: Point) => p.x + ',' + p.y
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function clear(p: Point, scene: string, props: Prop[]) {
  const { x, y } = p
  if(scene===gateName)return walkable(x/units,y/units)
  return (
    Math.abs(x) < 194 &&
    y < 156 &&
    y >= -79 &&
    !props.some((o) =>
      o.index !== undefined || ['desk', 'net', 'stall'].includes(o.kind)
        ? Math.abs(o.x - x) <
            (o.kind === 'chair' ? 13 : o.kind === 'desk' ? 65 : o.kind === 'net' ? 91 : 32) &&
          Math.abs(o.y - y) < 10
        : false,
    )
  )
}
