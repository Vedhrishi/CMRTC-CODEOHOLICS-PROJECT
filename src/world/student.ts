import {Mesh,PI,sin,cos,hex,shade,white,brass,V} from './mesh'
import {Look,shirts,skins} from './avatar'

export function student(m:Mesh,x:number,z:number,yaw:number,a:Look,t=0,walk=false,wave=false,sit=false,far=false){
 const skin=hex(skins[a.skin]),shirt=hex(shirts[a.shirt]),hair=a.hair===2?0x603124:0x211b23
 const denim=0x314469,ink=0x192137,shoe=0xf5f3e6
 const cycle=t*.011,step=walk?sin(cycle):0
 const bounce=sit?-.365:walk?.038*Math.abs(step):.009*sin(t*.003)
 m.ball(x,.053,z,.36,.005,.22,0x394154,10,3)
 if(!sit){
 m.group(x,.058,z,-1,()=>{
 m.ball(0,0,-.78,.27,.003,.56,0x333e56,9,3)
 m.ball(0,0,-1.33,.176,.004,.19,0x333e56,8,3)
 for(let s of [-1,1])m.ball(.107*s,0,-.32,.103,.003,.36,0x333e56,8,3)
 })
 }
 m.group(x,.052,z,yaw,()=>{
 for(const s of [-1,1]){
 const u=s*.105,travel=s*step,lift=walk?.12*Math.max(0,s*cos(cycle)):0
 const knee:V=[u,.48+lift*.63,(sit?.41:.04+travel*.19)]
 const foot:V=[u*1.22,.114+lift,sit?.47:travel*.35]
 m.pole([u*.84,.91+bounce,0],knee,.115,denim,.087)
 m.ball(...knee,.088,.09,.089,denim,6,4)
 m.pole(knee,foot,.088,shade(denim,.92),.068)
 m.box(foot[0],.098+lift,foot[2]+.04,.164,.112,.268,shoe)
 m.box(foot[0],.03+lift,foot[2]+.04,.175,.05,.286,0xb5baca)
 m.box(foot[0],.102+lift,foot[2]-.097,.128,.055,.01,shirt)
 }
 m.group(0,bounce,0,.09*step,()=>{
 m.pole([0,.87,0],[0,1.35,0],.204,shirt,.227,10)
 m.ball(0,1.34,0,.258,.14,.19,shirt)
 m.pole([0,.845,0],[0,.925,0],.198,shade(shirt,.85),.214)
 m.pole([0,1.36,0],[0,1.57,0],.09,skin)
 m.ball(0,1.414,-.055,.217,.082,.209,shade(shirt,.91))
 if(a.bag){
 m.box(0,1.13,-.231,.338,.412,.16,ink)
 m.ball(0,1.31,-.234,.169,.115,.087,ink)
 m.box(0,1.115,-.323,.319,.204,.058,0x374668)
 m.box(0,1.203,-.354,.305,.015,.012,0xa8b4cc)
 m.box(0,1.293,-.318,.088,.057,.014,0xdd945c)
 m.box(.1,1.168,-.363,.019,.064,.01,brass)
 }
 for(const s of [-1,1]){
 const raised=s===-1&&wave
 const shoulder:V=[s*.213,1.339,0]
 const elbow:V=raised?[-.48,1.38,.11]:[s*.276,1.084,-s*step*.139-.05]
 const hand:V=raised?[-.51+.115*sin(t*.016),1.672,.13]:[s*.286,sit?1.02:.808+.053*Math.abs(step),sit?.32:.048-s*step*.237]
 m.ball(...shoulder,.099,.101,.104,shirt,7,4)
 m.pole(shoulder,elbow,.1,shirt,.074)
 m.ball(...elbow,.076,.078,.076,shirt,6,4)
 m.pole(elbow,hand,.078,shirt,.059)
 m.ball(...hand,.061,.088,.059,skin,6,4)
 if(a.bag){
 m.pole([s*.146,1.41,-.162],[s*.176,1.407,.121],.04,ink)
 m.pole([s*.176,1.419,.121],[s*.16,1.02,.151],.036,ink)
 }
 if(!far){
 m.pole([s*.08,1.413,.132],[s*.066,1.214,.23],.008,white)
 m.ball(s*.066,1.215,.23,.012,.022,.012,ink,4,3)
 }
 }
 m.group(0,1.624,.012,.07*sin(t*.0016),()=>{
 m.ball(0,.01,0,.176,.219,.171,skin,10,7)
 m.ball(0,.089,-.037,.197,.181,.19,hair,10,6)
 m.ball(0,.01,-.08,.173,.15,.123,hair)
 if(a.hair===1)m.ball(0,-.08,-.18,.107,.229,.091,hair)
 if(a.hair===3)m.ball(0,.195,-.127,.098,.101,.106,hair)
 for(let j=0;j<(far?4:10);j++){
 const k=j*2*PI/(far?4:10)
 m.ball(.122*cos(k),.157+.035*cos(k),.112*sin(k)-.013,.092,.085,.086,shade(hair,j%2?1.29:1.05),6,4)
 }
 if(far)return
 for(const s of [-1,1]){
 m.ball(s*.17,-.014,-.015,.037,.054,.036,skin,6,4)
 m.box(s*.066,.004,.159,.027,.044,.015,0x201829)
 m.box(s*.064,.047,.16,.072,.014,.016,hair)
 if(a.glasses){
 for(let k of [-1,1]){
 m.box(s*.071,k*.043,.175,.114,.01,.014,ink)
 m.box(s*.071+k*.052,0,.175,.012,.084,.014,ink)
 }
 m.box(0,.007,.175,.028,.012,.012,ink)
 }
 }
 m.ball(0,-.037,.163,.022,.026,.024,shade(skin,.96),5,3)
 m.box(0,-.097,.142,.068,.009,.009,0x823d31)
 })
 })
 })
}
