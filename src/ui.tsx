import { useEffect, useRef } from 'react'
import { Mesh } from './world/mesh'
import { Camera,software } from './world/render'
import { student } from './world/student'
import { Look, look } from './world/avatar'
import { View } from './access'
import { Command } from './model'
import { World } from './world/engine'
import { ChevronRight } from 'lucide-react'
export type UI = {
  v: View
  go: (page: string) => void
  close: () => void
  run: (cmd: Command, msg?: string) => Promise<boolean>
  tell: (msg: string) => void
  travel: (name: string, instant?: boolean) => void
  world?: World
  room?: string
  scene: string
  select: (id: string) => void
  slug: string
}
const portraits=new Map<string, ImageData>()
export function Portrait({ a = look(), size = 48 }: { a?: Look; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let c = ref.current?.getContext('2d')
    if (c) {
      const key=JSON.stringify(a)
      let image=portraits.get(key)
      if(!image){
        const mesh=new Mesh()
        student(mesh,0,0,-.27,a)
        software(c,new Camera([0,1.61,1.12],0,.055,112,112,.79),new Mesh(),mesh,{z:new Float32Array(1),n:1,extent:10})
        image=c.getImageData(0,0,112,112)
        if(portraits.size>80)portraits.clear()
        portraits.set(key,image)
      }else c.putImageData(image,0,0)
    }
  }, [a])
  return (
    <canvas
      className="portrait"
      ref={ref}
      width="112"
      height="112"
      style={{ width: size, height: size }}
      aria-hidden
    />
  )
}
export function Row({
  title,
  sub,
  icon,
  onClick,
}: {
  title: string
  sub?: string
  icon?: React.ReactNode
  onClick: () => void
}) {
  return (
    <button className="row" onClick={onClick}>
      {icon}
      <span className="flex-1">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      <ChevronRight size={16} />
    </button>
  )
}
export function Emblem({ id }: { id: string }) {
  const seed = Array.from(id).reduce((s, k) => (s * 31 + k.charCodeAt(0)) | 0, 13)
  return (
    <svg width="43" height="43" viewBox="0 0 24 24" aria-hidden>
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="5"
        fill={'hsl(' + Math.abs(seed % 360) + ' 56% 38%)'}
      />
      {Array.from({ length: 25 }, (_, j) =>
        (seed >> (Math.floor(j / 5) * 3 + Math.abs((j % 5) - 2))) & 1 ? (
          <rect
            key={j}
            width="3"
            height="3"
            fill="#fff4ce"
            x={4.5 + (j % 5) * 3}
            y={4.5 + Math.floor(j / 5) * 3}
          />
        ) : null,
      )}
    </svg>
  )
}
export const eventLabel = (v: View, id: string) => v.events.find((e) => e.id === id)?.banner || ''
export const nameOf = (v: View, id: string) => v.clubs.find((c) => c.id === id)?.name || ''
export function Drone({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button
      className={'drone ' + (!text ? 'parked' : '')}
      onClick={onClick}
      aria-label={text || 'Parked drone · Notices'}
    >
      <svg viewBox="0 0 130 48" width="260" height="96" shapeRendering="crispEdges" aria-hidden>
        <path stroke="#252039" strokeWidth="1.5" d="M59 24L10 48M71 24l49 24" />
        <path
          stroke="#232638"
          strokeWidth="4"
          fill="none"
          d="M44 8L62 17H68L86 8M35 14L57 20H73L95 14M55 20v8h-4M75 20v8h4"
        />
        {[35, 95, 44, 86].map((x, i) => (
          <g key={i} transform={'translate(' + x + ' ' + (i > 1 ? 4 : 11) + ')'}>
            <rect x="-4" y="1" width="8" height="6" fill="#202338" />
            <rect x="-3" y="2" width="6" height="2" fill={i % 2 ? '#ff5638' : '#46f8bb'} />
            <g className="rotor">
              <rect x="-13" y="-2" width="26" height="3" fill="#1d253a" />
              <rect x="-11" y="-2" width="21" height="1" fill="#9aafc0" />
            </g>
          </g>
        ))}
        <path fill="#192137" d="M51 11h28v10h-4v4H55v-4h-4z" />
        <path fill="#ffb832" d="M54 12h22v7H54z" />
        <path fill="#fff0ba" d="M56 11h18v3H56z" />
        <rect x="60" y="17" width="10" height="9" fill="#212039" />
        <rect x="62" y="18" width="6" height="5" fill="#5fc2de" />
        <rect x="63" y="18" width="2" height="2" fill="white" />
      </svg>
      {text && <span>{text}</span>}
    </button>
  )
}
