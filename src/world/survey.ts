// Traced from the supplied 1212 x 1116 satellite image. The origin is the
// entrance, with local -Z pointing up the driveway, ~12° east of image up.
// Scale is approximate, inferred from the basketball court and field.
export const units=4
export const scale=.37, rotation=Math.atan2(72,341)
export function fromImage(u:number,v:number){
 const x=(u-858)*scale,y=(v-1016)*scale
 return {x:Math.round(x*Math.cos(rotation)+y*Math.sin(rotation)),z:Math.round(y*Math.cos(rotation)-x*Math.sin(rotation))}
}
export type Footprint={name:string,x:number,z:number,w:number,depth:number,floors:number,west:boolean}
function trace(name:string,u:number,v:number,w:number,d:number,floors:number,west=false):Footprint{
 return {name,...fromImage(u,v),w,depth:d,floors,west}
}
export const footprints=[
 trace('Block A',1022,739,46,42,4,true),
 trace('Block B',999,850,46,42,4,true),
 trace('Block C',974,965,46,43,4,true),
 trace('Block D',820,535,55,34,3),
 trace('Block K',672,502,49,35,4),
 trace('Cafeteria',883,420,23,24,1),
 trace('Girls hostel exterior',732,342,77,56,4),
 trace('Boys hostel exterior',457,253,50,34,4),
 trace('CMR Hospital exterior',312,638,87,136,5),
 trace('CMR Medical exterior',382,357,91,41,5),
 trace('Indoor sports',515,601,15,38,1,true),
]
export const field={...fromImage(690,750),w:116,depth:132}
export const court={...fromImage(837,630),w:15,depth:27}
export const back=fromImage(962,346)
export const lanes=[
 [0,-57,10,176],[-73,-10,150,7],[-147,-95,7,175],[-75,-150,157,7],
 [-14,-195,8,113],[-7,-139,20,10],[-85,-197,147,6],[-151,-209,7,49],[-179,-222,62,6],
]
export const palms=[-9,-25,-40,-55,-70,-85,-100,-115,-130].flatMap(z=>[-8,8].map(x=>({x,z})))
export const trees=[[-12,6],[13,6],[-15,15],[16,17],[-16,-6],[13,-6],[-13,-28],[12,-24],[-13,-49],[12,-45],[-13,-64],[12,-66],[-13,-83],[12,-82],[-13,-102],[12,-103],[-13,-124],[12,-131],[-12,-156],[-22,-187],[-6,-201],[-6,-213],[-5,-233],[-22,-238],[-137,-171],[-137,-192],[-141,-56],[-138,-98],[-139,-122],...Array.from({length:16},(_,i)=>[-25-i*7,-4])]
export const coaches=[[-24,21],[-40,21],[-56,21],[31,26],[47,26]]
// Offsets run along the street-facing side, north to south or west to east.
// Unmarked services share an entrance or a virtual meeting point.
const entries:[string,string,number][]=[
 ['Block A','Block A',0],['Administration','Block A',-10],['Exam section','Block A',10],
 ['Block B','Block B',0],['Computer centre','Block B',-13],['Labs','Block B',12],
 ['Block C','Block C',0],['Staff room','Block C',8],['Research centres','Block C',16],
 ['Training lab','Block C',-16],['Placement office','Block C',-8],
 ['Block D','Block D',-19],['Auditorium','Block D',4],['Central library','Block D',-4],['Seminar halls','Block D',21],
 ['Block K','Block K',0],['Girls hostel exterior','Girls hostel exterior',0],['Boys hostel exterior','Boys hostel exterior',0],
 ['Cafeteria','Cafeteria',0],['Indoor sports','Indoor sports',0],['Dispensary','Block A',17],
 ['Guest house exterior','Block K',17],
]
export const doors=entries.map(([name,building,dx])=>{
 const f=footprints.find(b=>b.name===building)!
 return {name,building,x:f.west?f.x-f.w/2:f.x+dx,z:f.west?f.z+dx:f.z+f.depth/2,west:f.west}
}).concat([
 {name:'Outdoor grounds',building:'Ground',x:-25,z:-42,west:false},
 {name:'Basketball court',building:'Court',x:court.x,z:court.z+12,west:false},
 {name:'Club square',building:'Plaza',x:-63,z:-147,west:false},
 {name:'Back gate exterior',building:'Gate',...back,west:false}
])
export const obstacles=[
 ...footprints.map(b=>[b.x,b.z,b.w+.5,b.depth+.5]),
 ...trees.map(([x,z])=>[x,z,1.3,1.3]),
 ...palms.map(({x,z})=>[x,z,1,1]),
 ...coaches.map(([x,z])=>[x,z,11.6,3.3]),
 [-79,0,146,1],[35,0,58,1],[-6,0,1.8,1.8],[6,0,1.8,1.8],
 [-10.4,0,4,4],[10.4,0,4,4],[-5,-2,.25,4],[5,-2,.25,4]
]
export const walkable=(x:number,z:number)=>x>=-238&&x<=64&&z>=-260&&z<=32&&!(x>3&&z< -163)&&!obstacles.some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+.28&&Math.abs(z-cz)<d/2+.28)
