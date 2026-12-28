import { Mesh,PI,navy,white,brass,pearl } from './mesh'
import { Prop,hall,foyer,placeFor } from './map'
import {poster} from './campus3d'
import {rooms} from '../rooms'

export const indoorUnits=19
export const riser=(z:number)=>.092*Math.min(6,Math.max(0,1+Math.floor((z*indoorUnits+54)/30)))
const wood=0x702e32,frame=0xece3c6,wall=0xd7f7f3,purple=0x7648a4
export function roomMesh(name:string,list:Prop[],event:string){
 const m=new Mesh(),theatre=name===hall,lobby=name===foyer,lab=list.some(p=>p.kind==='pc'),lecture=rooms.includes(name)
 const height=theatre?6.9:4.7,library=name==='Central library',club=name==='Club square'
 const trim=theatre?0x1c1a2d:navy
 const code=name.includes('CodeOHolics')
 const label=theatre||lobby?event:name.replace('Booth · ','')
 m.tile(0,2,22,16,theatre?0x3b304f:0xb2babe,0)
 if(!theatre)for(let i=-11;i<11;i++)for(let j=-5;j<10;j++)m.tile(i+.5,j+.5,.99,.99,(i+j)%2?0xeae6dd:0xe5e3da)
 else m.tile(0,1,2.6,14,0x4c2362,.01)
 m.box(0,height/2,-5.3,22,height,.3,theatre?0x261931:wall)
 for(let s of [-1,1]){
 m.box(s*10.65,height/2,2,.3,height,15,theatre?0x694389:wall)
 m.box(s*10.48,.1,2,.1,.2,15,trim)
 for(let j=0;j<4;j++)m.group(s*10.46,0,-3.01+j*3.4,-s*PI/2,()=>{
 if(theatre){
 if(j===1){
 for(let i=0;i<8;i++){
 const a=i*PI/4
 m.pole([0,3.65,.1],[1.46*Math.sin(a),3.65+1.46*Math.cos(a),.1],.15,[0xfc8c2d,0xf45829,0x82c23a,0xb5d242][i%4],.32)
 }
 m.pole([0,3.65,.12],[0,3.65,.44],.31,brass)
 return
 }
 m.box(0,2,0,.31,4,.34,0x523469)
 m.box(0,3,.2,.51,1,.17,0xffc068)
 }else if(library){
 m.box(0,1.53,0,3,3,.45,wood)
 for(let k=0;k<5;k++){
 for(let a=0;a<17;a++)m.box(-1.3+a*.16,.27+.57*k,.24,.145,.43+.03*(a%5),.31,[0xcf5552,0x488989,0xe0a849,navy][(k+a)%4])
 m.box(0,.57*k,.28,3,.055,.39,wood)
 }
 }else windowPane(m)
 })
 if(code){
 m.box(7.33*s,2.5,-5.03,5.55,2.86,.19,0x222443)
 m.sign(s>0?'COMMUNITY':'CHALLENGE',7.33*s,2.98,-4.91,4.78,.45,0x70ffcc)
 m.sign(s>0?'CODEOHOLICS':'SHORTEST PATH',7.33*s,2.17,-4.91,4.58,.35,brass)
 m.box(7.33*s,1.14,-4.91,5.6,.11,.19,0x85fcff)
 }else if(!theatre&& !lobby) m.group(7.95*s,0,-5.11,0,()=>windowPane(m))
 }
 if(theatre){
 for(let j=0;j<6;j++){
 const start=(-54+30*j)/indoorUnits,end=j===5?9:start+30/indoorUnits,y=.092*(j+1)
 m.box(0,y/2,(start+end)/2,21,y,end-start,0x3a2c4e)
 m.tile(0,(start+end)/2,2.63,end-start,0x633584,y+.005)
 m.tile(0,start+.032,2.64,.061,0xd2a77c,y+.011)
 }
 m.box(0,.26,-4.09,20,.52,2.45,0x84504a)
 for(let j=0;j<3;j++)m.box(0,.08+j*.15,-2.32-j*.22,2.46,.16,.38,0xaf7b56)
 for(let s of [-1,1])for(let j=0;j<14;j++)m.pole([s*(5.83+j*.35),0,-4.88],[s*(5.83+j*.35),6.9,-4.88],.26,j%2?0x68368d:0x462268)
 m.box(0,6.33,-4.43,21,1.21,.83,purple)
 m.box(0,5.71,-4.42,21,.15,.93,brass)
 for(let s of [-1,1]){
 m.box(s*6.41,1.36,-3.66,.95,1.66,.68,navy)
 for(let y of [1,1.71])m.pole([s*6.41,y,-3.31],[s*6.41,y,-3.26],.32,0x131322)
 }
 }
 const boardZ=-4.91,h=theatre?3.41:2.55,w=theatre?11:8.7
 m.box(0,h,boardZ,w,theatre?4.3:2.77,.22,trim)
 m.box(0,h,boardZ+.12,w-.22,theatre?4.1:2.56,.06,lecture?0x235249:lab?0x142c49:0x283563)
 m.sign(theatre?'CMRTC   AUDITORIUM':lecture?'CMR TECHNICAL CAMPUS':lobby?'AUDITORIUM':'CMRTC',0,h+.72,-4.74,w-1,.26,brass)
 m.sign(label,0,h,-4.74,w-.9,.65,white)
 m.sign(theatre?'ON STAGE':lecture?'MEET MY BATCH':lobby?'REGISTRATION':placeFor(name)?.action||'PROJECTS',0,h-.69,-4.74,w-1,.23,pearl)
 if(lecture){
 m.box(3.67,.81,-3.47,2.64,.105,.85,wood)
 for(let i of [-1,1])m.box(3.67+i*1.19,.41,-3.47,.13,.82,.78,frame)
 m.box(3.67,.47,-3.17,2.39,.61,.075,wood)
 m.box(3.12,.904,-3.4,.51,.08,.35,0x27416a)
 m.box(3.11,.955,-3.4,.48,.033,.33,white)
 }
 if(name==='Cafeteria'){
 m.box(0,.61,-3.72,10.41,1.22,.97,0xd47b3d)
 m.box(0,1.25,-3.72,10.52,.09,1.07,pearl)
 for(let i=-4;i<5;i++){
 m.pole([i,1.33,-3.51],[i,1.5,-3.51],.19,0xe6dbba,.3)
 m.ball(i,1.5,-3.51,.26,.13,.26,i%2?0xf8b435:0x9ab642)
 }
 }
 if(!club&&!lobby&&name!=='Cafeteria'){
 m.group(-3.86,theatre?.52:0,-3.61,0,()=>{
 m.box(0,.09,0,.97,.16,.78,navy)
 m.box(0,.62,0,.88,1.1,.69,0xeeca83)
 m.box(0,1.16,0,1,.12,.83,navy)
 m.sign('CMRTC',0,.82,.36,.75,.18,navy)
 m.pole([0,1.21,0],[0,1.5,-.21],.018,navy)
 m.ball(0,1.5,-.21,.044,.044,.057,navy)
 })
 }
 for(const p of list){
 const x=p.x/indoorUnits,z=p.y/indoorUnits
 if(p.kind==='poster')poster(m,x,z,event)
 if(p.kind==='door'){
 m.box(x,1.31,-5.06,1.54,2.62,.24,wood)
 m.box(x,1.83,-4.91,1.15,.91,.08,navy)
 m.sign(lobby?'AUDITORIUM':'ROOMS',x,1.83,-4.85,1,.23)
 }
 if(p.kind==='stall'||p.kind==='desk'){
 const desk=p.kind==='desk',w=desk?6.84:3.25
 const accent=desk?brass:[0x5bd9bf,0xfe8953,0xc685ff,0xf2ce44,0xff7991,0x61b3fd][list.indexOf(p)%6]
 m.box(x,.55,z,w,1.1,.83,navy)
 m.box(x,1.09,z,w+.12,.12,.91,accent)
 m.sign(desk?'REGISTRATION':p.title||'',x,.63,z+.433,w-.23,.34)
 for(const s of [-1,1])m.box(x+s*(w/2-.08),1.46,z,.09,2.92,.09,pearl)
 for(let j=0;j<8;j++)m.box(x+w*((j+.5)/8-.5),2.87,z,w/8,.26,1.51,j%2?pearl:accent)
 m.box(x,1.37,z,.89,.51,.09,0x4c7a95)
 }
 if(p.kind==='net'){
 for(let s of [-1,1])m.box(4.7*s,1,z,.08,2,.08,navy)
 for(let i=0;i<9;i++)m.box(0,.95+i*.11,z,9.42,.027,.027,pearl)
 }
 if(p.index===undefined)continue
 if(theatre){
 m.group(0,riser(z),0,0,()=>{
 m.box(x,.27,z,.7,.48,.52,trim)
 m.box(x,.47,z,.96,.18,.68,purple)
 m.box(x,.79,z+.31,.98,.85,.17,purple)
 m.box(x,1.16,z+.32,.83,.21,.18,0x9463c5)
 m.sign(String(p.index!+1),x,.92,z+.41,.24,.12,pearl)
 for(let s of [-1,1])m.box(x+.51*s,.65,z,.1,.13,.82,trim)
 })
 }else{
 const width=lecture?3.86:3.34
 for(const s of [-1,1]){
 const a=x+s*(width/2-.087)
 for(const t of [-.71,-.13,.24])m.box(a,t<-.2?.417:.245,z+t,.075,t<-.2?.83:.49,.075,frame)
 m.box(a,.07,z-.25,.08,.08,1.13,frame)
 }
 m.box(x,.465,z,width,.065,.48,wood)
 m.box(x,.83,z-.595,width,.08,.58,wood)
 m.box(x,.435,z-.835,width,.8,.05,wood)
 m.box(x,.76,z+.23,width,.59,.067,wood)
 m.box(x,.95,z+.27,.24,.13,.017,pearl)
 m.sign(String(p.index+1),x,.95,z+.284,.2,.09,navy)
 if(!lab&&p.index%3===0){
 m.box(x+.66,.90,z-.54,.42,.059,.32,0x1d4a73)
 m.box(x+.66,.935,z-.54,.41,.025,.31,white)
 m.box(x+.69,.955,z-.54,.021,.018,.26,0x183866)
 }
 if(lab){
 m.box(x,1.12,z-.61,.065,.51,.08,navy)
 m.box(x,1.37,z-.64,1.03,.62,.095,navy)
 m.box(x,1.38,z-.58,.96,.54,.033,0x407e98)
 m.sign('CMRTC',x,1.49,z-.55,.78,.103)
 for(let i=0;i<4;i++)m.box(x-.21+i*.027,1.37-i*.06,z-.55,.34-i*.047,.025,.008,i%2?brass:0x5effdc)
 m.box(x,.89,z-.39,.66,.03,.145,navy)
 }
 }
 }
 // Bake before adding the suspended ceiling so window light reaches the desks.
 return m
}
function windowPane(m:Mesh){
 m.box(0,2.36,0,2.64,2.92,.13,navy)
 m.face([-1.23,1.01,.11],[1.23,1.01,.11],[1.23,3.71,.11],[-1.23,3.71,.11],0xf4ffff,1)
 m.face([-1.23,3.08,.13],[1.23,3.08,.13],[1.23,3.7,.13],[-1.23,3.7,.13],0xb7eeff,1)
 m.box(0,3.05,.14,2.55,.075,.07,navy)
 for(let x of [-.64,0,.64])m.box(x,2.01,.14,.064,2,.07,navy)
 m.box(0,3.43,.15,.076,.76,.07,navy)
 m.box(0,.91,.12,2.8,.06,.42,pearl)
}
export function ceiling(m:Mesh,theatre:boolean){
 const h=theatre?6.9:4.7
 m.face([-11,h,-6],[11,h,-6],[11,h,10],[-11,h,10],theatre?navy:0xd7e8ed,1)
 for(let j=-10;j<=10;j++)m.box(j,h,2,.013,.018,16,0xa0acae)
 for(let j=-5;j<=9;j++)m.box(0,h,j,22,.018,.013,0xa0acae)
 for(let x of [-8,-3,2,7])for(let z of [-3,1,5,8])m.face([x,h-.035,z],[x+1,h-.035,z],[x+1,h-.035,z+1],[x,h-.035,z+1],white,1)
 if(!theatre){
 m.box(0,4.37,-.87,.071,.68,.06,navy)
 m.box(0,4.03,-.87,.67,.26,.49,0xa9b7bd)
 }
}
export function fans(m:Mesh,t:number){
 for(const x of [-6,0,6])for(const z of [-2,3,7]){
 m.pole([x,4.7,z],[x,4.06,z],.023,pearl)
 m.ball(x,4.09,z,.174,.11,.174,0xf2dcb0)
 for(let j=0;j<3;j++)m.group(x,4.09,z,t*.004+j*2*PI/3,()=>m.box(0,0,.54,.167,.034,.96,pearl))
 }
}
// Only draw the rear wall from inside, so the entry camera can see into the room.
export function backWall(m:Mesh,theatre:boolean){
 m.group(0,0,8.77,PI,()=>{
 const h=theatre?6.9:4.7
 m.box(0,h/2,0,22,h,.22,theatre?0x694389:wall)
 for(const s of [-1,1]){
 m.box(s*.58,1.36,.16,1.14,2.72,.14,wood)
 m.box(s*.58,1.87,.24,.77,.89,.04,navy)
 m.box(s*.13,1.25,.32,.05,.48,.11,brass)
 }
 m.box(0,3.1,.18,1.37,.47,.17,0x14794e)
 m.sign('EXIT',0,3.1,.28,1,.29)
 })
}
