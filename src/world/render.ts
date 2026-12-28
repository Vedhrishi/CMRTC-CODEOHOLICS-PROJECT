import {V,sub,dot,cross,sin,cos,Mesh} from './mesh'
export class Camera {
 right:V
 up:V
 forward:V
 focal:number
 constructor(public eye:V,public yaw:number,public pitch:number,public width:number,public height:number,fov:number){
 this.right=[cos(yaw),0,sin(yaw)]
 this.forward=[sin(yaw)*cos(pitch),-sin(pitch),-cos(yaw)*cos(pitch)]
 this.up=cross(this.right,this.forward)
 this.focal=height/(2*Math.tan(fov/2))
 }
 project(point:V){
 const local=sub(point,this.eye),depth=dot(this.forward,local),s=this.focal/depth
 return {x:this.width/2+dot(this.right,local)*s,y:this.height/2-dot(this.up,local)*s,s,depth}
 }
 floor(x:number,y:number){
 const u=(x-this.width/2)/this.focal,v=(this.height/2-y)/this.focal
 const t=-this.eye[1]/(this.forward[1]+v*this.up[1])
 if(t<=0||t>220)return
 return {x:this.eye[0]+(this.forward[0]+v*this.up[0]+u*this.right[0])*t,y:this.eye[2]+(this.forward[2]+v*this.up[2]+u*this.right[2])*t}
 }
}
type Screen=[number,number,number]
function raster(a:Screen,b:Screen,c:Screen,w:number,h:number,z:Float32Array,out?:Uint32Array,color=0){
 const left=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),right=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])))
 const top=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),bottom=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])))
 if(left>right||top>bottom)return
 const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],area=x*v-y*u
 if(Math.abs(area)<.00001)return
 const du=v/area,dv=-y/area
 for(let j=top;j<=bottom;j++){
 let s=((left-a[0])*v-(j-a[1])*u)/area,t=((j-a[1])*x-(left-a[0])*y)/area
 for(let i=j*w+left,end=j*w+right;i<=end;i++,s+=du,t+=dv){
 if(s<-.00001||t<-.00001||s+t>1.00001)continue
 const depth=a[2]+s*(b[2]-a[2])+t*(c[2]-a[2])
 if(depth>z[i]){z[i]=depth;if(out)out[i]=color}
 }
 }
}
// Orthographic sun depth projected onto the campus plane. Rebuilt on scene changes only.
export function bake(mesh:Mesh,extent:number,n=1536){
 const z=new Float32Array(n*n),m=mesh.vertices
 const p=(i:number):Screen=>[(.5+(m[i]+.70*m[i+1])/extent)*n,(.5+(m[i+2]-.46*m[i+1])/extent)*n,m[i+1]]
 for(let i=0;i<m.length;i+=18){
 if(m[i+1]<.15&&m[i+7]<.15&&m[i+13]<.15)continue
 raster(p(i),p(i+6),p(i+12),n,n,z)
 }
 return {z,extent,n}
}
type Light=ReturnType<typeof bake>
const vertex=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 rgb;
uniform vec3 eye;
uniform vec3 side;
uniform vec3 up;
uniform vec3 forward;
uniform vec2 zoom;
out vec3 p;
out vec3 color;
void main(){
 vec3 rel=pos-eye;
 float z=dot(forward,rel);
 gl_Position=vec4(dot(side,rel)*zoom.x,dot(up,rel)*zoom.y,z*1.00013-.16,z);
 color=rgb;p=pos;
}`
const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D light;
uniform float extent;
uniform vec3 eye;
in vec3 p;
in vec3 color;
out vec4 result;
void main(){
 vec2 uv=(p.xz+vec2(.70,-.46)*p.y)/extent+.5;
 vec2 texel=1./vec2(textureSize(light,0));
 float shadow=0.;
 if((extent>40.||p.y<.1)&&all(greaterThan(uv,vec2(.0)))&&all(lessThan(uv,vec2(1.)))){
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  float ceiling=texture(light,uv+texel*vec2(float(i),float(j))).r;
  shadow+=step(p.y+max(.07,extent*.0011),ceiling)/9.;
 }
 }
 vec3 lit=color*(1.-vec3(.37,.31,.21)*shadow);
 float dist=length(eye-p);
 float fog=eye.y>80.?0.:smoothstep(14.,236.,dist)*.72;
 result=vec4(mix(lit,vec3(.82,.886,.91),fog),1.);
}`
// Transparent clear reveals the sky gradient under the canvas.
export function gpu(gl:WebGL2RenderingContext){
 const program=gl.createProgram()!
 function shader(type:number,code:string){
 const s=gl.createShader(type)!
 gl.shaderSource(s,code);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)||'Shader compilation failed')
 gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,vertex);shader(gl.FRAGMENT_SHADER,fragment)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Shader linking failed')
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)
 const fixed=gl.createBuffer()!,actors=gl.createBuffer()!,texture=gl.createTexture()
 gl.bindTexture(gl.TEXTURE_2D,texture)
 for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
 const loc=(s:string)=>gl.getUniformLocation(program,s)
 const eye=loc('eye'),up=loc('up'),side=loc('side'),dir=loc('forward'),zoom=loc('zoom'),size=loc('extent')
 const draw=(buffer:WebGLBuffer,count:number)=>{
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12)
 gl.drawArrays(gl.TRIANGLES,0,count/6)
 }
 let last:Mesh|undefined
 return {
 draw(cam:Camera,base:Mesh,live:Mesh,light:Light){
 if(last!==base){
 gl.bindBuffer(gl.ARRAY_BUFFER,fixed);gl.bufferData(gl.ARRAY_BUFFER,base.vertices,gl.STATIC_DRAW)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,light.n,light.n,0,gl.RED,gl.FLOAT,light.z)
 gl.uniform1f(size,light.extent);last=base
 }
 gl.viewport(0,0,cam.width,cam.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform3fv(eye,cam.eye);gl.uniform3fv(up,cam.up);gl.uniform3fv(side,cam.right);gl.uniform3fv(dir,cam.forward)
 gl.uniform2f(zoom,2*cam.focal/cam.width,2*cam.focal/cam.height)
 draw(fixed,base.count)
 gl.bindBuffer(gl.ARRAY_BUFFER,actors);gl.bufferData(gl.ARRAY_BUFFER,live.vertices,gl.DYNAMIC_DRAW)
 draw(actors,live.count)
 },
 dispose(){gl.deleteBuffer(fixed);gl.deleteBuffer(actors);gl.deleteTexture(texture);gl.deleteProgram(program)}
 }
}
// Same 3D geometry, near-plane clipping and z-buffer on machines without WebGL 2.
// Also used to inspect the perspective camera without a browser.
export function software(ctx:CanvasRenderingContext2D,cam:Camera,base:Mesh,live:Mesh,light:Light){
 const {width:w,height:h}=cam
 const pixels=ctx.createImageData(w,h),out=new Uint32Array(pixels.data.buffer),depth=new Float32Array(w*h)
 const project=(p:V):Screen=>[w/2+cam.focal*p[0]/p[2],h/2-cam.focal*p[1]/p[2],1/p[2]]
 const near=(p:V,q:V):V=>{const t=(.08-p[2])/(q[2]-p[2]);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.08]}
 for(const mesh of [base,live]){
 const m=mesh.vertices
 function point(i:number):V{
 const v:V=[m[i]-cam.eye[0],m[i+1]-cam.eye[1],m[i+2]-cam.eye[2]]
 return [dot(v,cam.right),dot(v,cam.up),dot(v,cam.forward)]
 }
 for(let i=0;i<m.length;i+=18){
 const a=point(i),b=point(i+6),c=point(i+12)
 if(a[2]<.08&&b[2]<.08&&c[2]<.08)continue
 const fog=cam.eye[1]>80?0:Math.min(.7,Math.max(0,(a[2]-16)/264))
 const rgb=(j:number,k:number)=>Math.min(255,Math.round(m[i+j]*255*(1-fog)+k*fog))
 const col=0xff000000|rgb(5,232)<<16|rgb(4,226)<<8|rgb(3,209)
 if(a[2]>.08&&b[2]>.08&&c[2]>.08)raster(project(a),project(b),project(c),w,h,depth,out,col)
 else {
 const poly:Screen[]=[]
 let q=c
 for(const p of [a,b,c]){
 if((q[2]>.08)!==(p[2]>.08))poly.push(project(near(q,p)))
 if(p[2]>.08)poly.push(project(p))
 q=p
 }
 for(let j=2;j<poly.length;j++)raster(poly[0],poly[j-1],poly[j],w,h,depth,out,col)
 }
 }
 }
 const {extent,n,z}=light
 for(let j=0;j<h;j++){
 const v=(h*.5-j)/cam.focal
 for(let i=0;i<w;i++){
 const k=j*w+i
 if(!depth[k]){const a=Math.max(0,1-2*j/h);out[k]=0xff000000|Math.round(241-9*a)<<16|Math.round(239-55*a)<<8|Math.round(239-136*a);continue}
 const u=(i-w*.5)/cam.focal,d=1/depth[k]
 const y=cam.eye[1]+(cam.forward[1]+v*cam.up[1])*d
 const x=cam.eye[0]+(cam.forward[0]+u*cam.right[0]+v*cam.up[0])*d
 const g=cam.eye[2]+(cam.forward[2]+u*cam.right[2]+v*cam.up[2])*d
 const cx=Math.floor((.5+(x+.7*y)/extent)*n),cy=Math.floor((.5+(g-.46*y)/extent)*n)
 if((extent>40||y<.1)&&cx>=0&&cx<n&&cy>=0&&cy<n&&z[cy*n+cx]>y+Math.max(.07,.0011*extent)){
 const l=out[k]
 out[k]=0xff000000|((l>>16&255)*.79)<<16|((l>>8&255)*.69)<<8|((l&255)*.63)
 }
 }
 }
 ctx.putImageData(pixels,0,0)
}
