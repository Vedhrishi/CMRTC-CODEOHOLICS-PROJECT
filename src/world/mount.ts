import { newWorld, World, Action, Peer } from './engine'
type PhRuntime={Game:new(config:object)=>{destroy:(remove:boolean)=>void},HEADLESS:number}
declare global{interface Window{Phaser?:PhRuntime}}
export function mount(
 host:HTMLDivElement,emit:(e:Action)=>void,position:(p:Peer,scene:string)=>void,ready:(w:World)=>void,fail:()=>void
){
 const canvas=document.createElement('canvas')
 host.appendChild(canvas)
 let world:World|undefined,frame=0,game:InstanceType<PhRuntime["Game"]>|undefined,dead=false
 const resize=()=>{
 const ratio=host.querySelectorAll("canvas").length>1?1:Math.min(1,780/Math.max(host.clientWidth,host.clientHeight))
 canvas.width=Math.round(host.clientWidth*ratio)
 canvas.height=Math.round(host.clientHeight*ratio)
 }
 const observer=new ResizeObserver(resize)
 try{
 world=newWorld(canvas,emit,position)
 ready(world)
 resize()
 observer.observe(host)
 // Phaser owns the update loop. Its 2D renderer stays disabled so the same
 // canvas can use a depth buffer, custom projection and shadow textures.
 const launch=()=>{
 const p=window.Phaser
 if(dead||game||!p)return
 game=new p.Game({
 type:p.HEADLESS,canvas,parent:null,width:canvas.width,height:canvas.height,
 input:{keyboard:false,mouse:false,touch:false,gamepad:false},banner:false,audio:{noAudio:true},autoFocus:false,
 scene:{update(t:number){
 if(dead)return
 cancelAnimationFrame(frame)
 try{world?.frame(t)}catch(err){console.error(err);fail();game?.destroy(false)}
 }}
 })
 }
 const draw=(t:number)=>{
 try{world?.frame(t);frame=requestAnimationFrame(draw)}
 catch(err){console.error(err);fail()}
 }
 frame=requestAnimationFrame(draw)
 if(window.Phaser)launch()
 else if(location.protocol!=='file:'){
 const script=document.createElement('script')
 script.src='/phaser.min.js'
 script.onload=launch
 host.appendChild(script)
 }
 }catch(err){console.error(err);fail()}
 return ()=>{dead=true;game?.destroy(false);cancelAnimationFrame(frame);observer.disconnect();world?.dispose();host.replaceChildren()}
}
