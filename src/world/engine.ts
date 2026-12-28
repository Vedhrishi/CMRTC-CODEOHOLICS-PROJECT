import {
  gateName,

  Prop,
  Point,
  placeFor,
  outside,
  interior,
  clear,
  distance,
  hall,
  foyer,
} from './map'
import { route } from './routes'
import {look,Look} from './avatar'
import {student} from './student'
import {campus,poster} from './campus3d'
import {roomMesh,ceiling,riser,backWall,fans,indoorUnits} from './room3d'
import {Camera,bake,gpu,software} from './render'
import {Mesh,PI,brass,sin,cos} from './mesh'
import {footprints,doors,units,obstacles} from './survey'
import {aerialCamera,landmarks} from './overview'
import {rooms} from '../rooms'
export type Person = { id: string; name: string; batch: number; company?: string; avatar: Look }
export type Peer = Point & { id: string; dir: number; wave: boolean; seat?: number }
export type Action = { type: 'overview' | 'open' | 'scene' | 'route' | 'seat' | 'info'; value: string }
export type Frame = {
  overview?:boolean
  occupied?: number[]
  clubs?: string[]
  me?: Person
  people: Person[]
  peers: Peer[]
  event: string
  seat?: number
  paused: boolean
  low: boolean
  reduced: boolean
  demo: boolean
  selected?: string
}
export const spawn = () => ({ x: 0, y: 48 })
export function newWorld(
  canvas: HTMLCanvasElement,
  emit: (a: Action) => void,
  update: (p: Peer, scene: string) => void,
) {
  let scene = gateName,
    player = spawn(),
    yaw=0,pitch=.092,facing=PI,
    props = outside,
    zoom = 1,
    trail: Point[] = [],
    target = '',
    last = 0,
    lastSend = -1000,
    dir = 2,
    wave = 0,
    follow = true,
    moving = false,
    disposed=false
  let data: Frame = {
    people: [],
    peers: [],
    event: '',
    paused: false,
    low: false,
    reduced: false,
    demo: false,
  }

 const keys=new Set<string>(),pointers=new Map<number,Point>(),peers=new Map<string,Point>()
 const gl=canvas.parentElement&&typeof WebGL2RenderingContext!=='undefined'?canvas.getContext('webgl2',{alpha:true,antialias:true}):null
 const gpuView=gl?gpu(gl):undefined
 const overlay=gpuView?document.createElement('canvas'):canvas
 if(gpuView){overlay.style.pointerEvents='none';canvas.parentElement!.appendChild(overlay)}
 const c=overlay.getContext('2d')!
 const renderable=typeof c?.canvas?.width==='number'
 let camera:Camera|undefined,base:Mesh|undefined,light:ReturnType<typeof bake>|undefined
 const live=new Mesh()
 let hits:{x:number,y:number,w:number,h:number,p:Point,do:()=>void,depth:number}[]=[]
 const ground=()=>scene===gateName
 let stick={x:0,y:0}
 function center(){
 yaw=0;pitch=ground()?.092:.164;zoom=1;follow=true
 }
  const send = (type: Action['type'], value = '') => emit({ type, value })
  function stop() {
    trail = []
    target = ''
    send('route')
  }
  function stand() {
    if (data.seat !== undefined) {
      send('seat', '')
      player.y += 13
      data = { ...data, seat: undefined }
    }
  }
  async function enter(name: string) {
    if (!ground()) stand()
    const prev = placeFor(scene)

    if (disposed) return
    stop()
    scene = name
    props = ground() ? outside : interior(scene, data.clubs)
    player = ground()
      ? prev
        ? { x: prev.x, y: prev.y + 22 }
        : spawn()
      : { x: scene === 'Club square' ? 39 : 0, y: 116 }
    dir = ground() ? 0 : 2
    base=undefined
    facing=dir*PI/2
    keys.clear()
    stick={x:0,y:0}
    lastSend=-2000
    peers.clear()
    center()
    if(ground()&&prev){yaw=doors.find(d=>d.name===prev.name)?.west?-PI/2:PI;facing=PI-yaw}
    send('scene', name)
  }
  function arrive(name: string) {
    if(ground()&&['Basketball court','Outdoor grounds'].includes(name)){
      stop()
      send('open','Sports')
      return
    }
    if (name.endsWith('exterior')) {
      stop()
      send('info', name)
      return
    }
    if (name === hall && scene === foyer) {
      stop()
      send('open', 'desk')
      return
    }
    if (name === hall && ground()) {
      void enter(foyer).then(() => {
        target = hall
        trail = route(player, { x: 0, y: 18 }, scene, props)
        send('route', hall)
      })
      return
    }
    void enter(name)
  }
  function walk(name: string) {
    stand()
    if (name === scene && !ground()) {
      center()
      return
    }
    if (!ground() && name !== gateName) {
      if ((scene === foyer && name === hall) || (placeFor(name) === placeFor(scene) && scene !== hall)) {
        void enter(name)
        return
      }
      void enter(gateName).then(() => walk(name))
      return
    }
    const p = placeFor(name)
    target = name
    trail = route(
      player,
      p ? { x: p.x, y: p.y + 18 } : ground() ? spawn() : { x: 0, y: 144 },
      scene,
      props,
    )
    follow = true
    send('route', target)
  }
  function open(p: Prop) {
    if (p.kind === 'building') {
      walk(p.title!)
    } else if (p.kind === 'stall') walk('Booth · ' + p.title)
    else if (p.kind === 'credit') send('open', 'About')
    else if (p.kind === 'poster' || p.kind === 'desk') send('open', 'desk')
    else if (p.kind === 'exit') walk(gateName)
    else if (p.index !== undefined) send('seat', String(p.index))
    else if (!ground())
      send(
        'open',
        scene === foyer
          ? 'desk'
          : scene === hall
            ? 'desk'
            : rooms.includes(scene)
              ? 'Batch'
              : scene.startsWith('Booth')
                ? 'Booth'
                : placeFor(scene)?.board || 'Places',
      )
  }

 const hit=(p:Point)=>hits.find(h=>Math.abs(p.x-h.x)<h.w&&Math.abs(p.y-h.y)<h.h)
 function tap(p:Point){
 if(data.paused||!camera)return
 const h=hit(p)
 if(h){h.do();return}
 if(data.overview)return
 const to=camera.floor(p.x,p.y)
 if(!to)return
 stand();stop()
 const u=ground()?units:indoorUnits
 trail=route(player,{x:to.x*u,y:to.y*u},scene,props)
 }
 const point=(e:PointerEvent)=>({x:e.offsetX*canvas.width/(canvas.clientWidth||canvas.width),y:e.offsetY*canvas.height/(canvas.clientHeight||canvas.height)})
  let anchor: Point | undefined,
    drag = false
  const abort = new AbortController(),
    opts = { signal: abort.signal }
  function change(n: number) {
    zoom = Math.min(1.75, Math.max(0.46, zoom * n))
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      canvas.setPointerCapture(e.pointerId)
      anchor = point(e)
      pointers.set(e.pointerId, anchor)
      drag = pointers.size > 1
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const p = point(e),
        old = pointers.get(e.pointerId)

 if(data.overview)return
 if(!old){canvas.style.cursor=hit(p)?'pointer':'grab';return}
 const other=Array.from(pointers.values()).find(a=>a!==old)
 if(other)change(distance(other,p)/Math.max(distance(other,old),1))
 else if(drag||(anchor&&distance(p,anchor)>4)){
 drag=true;follow=false
 yaw+=(old.x-p.x)*4.1/canvas.width
 pitch=Math.max(-.39,Math.min(.88,pitch+(old.y-p.y)*1.65/canvas.height))
 }
 pointers.set(e.pointerId,p)
 },opts)
 canvas.addEventListener('pointerup',e=>{
 if(!drag&&pointers.has(e.pointerId))tap(point(e))
 pointers.delete(e.pointerId)
 },opts)
 canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId),opts)
 canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      change(Math.exp(-e.deltaY * 0.001))
    },
    { ...opts, passive: false },
  )
  window.addEventListener('blur', () => keys.clear(), opts)
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()), opts)
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        data.paused ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement)?.tagName)
      )
        return
      let k = e.key.toLowerCase()
      if (k === 'e' && !e.repeat) {
        let nearest = [...hits]
          .sort((a, b) => distance(a.p, player) - distance(b.p, player))[0]
        if (nearest && distance(nearest.p, player) < (ground()?26:68)) nearest.do()
        else
          send(
            'open',
            ground()
              ? 'Places'
              : scene === hall || scene === foyer
                ? 'desk'
                : rooms.includes(scene)
                  ? 'Batch'
                  : 'Places',
          )
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        e.preventDefault()
        keys.add(k)
        if (trail.length || target) stop()
        stand()
        follow = true
      }
    },
    opts,
  )
  function step(t: number, dt: number) {
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has('arrow' + b))
    const x=down('d','right')-down('a','left')+stick.x,z=down('s','down')-down('w','up')+stick.y
    let dx=x*cos(yaw)-z*sin(yaw),dy=z*cos(yaw)+x*sin(yaw)
    const seat = props.find((p) => data.seat !== undefined && p.index === data.seat)
    if (seat) {
      player = { x: seat.x, y: seat.y - 2 }
      dir = 2;facing=PI
      trail = []
      follow = true
    }
    if (data.paused||data.overview) {
      keys.clear()
      moving = false
      if (t - lastSend > 1800) {
        lastSend = t
        update({ ...player, id: data.me?.id || '', dir, wave: false, seat: data.seat }, scene)
      }
      return
    }
    moving = false
    if (trail.length) {
      dx = trail[0].x - player.x
      dy = trail[0].y - player.y
    }
    if (dx || dy) {
      const len = Math.hypot(dx, dy),
        speed = Math.min(len / (trail.length ? 1 : 0.001), dt * (target ? .151 : ground()?.018:.074))
      const next = { x: player.x + (dx / len) * speed, y: player.y + (dy / len) * speed }
      if (trail.length || clear(next, scene, props)) {
        player = next
        moving = true
        facing=Math.atan2(dx,dy)
        if(target&&follow){
         const ahead=trail[Math.min(6,trail.length-1)]
         const angle=Math.atan2(ahead.x-player.x,player.y-ahead.y)-yaw
         if(distance(ahead,player)>1)yaw+=Math.atan2(sin(angle),cos(angle))*(data.reduced?1:Math.min(1,dt*.008))
        }
        dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2
      }
      if (trail.length && len <= speed + 0.001) trail.shift()

 if(!target&&ground()){
 const door=doors.find(d=>!d.name.endsWith('exterior')&&
 (d.west?dx>0&&Math.abs(player.y-d.z*units)<7&&Math.abs(player.x-d.x*units)<9:
 dy<0&&Math.abs(player.x-d.x*units)<7&&Math.abs(player.y-d.z*units)<9))
 if(door){keys.clear();arrive(door.name)}
 }else if(!ground()&&dy>0&&player.y>142&&Math.abs(player.x)<32){
 keys.clear();void enter(gateName)
 }
 }else if(trail.length)trail.shift()
 if(!trail.length&&target){
 const n=target;target=''
 if(n===gateName&&ground()){stop();center()}
 else arrive(n)
 }
    if (t - lastSend > (moving || wave > t ? 200 : 1600)) {
      lastSend = t
      update({ ...player, id: data.me?.id || '', dir, wave: wave > t, seat: data.seat }, scene)
    }
  }
  function frame(t: number) {
    if (t - last < (data.low ? 40 : 15)) return
    let dt = Math.min(45, t - last)
    last = t
    step(t,dt)
 if(!renderable||disposed||!canvas.width||!canvas.height)return
 const w=canvas.width,h=canvas.height,phone=w/h<.83
 const outdoors=ground(),u=outdoors?units:indoorUnits
 if(!base){
 base=outdoors?campus(data.low):roomMesh(scene,props,data.event)
 if(outdoors)for(const p of props){
 if(p.kind==='poster')poster(base,p.x/u,p.y/u,data.event)
 if(p.kind==='credit')poster(base,p.x/u,p.y/u,'CodeOHolics')
 }
 light=bake(base,outdoors?552:34,outdoors?(data.low?1024:2048):768)
 if(!outdoors)ceiling(base,scene===hall)
 }
 const px=player.x/u,pz=player.y/u
 let radius=(phone?5.45:4.72)/zoom
 const a=-sin(yaw),b=cos(yaw)
 // Shorten the camera arm at walls, tree trunks and the gatehouse.
 for(let d=.3;d<radius;d+=.17){
 const x=px+a*d,z=pz+b*d
 if(outdoors?obstacles.some(([ox,oz,wx,wz])=>Math.abs(ox-x)<wx/2+.16&&Math.abs(oz-z)<wz/2+.16):Math.abs(x)>10.25||z< -4.7){radius=d;break}
 }
 const floor=(z:number)=>scene===hall?riser(z):0
 const elev=floor(pz)+(outdoors?2.03:2.49)-(data.seat===undefined?0:.47)
 const y=Math.min(outdoors?12:4.29,1.51+(elev-1.51)*Math.min(1,radius/3.4)+Math.max(0,sin(pitch)-.19)*radius+Math.max(0,radius-5.5)*.33)
 const aerial=outdoors&&data.overview
 const cam=camera=aerial?aerialCamera(w,h):new Camera([px+a*radius,y,pz+b*radius],yaw,pitch+Math.max(0,radius-5.5)*.021,w,h,phone?1.26:1.02)
 live.count=0;hits=[]
 const clock=data.reduced?0:t
 if(outdoors&&!data.low&&!data.reduced){
 for(let j=0;j<42;j++){
 const z=9-((j*17.82+clock*.0008)%143),x=(j%2?-1:1)*(5.4+2.8*sin(j+clock*.001))
 const y=4.61-(clock*.00068+j*1.1)%4.55
 live.face([x,y,z],[x+.12,y+.05,z],[x+.06,y-.03,z+.07],null,j%3?0x76963d:0xee9c2c)
 }
 }
 if(!outdoors&&scene!==hall)fans(live,clock)
 if(!outdoors&&cam.eye[2]<8.4)backWall(live,scene===hall)
 const tags:{person:Person,p:Point,head:ReturnType<Camera['project']>}[]=[]
 const visible=(x:number,z:number)=>{
 if(!outdoors)return true
 for(const f of footprints){
 const l=f.x-f.w/2,r=f.x+f.w/2,n=f.z-f.depth/2,s=f.z+f.depth/2
 const dx=x-cam.eye[0]||.00001,dz=z-cam.eye[2]||.00001
 const t1=(l-cam.eye[0])/dx,t2=(r-cam.eye[0])/dx,t3=(n-cam.eye[2])/dz,t4=(s-cam.eye[2])/dz
 if(Math.max(0,Math.min(t1,t2),Math.min(t3,t4))<Math.min(.997,Math.max(t1,t2),Math.max(t3,t4)))return false
 }
 return true
 }
 for(const p of props){
 const d=p.kind==='building'?doors.find(o=>o.name===p.title):undefined
 const x=d?d.x-(d.west?1.5:0):p.x/u,z=d?d.z+(d.west?0:1.5):p.y/u
 if(p.kind==='exit'&&cam.eye[2]>=8.4)continue
 const height=d?2:p.kind==='board'?2.4:p.index===undefined?1.2:.78
 const q=cam.project([x,height+floor(z),z])
 if(q.depth<.1||q.depth>75||!visible(x,z))continue
 if(p.index!==undefined&&data.occupied?.includes(p.index))live.box(x,1.18+floor(z),z+.37,.21,.053,.05,brass)
 hits.push({p,...q,w:Math.max(14,q.s*(d?2.8:p.kind==='board'||p.kind==='desk'?3.7:p.kind==='chair'?.55:1.44)),h:Math.max(13,height*q.s),do:()=>open(p)})
 }
 for(let j=0;j<trail.length;j+=outdoors?1:3)live.tile(trail[j].x/u,trail[j].y/u,.18,.23,brass,.078+floor(trail[j].y/u))
 function actor(p:Point,n:Person,d:number,walk=false,sit=false,wave=false){
 const x=p.x/u,z=p.y/u,head=cam.project([x,(sit?1.58:1.97)+floor(z),z])
 if(head.depth<.1||head.depth>62||head.x< -80||head.x>w+80||!visible(x,z))return
 live.group(0,floor(z),0,0,()=>student(live,x,z,d,n.avatar,clock+n.batch*26,walk&&!data.reduced,wave,sit,head.depth>16))
 const q=cam.project([x,(sit?.94:1)+floor(z),z])
 hits.push({p,...q,w:Math.max(16,q.s*.39),h:Math.max(16,q.s),do:()=>send('open','People/'+n.id)})
 if(n.id===data.selected)live.ring(x,.071+floor(z),z,.63,.058,brass)
 if(head.depth<24)tags.push({person:n,p,head})
 }
 const npcs=data.people.filter(n=>n.id!==data.me?.id&&!data.peers.some(a=>a.id===n.id))
 if(data.demo){
 const coords=[[-2.03,8.84,.64],[2.19,7.93,-.52],[-3.3,2.6,PI],[4,1,-1.28],[1.95,-5,0],[-2,-16,PI],[-.3,-9,1],[1.4,-34,0],[-3,-64,0],[4,-84,0],[7,-110,0],[-37,-146,1],[-46,-147,0]]
 npcs.slice(0,outdoors?coords.length:4).forEach((n,j)=>{
 if(outdoors){
 const [x,z,d]=coords[j],moving=j===4||j===2
 actor({x:x*u,y:(z+(moving?2.25*sin(clock/1700+j):0))*u},n,moving?(cos(clock/1700+j)<0?PI:0):d,moving)
 }else{
 const seat=props.find(p=>p.index===[1,4,7,10][j])
 if(seat&&seat.index!==data.seat&&!data.occupied?.includes(seat.index!)&&!data.peers.some(q=>q.seat===seat.index))actor(seat,n,PI,false,true)
 else if(scene===foyer&&!j)actor({x:-36,y:-18},n,0)
 }
 })
 }
 for(const peer of data.peers){
 const person=data.people.find(n=>n.id===peer.id)
 if(!person)continue
 const p=peers.get(peer.id)||{x:peer.x,y:peer.y}
 p.x+=(peer.x-p.x)*.2;p.y+=(peer.y-p.y)*.2;peers.set(peer.id,p)
 actor(p,person,peer.dir*PI/2,distance(p,peer)>1,peer.seat!==undefined,peer.wave)
 }
 if(!aerial&&radius>.8){
 live.group(0,floor(pz),0,0,()=>student(live,px,pz,facing,data.me?.avatar||look(),clock,moving&&!data.reduced,wave>t,data.seat!==undefined))
 live.ring(px,.072+floor(pz),pz,.56,.035,brass)
 }
 if(gpuView){
 if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
 gpuView.draw(cam,base,live,light!)
 c.clearRect(0,0,w,h)
 }else software(c,cam,base,live,light!)
 if(aerial){
 hits=landmarks(c,cam,px,pz).map(o=>({...o,p:player,depth:0,do:()=>{send('overview');walk(o.name)}}))
 return
 }
 c.textAlign='center';c.lineJoin='round'
 const used:Point[]=[]
 const size=Math.max(11,Math.min(phone?14:19,h*.021))
 tags.sort((a,b)=>a.head.depth-b.head.depth).forEach(({person,p,head})=>{
 const {y}=head
 const width=Math.min(188,person.name.length*size*.65)
 if(head.x<0||head.x>w)return
 const x=Math.max(width/2+7,Math.min(w-width/2-7,head.x))
 if(Math.abs(x-w/2)<w*.055+width*.4&&y>h*.35||used.some(q=>Math.abs(x-q.x)<width+12&&Math.abs(y-q.y)<55))return
 used.push(head)
 const lines=head.depth<11&&!phone
 function label(text:string,v:number,font:string){
 c.font=font;c.lineWidth=4;c.strokeStyle='#151b2e';c.strokeText(text,x,v,188)
 c.fillStyle='#fff8e6';c.fillText(text,x,v,188)
 }
 label(person.name.toUpperCase(),y-(lines?34:16),'italic 900 '+size+'px Arial, sans-serif')
 if(lines)label([person.company,'Batch '+person.batch].filter(Boolean).join(' · '),y-16,'bold '+Math.round(size*.71)+'px Arial, sans-serif')
 c.fillStyle='#ffbd29';c.beginPath();c.moveTo(head.x-7,y-9);c.lineTo(head.x+7,y-9);c.lineTo(head.x,y-1);c.fill()
 hits.push({p,x,y:y-22,w:width/2,h:26,depth:0,do:()=>send('open','People/'+person.id)})
 })
 hits.sort((a,b)=>a.depth-b.depth)
 }
 return {
 frame,
 set(next:Frame){
 if(next.seat!==data.seat)lastSend=-2000
 if(data.seat!==undefined&&next.seat===undefined&&!ground())player.y+=14
 if(next.low!==data.low||next.event!==data.event||scene==='Club square'&&String(next.clubs)!==String(data.clubs)){
 base=undefined
 if(!ground())props=interior(scene,next.clubs)
 }
 data=next
 if(next.paused||next.overview){keys.clear();stick={x:0,y:0}}
 },
 steer(x:number,y:number){
 stick={x,y}
 if(x||y){stand();if(target||trail.length)stop()}
 },
 walk,enter,center,change,
    wave: () => {
      wave = performance.now() + 1300
    },
    skip: () => {
      if (target) {
        const n = target
        target = ''
        if (n.endsWith('exterior')||['Basketball court','Outdoor grounds'].includes(n)) {
          const p = placeFor(n)!
          player = { x: p.x, y: p.y + 18 }
          center()
          arrive(n)
          return
        }
        void enter(n === hall ? foyer : n).then(() => {
          if (n === hall) {
            player = { x: 0, y: 18 }
            center()
            send('open', 'desk')
          }
        })
      }
    },
    dispose: () => {
      disposed = true
      abort.abort()
      gpuView?.dispose();base=undefined;light=undefined
    },
  }
}
export type World = ReturnType<typeof newWorld>
