import {Mesh,PI,tau,cos,sin,random,navy,pearl,white,brass,shade,V} from './mesh'
import {Footprint,footprints,doors,field,court,back,lanes,trees,palms,coaches} from './survey'
const blue=0x235aa0, sky=0x5b9edd, cream=0xffe5b4, glass=0x285172,iron=0x233347
function academic(m:Mesh,f:Footprint){
 const {floors,name}=f,w=f.west?f.depth:f.w,d=f.west?f.w:f.depth,top=floors*3.75+.45,front=d/2
 const main=name==='Block A',hall=name==='Block D',sport=name==='Indoor sports',cafe=name==='Cafeteria',club=name==='Club square'
 const accent=club?0x853f94:cafe?0xb65736:blue
 m.group(f.x,0,f.z,f.west?-PI/2:0,()=>{
 m.box(0,top/2,-.6,w,top,d-1.2,cafe?0xf6b577:cream)
 m.box(0,top+.2,0,w+.8,.5,d+.8,pearl)
 m.box(0,top+.64,0,w,.45,d,accent)
 m.box(0,.28,0,w+.3,.56,d+.3,0x736c63)
 // Roof pattern from the satellite view, including the three inset courts.
 const roof=top+.88
 m.tile(0,0,w-.6,d-.6,cafe||sport?0xc8785d:0xdacdb8,roof)
 for(let s of [-1,1]){
 m.box(0,roof+.21,s*(d/2-.24),w,.49,.34,pearl)
 m.box(s*(w/2-.21),roof+.21,0,.35,.49,d,pearl)
 }
 if(f.west&&!sport){
 const span=main?10:13
 m.box(0,roof+.46,0,w-1,.92,22,0xc4b69b)
 m.tile(0,0,w-1,21.4,pearl,roof+.95)
 m.box(0,roof+1.06,0,span+1,.21,18,0x817e7b)
 m.tile(0,0,span,17,0x292e3c,roof+1.18)
 for(let i=-7;i<8;i+=2.4)m.box(0,roof+1.36,i,span,.18,.17,0x64616a)
 for(let s of [-1,1])m.box(s*(w/2-1),roof+.78,0,1,1.59,d-2,0xded1b5)
 }else if(name.includes('hostel')||name.includes('Medical')){
 for(let i=-3;i<=3;i++)for(let j=0;j<4;j++)m.box(i*5,roof+.38,-d/2+3+j*1.65,4.91,.3,1.57,glass)
 m.box(-7,roof+.93,5,8,1.9,7,cream)
 }else if(!cafe&&!sport){
 for(let j=0;j<5;j++)m.box(-w/2+1.4+j*1.3,roof+.12,0,.16,.22,d-.6,0xb7b5ae)
 }

 for(let j=0;j<floors;j++){
 const y=j*3.75
 for(const s of [-1,1]){
 m.box(s*(w/2-.5),y+1.92,front,1.05,3.8,.5,accent)
 for(let k=-d/2+2;k<d/2-2;k+=4){
 m.box(s*w/2,y+2,k,.15,1.87,2.65,glass)
 m.box(s*(w/2+.14),y+3.02,k,.62,.14,3,pearl)
 m.box(s*(w/2+.12),y+2,k,.11,1.84,.12,white)
 }
 m.box(s*w/2,y+3.67,0,.6,.24,d,white)
 }
 for(let q=-w/2+2;q<w/2-1;q+=4){
 m.box(q,y+1.9,-front,2.51,1.71,.16,glass)
 m.box(q,y+2.83,-front,.2,.15,.24,white)
 m.box(q,y+1.9,-front-.09,.11,1.71,.04,pearl)
 }
 m.box(0,y+3.73,front-.65,w,.29,2.55,white)
 m.box(0,y+3.47,front+.22,w,.22,.32,accent)
 const count=Math.round(w/4.1)
 for(let k=0;k<count;k++){
 const x=(k+.5)*w/count-w/2
 if(sport||hall&&Math.abs(x)<12)continue
 m.box(x,y+1.97,front-1.15,2.83,1.94,.09,0x193753)
 m.box(x,y+2.12,front-1.09,2.65,1.38,.06,glass)
 m.box(x,y+2.58,front-1.04,2.63,.46,.08,0x5792ab)
 for(let q of [-.89,0,.89])m.box(x+q,y+1.98,front-1,.085,1.95,.1,pearl)
 m.box(x-w/count/2,y+1.9,front+.12,.44,3.78,.61,accent)
 if(j){
 m.box(x,y+.51,front+.07,w/count,.92,.16,white)
 m.box(x,y+1,front+.07,w/count,.11,.22,sky)
 }
 }
 if(sport||hall){
 const width=sport?w-2:23
 m.box(0,y+1.88,front-.45,width,3.72,1.6,glass)
 for(let x=-width/2;x<width/2;x+=1.9)m.box(x,y+1.88,front+.43,.16,3.8,.3,white)
 m.box(0,y+3.73,front+.45,width,.24,.31,sky)
 }
 }
 if(!main&&!hall){
 m.box(0,top+.77,front,13,1.7,.68,blue)
 m.sign(cafe?'CANTEEN':name.replace(' exterior',''),0,top+.77,front+.36,12,1.14)
 }
 if(main||hall){
 const span=main?13:18
 for(const s of [-1,1]){
 m.box(s*(span/2+.5),top/2+.65,front,1.65,top+1.3,3.6,blue)
 m.box(s*(span/2+.5),top/2,front+1.86,.47,top,.16,sky)
 }
 m.box(0,top/2+.4,front+.14,span,top,1.64,0x214765)
 for(let j=1;j<floors;j++){
 for(let u=-5;u<6;u++)m.box(u*span/11,1.8+j*3.75,front+1.01,span/11-.07,3.59,.2,j%2?0x4485a5:0x39688b)
 m.box(0,j*3.75,front+1.13,span,.18,.28,white)
 }
 m.box(0,top+.98,front+.86,span+4,2.01,2.6,blue)
 m.box(0,top+2.12,front+.86,span+4.4,.24,3,pearl)
 m.sign(main?'CMR TECHNICAL CAMPUS':'AUDITORIUM',0,top+1,front+2.21,span+3,1.36)
 m.box(0,4.6,front+1.1,span+2,.5,5.6,pearl)
 m.box(0,4.3,front+3.8,span+2,.49,.23,blue)
 for(const x of [-span/2,span/2])m.pole([x,0,front+3.3],[x,4.5,front+3.3],.39,cream)
 }
 if(cafe||club){
 for(let j=-w/2;j<w/2;j+=1)m.box(j+.5,3,front+.7,1,.28,2,j%2?accent:pearl)
 }
 for(const door of doors.filter(a=>a.building===name)){
 const x=f.west?door.z-f.z:door.x-f.x
 for(let i=0;i<3;i++)m.box(x,.07+i*.14,front+1.55-i*.38,5.3,.14,1.32,0xcfc2a5)
 m.box(x,1.7,front+.94,4,3.08,.42,navy)
 for(let s of [-1,1]){
 m.box(x+s*.88,1.66,front+1.18,1.58,2.64,.12,0x386481)
 m.box(x+s*.21,1.45,front+1.29,.065,.71,.13,brass)
 }
 m.box(x,3.55,front+1.06,6.4,.91,.5,navy)
 m.sign(door.name==='Cafeteria'?'CANTEEN':door.name,x,3.55,front+1.34,6,.55)
 }
 })
}
function gateway(m:Mesh){
 for(const s of [-1,1]){
 const x=6*s
 m.box(x,3.15,0,1.46,6.3,1.48,cream)
 m.box(x,3.4,.78,.9,6.6,.26,blue)
 m.box(x,3.5,.92,.17,6.27,.08,sky)
 m.box(x,.54,0,1.79,1.08,1.9,0x414856)
 for(let y of [1.16,4.45,6.64]){
 m.box(x,y,0,1.86,.18,1.98,pearl)
 m.box(x,y+.14,0,1.69,.13,1.82,brass)
 }
 m.box(x,6.92,0,1.52,.48,1.51,accentBlue)
 m.ball(x,7.42,0,.28,.29,.28,pearl)
 m.box(x,2.85,1,.5,.87,.22,navy)
 m.box(x,2.84,1.14,.29,.65,.13,0xffde84)
 // Folded steel gates, wickets and gatehouse
 for(let j=0;j<20;j++){
 const z=-j*.21+.02
 m.box(s*5.07,1.4,z,.08,2.7,.085,iron)
 m.pole([s*5.07,2.74,z],[s*5.07,2.92,z],.068,brass,.005,5)
 }
 for(let y of [.28,1.8,2.55])m.box(s*5.07,y,-1.96,.11,.12,4.13,iron)
 const k=10.4*s
 m.box(k,1.73,0,4,3.46,3.9,cream)
 m.box(k,1.93,0,4.04,1.55,4.01,glass)
 for(let j=-2;j<=2;j++)m.box(k+j*.93,1.94,2,.1,1.57,.12,white)
 m.box(k,3.37,0,4.64,.24,4.57,blue)
 m.box(k,3.6,0,4.85,.23,4.92,white)
 m.box(k,1.14,0,4.16,.21,4.16,blue)
 m.box(k,.28,0,4.11,.52,4.02,0x776757)
 for(let j=0;j<(s===1?10:28);j++){
 const u=s*(14.5+j*4.9)
 m.box(u,.73,0,5,1.46,.41,cream)
 m.box(u,1.5,0,5,.14,.46,blue)
 m.box(u+2.3*s,1.22,0,.44,2.44,.56,white)
 for(let l=-2;l<=2;l+=.36)m.box(u+l,1.93,0,.052,.92,.06,iron)
 m.box(u,2.21,0,4.7,.063,.07,iron)
 }
 }
 m.box(0,5.62,0,11.12,1.95,1.16,blue)
 m.box(0,6.64,0,11.47,.2,1.49,white)
 m.box(0,4.57,0,11.47,.17,1.39,pearl)
 for(let s of [-1,1])m.group(0,0,0,s===1?0:PI,()=>{
 m.box(0,5.61,.61,10.64,1.65,.12,0x12356a)
 for(let y of [4.86,6.35])m.box(0,y,.71,10.48,.046,.054,brass)
 m.sign('CMR TECHNICAL CAMPUS',0,5.76,.7,9.97,.77)
 m.sign('KANDLAKOYA   HYDERABAD',0,5.18,.7,6.1,.24,0xffdc8b)
 })
}
const accentBlue=0x27599f
function tree(m:Mesh,x:number,z:number,r:()=>number,fruit:boolean,scale=1){
 const h=(4.7+r()*1.4)*scale
 m.pole([x,0,z],[x,h,z],.38*scale,0x65412f,.15,7)
 for(let j=0;j<5;j++){
 const a=j*2.4,R=j?2.05*scale:0
 const u=x+cos(a)*R,v=z+sin(a)*R,y=h+(j?r()*.9:2)*scale
 m.pole([x,h*.49,z],[u,y,v],.22*scale,0x674637,.09,6)
 m.ball(u,y,v,2.39*scale,2.16*scale,2.27*scale,[0x639e34,0x41853a,0x317342,0x579637,0x76af39][j],8,5)
 if(fruit)for(let l=0;l<8;l++){
 const b=r()*tau
 m.ball(u+cos(b)*2.16*scale,y+r()*1.25*scale,v+sin(b)*2.1*scale,.32,.22,.32,l%2?0xf87431:0xd63b22,5,3)
 }
 }
}
function palm(m:Mesh,x:number,z:number,r:()=>number){
 const y=6+r()*2
 m.pole([x,0,z],[x,y,z],.23,0x966f48,.13)
 for(let a=0;a<14;a++){
 const b=a*2.4,dx=cos(b),dz=sin(b),h=a%3
 for(let j=0;j<5;j++){
 const p=(i:number,s:number):V=>{const w=(.12+.26*sin(i*PI/5))*s
 return [x+dx*i*.55+dz*w,y+i*(.71+h*.18)-i*i*.19-Math.abs(w)*.58,z+dz*i*.55-dx*w]}
 for(let s of [-1,1])m.face(p(j,0),p(j,s),p(j+1,s),p(j+1,0),s===1?0x588632:0x80aa39)
 }
 }
}
function bus(m:Mesh,x:number,z:number){
 m.group(x,0,z,x>0?PI:0,()=>{
 const yellow=0xffb318
 m.box(0,1.96,0,11,2.54,2.78,yellow);m.box(0,3.27,0,10.89,.16,2.7,0xffda68)
 m.box(0,2.27,0,11.05,1.38,2.84,iron)
 for(let s of [-1,1]){
 for(let j=0;j<9;j++){
 const u=-4.78+j*1.15
 m.box(u,2.34,s*1.432,1.04,1.04,.04,0x345575)
 m.box(u,2.57,s*1.46,1.02,.4,.03,0x527896)
 }
 m.box(0,.91,s*1.4,10.92,.14,.07,iron)
 for(let u of [-3.68,3.52]){
 m.pole([u,.63,s*1.17],[u,.63,s*1.5],.64,0x19202b,.64,14)
 m.pole([u,.63,s*1.5],[u,.63,s*1.52],.32,0xc1bfc1,.32,12)
 }
 m.box(5.55,1.03,s*.93,.08,.32,.47,white)
 }
 m.sign('CMR TECHNICAL CAMPUS',0,1.34,1.45,5.8,.37,navy)
 m.box(5.53,.6,0,.22,.32,2.95,iron)
 })
}
export function poster(m:Mesh,x:number,z:number,label:string){
 m.box(x,1.28,z,1.83,2.53,.16,navy)
 m.box(x,1.43,z+.09,1.62,2.01,.03,0x413882)
 m.box(x,2.18,z+.12,1.61,.39,.04,brass)
 m.sign('CMRTC',x,2.16,z+.15,1.29,.17,navy)
 m.sign(label,x,1.06,z+.15,1.49,.22)
 for(let j=0;j<5;j++)m.pole([x-.5+j*.2,1.31,z+.13],[x-.23+j*.2,1.84,z+.13],.057,j%2?brass:0xfe683a)
 m.sign('VIEW',x,.62,z+.15,.76,.15,brass)
}
export function campus(low=false){
 const m=new Mesh(),r=random(883)
 m.tile(0,0,1800,1800,0x82ae51,0)
 for(const [x,z,w,d] of lanes){
 m.tile(x,z,w+3.9,d+3.9,0xcabd9f,.013)
 m.tile(x,z,w,d,0x555d69,.032)
 }
 for(let s of [-1,1]){
 for(let j=-132;j<30;j++){if(s<0&&Math.abs(j+10)<5)continue
 m.box(s*5.05,.102,j+.5,.32,.16,1,j%2?0xe9b432:0x303541)
 if(!low) m.tile(s*6.05,j,1.65,.025,0xb3a286,.026)
 }
 m.tile(4.6*s,-51,.088,160,0xf3e7ce,.041)
 for(let j=-128;j<15;j+=17){
 const a=6.92*s
 m.pole([a,0,j],[a,5.17,j],.106,iron,.06)
 m.pole([a,5.14,j],[a-1.35*s,5.59,j],.054,iron)
 m.box(a-1.41*s,5.56,j,.87,.13,.33,iron)
 m.box(a-1.43*s,5.49,j,.74,.04,.24,pearl)
 }
 for(let j=-123;j<-14;j+=12){
 m.box(7.74*s,.26,j,.76,.54,7.5,0x416f35)
 for(let u=0;u<11;u++)m.ball(7.72*s,.73,j-3.3+u*.66,.61,.45,.56,u%2?0x589537:0x65a735,6,3)
 }
 for(let j=0;j<18;j++){
 const x=s*(7.6+j*.61)
 m.ball(x,.54,3.13,.66,.61,.72,0x407d3b,6,4)
 if(!low)for(let a=0;a<4;a++)m.ball(x+r()*.39,1+r()*.27,3+r()*.51,.14,.13,.14,a%2?0xf85836:0xffbd21,5,3)
 }
 for(let j=0;j<5;j++)m.tile(s*(.54+j*.96),6.3,.52,2.2,0xf2ecde,.045)
 }
 for(let z=-130;z<32;z+=5)if(z<4||z>9)m.tile(0,z,.14,2.4,white,.04)
 m.tile(0,8.23,9.72,.19,white,.04)
 m.tile(field.x,field.z,field.w,field.depth,0xc6a16c,.016)
 m.ring(field.x,.032,field.z,46,.2,white)
 m.tile(field.x,field.z,3,20,0xdec391,.035)
 for(let s of [-1,1])for(let j=-1;j<=1;j++)m.pole([field.x+j*.14,0,field.z+s*9],[field.x+j*.14,.82,field.z+s*9],.035,cream)
 m.group(court.x,0,court.z,0,()=>{
 m.tile(0,0,16,28,0x416d84,.05)
 m.tile(0,0,15,.12,white,.06)
 m.ring(0,.066,0,2,.09,white)
 for(const s of [-1,1]){
 m.tile(s*7.48,0,.12,27,white,.06)
 m.tile(0,s*13.47,15,.12,white,.06)
 m.tile(0,s*10.5,5,5.86,0xc96548,.065)
 m.ring(0,.07,s*7.6,1.8,.1,white)
 m.pole([0,0,s*14],[0,3.6,s*14],.1,iron)
 m.box(0,3.6,s*13.25,.11,.14,1.6,iron)
 m.box(0,3.51,s*12.48,1.87,1.16,.13,white)
 m.ring(0,3.05,s*12.14,.29,.05,0xec5819)
 }
 })
 m.group(back.x,0,back.z,0,()=>{
 for(const s of [-1,1])m.box(s*4,2.4,0,.91,4.8,1.1,cream)
 m.box(0,4.7,0,9,1.3,.82,blue)
 m.sign('CMRTC  BACK GATE',0,4.68,.43,8,.8)
 })
 for(const [x,z,title] of [[-25,-42,'GROUND'],[-63,-147,'CLUB SQUARE']] as const){
 m.box(x,1.51,z,4,1,.14,navy)
 m.sign(title,x,1.51,z+.08,3.8,.47)
 for(const s of [-1,1])m.box(x+s*1.82,.59,z,.14,1.2,.14,iron)
 }
 for(let f of footprints)academic(m,f)
 for(let [x,z] of coaches)bus(m,x,z)
 gateway(m)
 for(let [x,z] of trees)tree(m,x,z,r,!low&&r()>.52)
 for(let {x,z} of palms)palm(m,x,z,r)
 for(let j=0;j<58;j++){
 const x=-270+r()*110,z=-278+r()*278
 if(j%2)tree(m,x,z,r,false,1.58)
 else tree(m,71+r()*17,-j*4.5,r,false,1.48)
 }
 for(let j=0;j<20;j++){
 const x=11+j%5*17,z=-175-Math.floor(j/5)*22
 const h=3.2+(j%3)*2.93
 m.box(x,h/2,z,14,h,16,[0xf3d1b4,0xe9dfa5,0xc6cbdc,0xb7d1ca][j%4])
 m.box(x,h,z,14.6,.43,16.5,pearl)
 for(let y=1.8;y<h;y+=3)for(let k of [-4.6,0,4.6]){
 m.box(x+k,y,z+8,2.6,1.62,.12,glass)
 m.box(x-7,y,z+k,.12,1.62,2.6,glass)
 }
 }

 m.pole([-17,0,-133],[-17,14,-133],.11,white,.065)
 for(let j=0;j<3;j++)m.box(-15,13.64-j*.81,-133,3.9,.81,.08,[0xff942f,white,0x138647][j])
 m.pole([-15,12.83,-133],[-15,12.83,-132.94],.36,navy,.36,24)
 return m
}
