"use client";
import {useState} from "react";
type P=[number,number,number];
type Block={id:string;x:number;y:number;w:number;d:number;h:number;color:string;roof?:boolean};
const blocks:Block[]=[
{id:"AA",x:-12.5,y:4,w:7.3,d:9.5,h:3,color:"#f0e7d4",roof:true},
{id:"BB",x:-12.5,y:-13,w:7.3,d:9.5,h:3,color:"#f0e7d4",roof:true},
{id:"CC",x:5.2,y:-13,w:7.3,d:9.5,h:3,color:"#f0e7d4",roof:true},
{id:"DD",x:5.2,y:4,w:7.3,d:9.5,h:3,color:"#f0e7d4",roof:true},
{id:"W1",x:-15.5,y:-3.5,w:3,d:3.7,h:3,color:"#e0d5bf",roof:true},
{id:"W2",x:-15.5,y:.2,w:3,d:3.7,h:3,color:"#e0d5bf",roof:true},
{id:"E1",x:12.5,y:-3.5,w:3,d:3.7,h:3,color:"#e0d5bf",roof:true},
{id:"E2",x:12.5,y:.2,w:3,d:3.7,h:3,color:"#e0d5bf",roof:true},
{id:"Circulation",x:-12.5,y:-3.5,w:25,d:7.5,h:2.8,color:"#d8cfbd",roof:true},
{id:"Reception",x:-5.2,y:4,w:5.2,d:4,h:3,color:"#eee2c5",roof:true},
{id:"Store",x:0,y:4,w:5.2,d:4,h:3,color:"#eee2c5",roof:true},
{id:"Sanitation",x:-8,y:-18,w:16,d:4,h:2.8,color:"#e0d5bf",roof:true},
{id:"Courtyard",x:-5.2,y:-13,w:10.4,d:9.5,h:.08,color:"#91ad83"},
{id:"Verandah",x:-5.2,y:8,w:10.4,d:2,h:.12,color:"#c5a059"}];
export default function CampusModel(){
const [angle,setAngle]=useState(35),[tilt,setTilt]=useState(38),[zoom,setZoom]=useState(1),[roof,setRoof]=useState(true),[selected,setSelected]=useState("Courtyard"),[style,setStyle]=useState("pitched");
const details:Record<string,string>={AA:"Front-left lecture room",BB:"Rear-left lecture room",CC:"Rear-right lecture room",DD:"Front-right lecture room",W1:"West administrative office 1",W2:"West administrative office 2",E1:"East administrative office 1",E2:"East administrative office 2",Courtyard:"Open landscaped student courtyard",Reception:"Reception and waiting area near the entrance",Store:"Dedicated storage room",Circulation:"Central corridor and student lockers",Sanitation:"Separate toilet and shower block",Verandah:"Covered entrance verandah"};
const a=angle*Math.PI/180,t=tilt*Math.PI/180;
const project=([x,y,z]:P)=>{const u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a);return [400+u*13*zoom,260+(v*Math.sin(t)-z*Math.cos(t))*13*zoom]};
const depth=([x,y,z]:P)=>(x*Math.sin(a)+y*Math.cos(a))*Math.cos(t)+z*Math.sin(t);
const faces:{id:string;points:P[];color:string;depth:number}[]=[];
function face(id:string,points:P[],color:string){faces.push({id,points,color,depth:points.reduce((s,p)=>s+depth(p),0)/points.length});}
for(const b of blocks){const {x,y,w,d}=b;const h=roof?b.h:Math.min(b.h,.18);const p:P[]=[[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0],[x,y,h],[x+w,y,h],[x+w,y+d,h],[x,y+d,h]];for(const [indices,c] of [[[0,1,5,4],"#c9c0ad"],[[1,2,6,5],"#b9b2a5"],[[2,3,7,6],"#e4dac8"],[[3,0,4,7],"#d6cdbd"]] as [number[],string][]){face(b.id,indices.map(i=>p[i]),c);}
if(roof&&b.roof&&style==="pitched"&&b.id.length===2){const r1:P=[x,y,h+.8],r2:P=[x,y+d,h+.8];face(b.id,[r1,p[5],p[6],r2],"#415264");face(b.id,[p[4],p[5],r1],"#d8cfbd");face(b.id,[p[7],p[6],r2],"#d8cfbd");}else face(b.id,[p[4],p[5],p[6],p[7]],roof&&b.roof?"#526474":b.color);}
// Schematic glazing on exterior classroom walls; decorative geometry only.
if(roof){for(const b of blocks.filter(b=>["AA","BB","CC","DD"].includes(b.id))){const side=b.x<0?b.x-.015:b.x+b.w+.015;for(let j=0;j<3;j++){const y=b.y+1+j*2.5;face(b.id+" glazing",[[side,y,1],[side,y+1.35,1],[side,y+1.35,2.25],[side,y,2.25]],"#7195ab");}const front=b.y>0?b.y+b.d+.015:b.y-.015;for(let j=0;j<2;j++){const x=b.x+1+j*3.2;face(b.id+" glazing",[[x,front,1],[x+1.6,front,1],[x+1.6,front,2.25],[x,front,2.25]],"#7195ab");}}}
// Courtyard furniture and planting are indicative, not exact landscape specifications.
for(const x of [-3.4,3.4])for(const y of [-11,-5.5]){face("Planting",[[x-.65,y-.65,.12],[x+.65,y-.65,.12],[x+.65,y+.65,.12],[x-.65,y+.65,.12]],"#557b50");}
for(const y of [-9.1,-7.2]){face("Courtyard furniture",[[-.8,y-.45,.55],[.8,y-.45,.55],[.8,y+.45,.55],[-.8,y+.45,.55]],"#d1b17d");}
// Interior furniture shown only in schematic floor mode.
if(!roof){for(const b of blocks.filter(b=>["AA","BB","CC","DD"].includes(b.id))){for(let row=0;row<5;row++)for(let col=0;col<4;col++){const x=b.x+.55+col*1.55,y=b.y+1.65+row*1.3;face("Lecture furniture",[[x,y,.25],[x+.8,y,.25],[x+.8,y+.48,.25],[x,y+.48,.25]],"#647c88");}face("Teaching desk",[[b.x+2,b.y+.4,.25],[b.x+4,b.y+.4,.25],[b.x+4,b.y+1,.25],[b.x+2,b.y+1,.25]],"#9c794c");}}
// Entrance walkway and sign are illustrative landscape elements.
face("Entrance path",[[-2,10,.035],[2,10,.035],[2,16,.035],[-2,16,.035]],"#d8c8af");
if(roof){face("Entrance canopy",[[-5.3,7.9,2.75],[5.3,7.9,2.75],[5.3,10.1,2.6],[-5.3,10.1,2.6]],"#415264");}
faces.sort((a,b)=>a.depth-b.depth);
const pts=(p:P[])=>p.map(v=>project(v).join(",")).join(" ");
return <div className="campus-model"><p className="eyebrow">INTERACTIVE CAMPUS CONCEPT</p><h2>Explore Phase 1 in 3D</h2><p>Rotate the proposed campus or remove the roofs to explore the layout. This schematic is based on the supplied architectural plans, not a surveyed or construction-ready model.</p><div className="campus-controls"><div className="campus-presets" role="group" aria-label="Preset views"><button type="button" onClick={()=>{setAngle(0);setTilt(25);setRoof(true);}}>Entrance view</button><button type="button" onClick={()=>{setAngle(35);setTilt(38);setRoof(true);}}>Perspective</button><button type="button" onClick={()=>{setAngle(0);setTilt(90);setRoof(false);}}>Floor layout</button></div><label>Rotation <input type="range" min="0" max="360" value={angle} onChange={e=>setAngle(+e.target.value)}/></label><label>View angle <input type="range" min="20" max="90" value={tilt} onChange={e=>setTilt(+e.target.value)}/></label><label>Zoom <input type="range" min=".65" max="1.3" step=".05" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label><label>Exterior <select value={style} onChange={e=>setStyle(e.target.value)}><option value="pitched">Sloping roof concept</option><option value="flat">Straight fascia concept</option></select></label><label><input type="checkbox" checked={roof} onChange={e=>setRoof(e.target.checked)}/> Show roofs</label><button type="button" onClick={()=>{setAngle(35);setTilt(38);setZoom(1);setRoof(true);setStyle("pitched");}}>Reset view</button></div><svg viewBox="0 0 800 520" role="img" aria-label="Rotatable schematic three-dimensional model of proposed four lecture rooms, central courtyard and administrative areas"><rect width="800" height="520" fill="#e8eee9"/><polygon points={pts([[-18,-20,0],[18,-20,0],[18,16,0],[-18,16,0]])} fill="#bdcbb3" stroke="#9aaa90"/>{faces.map((f,i)=><polygon key={i} points={pts(f.points)} fill={f.id===selected?"#c5a059":f.color} stroke="#53616a" strokeWidth=".65"/> )}{!roof&&blocks.map(b=>{const [x,y]=project([b.x+b.w/2,b.y+b.d/2,.25]);return <text key={b.id} x={x} y={y} textAnchor="middle" fontSize="10" fill="#0b1f3a">{b.id}</text>})}</svg><label>Highlight a facility <select value={selected} onChange={e=>setSelected(e.target.value)}>{blocks.map(b=><option key={b.id}>{b.id}</option>)}</select></label><div className="campus-facility" aria-live="polite"><strong>{selected}</strong><p>{details[selected]}</p><small>Phase 1 · 625 m² stated floor area · Four lecture rooms · Four offices</small></div><p><small>Source: two supplied April 2024 architectural concept sheets for a proposed polytechnical college in Goromonzi. Approximate geometry, furniture, materials and roof alternatives are illustrative, not a construction specification or certified seating capacity. Final design, permissions and construction status remain unconfirmed.</small></p></div>;
}