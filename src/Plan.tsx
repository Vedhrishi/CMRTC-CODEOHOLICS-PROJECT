import type { Ref } from 'react'
import { footprints, field, back, court, lanes, trees, palms, rotation } from './world/survey'

export default function Plan({dot,travel}:{dot?:Ref<SVGCircleElement>,travel?:(name:string)=>void}){
 const point=(x:number,z:number,w:number,d:number)=>({x:x-w/2,y:z-d/2,width:w,height:d})
 const label=(x:number,z:number,title:string,size=10)=><text x={x} y={z+size*.36} fill="#fff7e8" fontSize={size} fontWeight="900" textAnchor="middle">{title}</text>
 const action=(name:string)=>travel?{onClick:()=>travel(name),style:{cursor:'pointer'}}:{}
 return <svg aria-label="CMRTC site map" viewBox="-268 -313 364 360" width={travel?'100%':152}>
 <rect x="-270" y="-315" width="370" height="366" fill="#223242"/>
 <g transform={'rotate('+rotation*180/Math.PI+' -80 -119)'}>
 {lanes.map(([x,z,w,d],i)=><rect key={i} {...point(x,z,w,d)} fill="#e3d9bf" />)}
 <g {...action('Outdoor grounds')}>
 <rect {...point(field.x,field.z,field.w,field.depth)} fill="#8f8259"/>
 <circle cx={field.x} cy={field.z} r="44" fill="none" stroke="#d0c692"/>
 {label(field.x,field.z,'GROUND',14)}
 </g>
 <rect {...point(court.x,court.z,court.w,court.depth)} fill="#e47858" {...action('Basketball court')} />
 {trees.concat(palms.map(p=>[p.x,p.z])).map(([x,z],i)=><circle key={i} cx={x} cy={z} r={3.6} fill="#589457"/>)}
 {footprints.map(({name,x,z,w,depth})=>{
 const external=name.startsWith('CMR ')
 const title=name.startsWith('Block ')?name.slice(-1):name.replace(' exterior','').replace('Cafeteria','Canteen').replace('Indoor sports','Gym')
 return <g key={name} {...(!external?action(name):{})}>
 <rect {...point(x,z,w,depth)} fill={external?'#38485a':'#42658f'} stroke="#111f34" strokeWidth={1.8}/>
 {label(x,z,title,title.length===1?21:Math.min(10,w*1.54/title.length))}
 </g>
 })}
 {label(back.x+14,back.z-9,'Back gate',12)}
 {label(-56,14,'Main gate',13)}
 <circle ref={dot} cx={0} cy={12} r="10" fill="#ffc035" stroke="#182340" strokeWidth="3" />
 </g></svg>
}
