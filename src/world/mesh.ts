import {glyphs} from './pixels'
export type V = [number,number,number]
export const PI=Math.PI, tau=2*PI
export const sin=Math.sin,cos=Math.cos
export function mix(a:number,b:number,t:number){return a+(b-a)*t}
export function add(a:V,b:V):V{return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
export function sub(a:V,b:V):V{return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
export function mul(a:V,b:number):V{return [a[0]*b,a[1]*b,a[2]*b]}
export function dot(a:V,b:V){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
export function cross(a:V,b:V):V{return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
export function norm(a:V){return mul(a,1/(Math.sqrt(dot(a,a))||1))}
export const sun=norm([-0.7,1,0.46])
export const shade=(c:number,k:number)=>Math.min(255,Math.round((c>>16)*k))*65536+Math.min(255,Math.round((c>>8&255)*k))*256+Math.min(255,Math.round((c&255)*k))
export const hex=(s:string)=>parseInt(s.slice(1),16)
export const navy=0x142a48,brass=0xffbf38,pearl=0xfff5db,white=0xfffcf2
export function random(seed:number){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
// Interleaved non-indexed triangles. A single batch per static scene and one for animated actors.
export class Mesh{
 buffer=new Float32Array(24576)
 count=0
 private yaw=0
 private origin:V=[0,0,0]
 private sn=0
 private cs=1
 private point([x,y,z]:V):V{return [this.origin[0]+x*this.cs+z*this.sn,this.origin[1]+y,this.origin[2]+z*this.cs-x*this.sn]}
 group(x:number,y:number,z:number,yaw:number,build:()=>void){
 const o=this.origin,a=this.yaw
 this.origin=this.point([x,y,z]);this.yaw+=yaw;this.sn=sin(this.yaw);this.cs=cos(this.yaw)
 build()
 this.origin=o;this.yaw=a;this.sn=sin(a);this.cs=cos(a)
 }
 get vertices(){return this.buffer.subarray(0,this.count)}
 private vertex(p:V,color:number,k:number){
 let i=this.count
 if(i+6>this.buffer.length){const next=new Float32Array(this.buffer.length*2);next.set(this.buffer);this.buffer=next}
 const b=this.buffer;b[i]=p[0];b[i+1]=p[1];b[i+2]=p[2]
 b[i+3]=(color>>16)*k/255;b[i+4]=(color>>8&255)*k/255;b[i+5]=(color&255)*(k*.86+.14)/255;this.count+=6
 }
 face(a:V,b:V,c:V,d:V|null,color:number,brightness?:number){
 a=this.point(a);b=this.point(b);c=this.point(c)
 const n=norm(cross(sub(b,a),sub(c,a)))
 const k=brightness??(.745+.083*n[1]+.30*Math.max(0,dot(n,sun)))
 this.vertex(a,color,k);this.vertex(b,color,k);this.vertex(c,color,k)
 if(d){this.vertex(a,color,k);this.vertex(c,color,k);this.vertex(this.point(d),color,k)}
 }
 box(x:number,y:number,z:number,w:number,h:number,depth:number,col:number){
 const l=x-w/2,r=x+w/2,f=z+depth/2,b=z-depth/2,t=y+h/2,u=y-h/2
 this.face([l,u,f],[r,u,f],[r,t,f],[l,t,f],col)
 this.face([r,u,b],[l,u,b],[l,t,b],[r,t,b],col)
 this.face([r,u,f],[r,u,b],[r,t,b],[r,t,f],col)
 this.face([l,u,b],[l,u,f],[l,t,f],[l,t,b],col)
 this.face([l,t,f],[r,t,f],[r,t,b],[l,t,b],col)
 this.face([l,u,b],[r,u,b],[r,u,f],[l,u,f],col)
 }
 tile(x:number,z:number,w:number,d:number,col:number,y=.01){
 this.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],col)
 }
 // A tapered cylinder between any two joints.
 pole(a:V,b:V,r:number,color:number,end=r,n=8){
 const axis=norm(sub(b,a)),right=norm(cross(Math.abs(axis[2])>.96?[0,1,0]:[0,0,1],axis)),forward=cross(right,axis)
 let first=a,last=b
 for(let j=0;j<=n;j++){
 const unit=add(mul(right,cos(tau*j/n)),mul(forward,sin(tau*j/n)))
 const u=add(a,mul(unit,r)),v=add(b,mul(unit,end))
 if(j){this.face(first,last,v,u,color);this.face(b,v,last,null,color);this.face(a,first,u,null,color)}
 first=u;last=v
 }
 }
 ball(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:number,n=8,h=5){
 let prev:V[]=[]
 for(let j=0;j<=h;j++){
 const angle=(j/h-.5)*PI,ring:V[]=[]
 for(let i=0;i<=n;i++){
 const a=i/n*tau,p:V=[x+rx*cos(angle)*sin(a),y+ry*sin(angle),z+rz*cos(angle)*cos(a)]
 if(i&&j){
 if(j===1)this.face(prev[i],p,ring[i-1],null,col)
 else if(j===h)this.face(prev[i-1],prev[i],p,null,col)
 else this.face(prev[i-1],prev[i],p,ring[i-1],col)
 }
 ring.push(p)
 }
 prev=ring
 }
 }
 ring(x:number,y:number,z:number,r:number,width:number,col:number){
 for(let i=0;i<44;i++){
 const a=i*tau/44,b=(i+1)*tau/44
 this.face([x+r*sin(a),y,z+r*cos(a)],[x+r*sin(b),y,z+r*cos(b)],[x+(r-width)*sin(b),y,z+(r-width)*cos(b)],[x+(r-width)*sin(a),y,z+(r-width)*cos(a)],col,1)
 }
 }
 sign(text:string,x:number,y:number,z:number,w:number,h:number,col=white){
 text=text.toUpperCase().slice(0,38)
 const s=Math.min(w/(6*text.length-1),h/7)
 const dy=Math.min(h/7,s*1.34)
 x-=s*(6*text.length-1)/2
 for(const ch of text){
 const g=glyphs.find(([l])=>l===ch)?.[1]||''
 for(let i=0;i<7;i++){
 const bits=parseInt(g.slice(i*2,i*2+2),16)
 for(let j=0;j<5;j++)if(bits&(16>>j)){
 const l=x+s*j,b=y+dy*(2.5-i)
 while(j<4&&(bits&(8>>j)))j++
 const r=x+s*(j+1)
 this.face([l,b,z],[r,b,z],[r,b+dy,z],[l,b+dy,z],col,1)
 }
 }
 x+=s*6
 }
 }
}
