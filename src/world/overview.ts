import {Camera} from './render'
import {footprints,field,court,back,rotation} from './survey'
import {sin,cos} from './mesh'

export function aerialCamera(w:number,h:number){
 const yaw=-rotation,pitch=1.34,d=Math.max(326,365*h/w)
 return new Camera([-88-sin(yaw)*cos(pitch)*d,sin(pitch)*d,-113+cos(yaw)*cos(pitch)*d],yaw,pitch,w,h,1.05)
}
export function landmarks(c:CanvasRenderingContext2D,cam:Camera,x:number,z:number){
 const pins=[...footprints.filter(f=>!f.name.startsWith('CMR ')),{name:'Outdoor grounds',...field},{name:'Basketball court',...court},{name:'Main gate',x:0,z:0},{name:'Back gate exterior',...back}]
 const small=cam.width<680
 const font=small?11:15
 c.font='bold '+font+'px Arial, sans-serif'
 c.textAlign='center'
 const buttons=pins.map(f=>{
 const p=cam.project([f.x,'floors' in f?f.floors*3.75:0,f.z])
 const name=f.name.replace(' exterior','').replace('Cafeteria','Canteen').replace('Outdoor grounds','Ground').replace('Basketball court','Court').replace('Indoor sports','Sports')
 const title=small?name.replace('Block ','').replace(' hostel',' H.'):name
 const w=c.measureText(title).width/2+8,h=font*.92
 const left=Math.min(cam.width-w-4,Math.max(w+4,p.x))
 c.beginPath();c.roundRect(left-w,p.y-h,2*w,2*h,5)
 c.fillStyle='#1b2135eb';c.fill()
 c.fillStyle='#fff5db'
 c.fillText(title,left,p.y+font*.35)
 return {name:f.name,x:left,y:p.y,w:w+4,h:h+6}
 })
 const here=cam.project([x,2,z])
 c.fillStyle='#ffc037';c.strokeStyle='#171928';c.lineWidth=2;c.beginPath()
 c.arc(here.x,here.y,small?6:9,0,2*Math.PI);c.fill();c.stroke()
 return buttons
}
