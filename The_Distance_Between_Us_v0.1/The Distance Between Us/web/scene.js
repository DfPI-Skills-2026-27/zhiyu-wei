import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
﻿import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {hash,rand,dist,score,buildUrbanGraph,shortestPath} from './engine.js';
export const JOURNEY_COLORS={you:'#a37000',naturalist:'#247657',observer:'#69389c',wanderer:'#006aa1',explorer:'#b24226'};
const BLUE='#002fa7',INK='#080808',PAPER='#ffffff';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1));
export function sticker(glyph){let p='';if(glyph==='growth'){for(let i=0;i<9;i++){let a=i*4;p+=`<path d="M80 ${112-a} C${20+a} ${110-a} ${24+a} ${22+a} 80 ${12+a} C${136-a} ${22+a} ${140-a} ${110-a} 80 ${112-a}Z"/>`;}}else if(glyph==='focus'){for(let i=0;i<8;i++)p+=`<ellipse cx="80" cy="65" rx="${9+i*7}" ry="${6+i*5}" transform="rotate(-30 80 65)"/>`;p+='<path d="M80 6V124 M18 65H142" stroke-width=".6"/>'; }else if(glyph==='loop'){for(let i=0;i<7;i++)p+=`<path d="M${20+i*5} 23 C${135-i*4} 5 146 56 ${80+i*3} 62 S${10+i*4} 118 ${86+i*2} 111 S144 61 ${66-i*3} ${39+i*4}"/>`;}else{for(let i=0;i<10;i++){let a=i*Math.PI/5, x=80+Math.cos(a)*55,y=65+Math.sin(a)*55;p+=`<path d="M80 65 Q${80+Math.cos(a+.55)*28} ${65+Math.sin(a+.55)*28} ${x} ${y}"/><circle cx="${x}" cy="${y}" r="${i%2?2:4}"/>`;}p+='<circle cx="80" cy="65" r="11"/>'; }return `<svg viewBox="0 0 160 130" aria-hidden="true"><g fill="none" stroke="#002fa7" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">${p}</g></svg>`;}
export function coverAnimation(canvas,url){
 let ctx=canvas.getContext('2d'),id=0,stopped=false,start=performance.now(),pixels=[];let photo=new Image();
 photo.onload=()=>{let c=document.createElement('canvas');c.width=42;c.height=30;let x=c.getContext('2d');x.drawImage(photo,0,0,42,30);let data=x.getImageData(0,0,42,30).data;pixels=Array.from({length:1260},(_,i)=>{let v=(data[i*4]+data[i*4+1]+data[i*4+2])/3;return {x:i%42,y:Math.floor(i/42),v,dx:(hash('x'+i)%300-150),dy:(hash('y'+i)%240-120)};});};if(url)photo.src=url;
 function frame(t){if(stopped)return;let b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio,2),w=b.width,h=b.height;if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);let scale=Math.min(w*.009,h*.016),cx=w*.72,cy=h*.50,q=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(t-start)/1800);q=1-Math.pow(1-q,3);ctx.fillStyle='#ffffff';ctx.strokeStyle='#002fa7';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-23*scale,cy-12*scale);ctx.lineTo(cx-8*scale,cy-15*scale);ctx.lineTo(cx+7*scale,cy-11*scale);ctx.lineTo(cx+22*scale,cy-14*scale);ctx.lineTo(cx+22*scale,cy+12*scale);ctx.lineTo(cx+7*scale,cy+15*scale);ctx.lineTo(cx-8*scale,cy+11*scale);ctx.lineTo(cx-23*scale,cy+14*scale);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(cx-8*scale,cy-15*scale);ctx.lineTo(cx-8*scale,cy+11*scale);ctx.moveTo(cx+7*scale,cy-11*scale);ctx.lineTo(cx+7*scale,cy+15*scale);ctx.stroke();for(let p of pixels){let x=cx+(p.x-21)*scale+p.dx*(1-q),y=cy+(p.y-15)*scale*.76+p.dy*(1-q);ctx.fillStyle=p.v<128?'rgba(0,47,167,.56)':'rgba(5,5,5,.15)';ctx.fillRect(x,y,Math.max(1,scale*.38),Math.max(1,scale*.38));}id=requestAnimationFrame(frame);}id=requestAnimationFrame(frame);return()=>{stopped=true;cancelAnimationFrame(id);};
}
function face(a,b,c,d,color,kind='solid'){return {v:[a,b,c,d],color,kind};}
function block(x,z,w,l,h,rot=0,kind='solid',base=0){let cos=Math.cos(rot),sin=Math.sin(rot),p=(u,y,v)=>[x+u*cos-v*sin,base+y,z+u*sin+v*cos];let a=p(-w/2,0,-l/2),b=p(w/2,0,-l/2),c=p(w/2,0,l/2),d=p(-w/2,0,l/2),A=p(-w/2,h,-l/2),B=p(w/2,h,-l/2),C=p(w/2,h,l/2),D=p(-w/2,h,l/2);let colors=kind==='frame'?['#777b78','#a4a8a1','#d0d1c9']:kind==='screen'?['rgba(199,214,242,.44)','rgba(177,193,221,.37)','rgba(208,221,244,.45)']:kind==='blue'?['#005bcc','#007dd9','#009bd2']:['#d5d4cc','#e9e8df','#fefdf9'];return [face(a,b,B,A,colors[0],kind),face(b,c,C,B,colors[1],kind),face(c,d,D,C,colors[0],kind),face(d,a,A,D,colors[1],kind),face(A,B,C,D,colors[2],kind)];}
function segment(a,b,width=4,height=.55,kind='solid'){let x=(a[0]+b[0])/2,z=(a[2]+b[2])/2,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);return l<.01?[]:block(x,z,l+width*.12,width,height,Math.atan2(dz,dx),kind);}
export function geometry(j,nodes,intervention=false){let by=Object.fromEntries(nodes.map(n=>[n.id,n])),faces=[],lines=[],labels=[],walk=[];if(!j)return {faces,lines,labels,walk};const scale=p=>[p[0]*.65,0,p[2]*.65];let seen=new Set,positions=new Set;for(let a of j.agents){let path=j.paths[a.id].map(id=>by[id]).filter(Boolean).map(n=>scale(n.pos));if(a===j.agents[0])walk=path;for(let i=1;i<path.length;i++){let p=path[i-1],q=path[i],key=[p.join(','),q.join(',')].sort().join('|');if(!seen.has(key)){faces.push(...segment(p,q,4.8,.45));seen.add(key);}lines.push({a:[p[0],.48,p[2]],b:[q[0],.48,q[2]],dash:a.dash,agent:a.short});}for(let k=0;k<path.length;k++){let p=path[k],key=p.join(',');if(!positions.has(key)){let n=by[j.paths[a.id][k]],d=n?.dimensions;let enclosure=d?.scale??50,dwell=d?.temporal??50,quiet=d?.sensory??50,social=d?.social??50;let width=5+((100-social)/100)*3,depth=5+dwell*.035,h=2.7+enclosure*.013;let [x,,z]=p;faces.push(...block(x,z,width,depth,.43));if(dwell>=55){faces.push(...block(x-width*.25,z+depth*.31,2.2,0.7,.45,0,'solid',.43));}if(enclosure>=42){let endX=x+width*.46;faces.push(...block(endX,z,.22,depth,h,0,quiet>65?'screen':'solid',.43));}if(enclosure>=65){for(let dx of [-width*.44,width*.44])for(let dz of [-depth*.43,depth*.43])faces.push(...block(x+dx,z+dz,.20,.20,h,0,'frame',.43));faces.push(...block(x,z,width+.45,depth+.4,.15,0,'solid',h+.43));}else if(enclosure>=35){for(let dx of [-width*.42,width*.42])faces.push(...block(x+dx,z-depth*.4,.20,.20,h,0,'frame',.43));faces.push(...block(x,z-depth*.4,width,.24,.20,0,'frame',h+.38));}positions.add(key);}}}
for(let s of j.steps){let ids=[...new Set(Object.values(s.chosen))];for(let id of ids){let n=by[id];if(!n)continue;let [x,,z]=scale(n.pos);let group=Object.values(s.chosen).filter(v=>v===id).length;if(group>1){faces.push(...block(x,z,8,8,.48));labels.push({p:[x,2,z],text:s.rejoined?'REUNION':'SHARED / '+s.round});}if(s.conflict){labels.push({p:[x,3.4,z],text:intervention?'MEDIATION / '+s.round:'CONFLICT / '+s.round});if(intervention){faces.push(...block(x+3,z,0.25,6,3.5,.2,'screen',.5),...block(x-2,z+2.4,3.2,1.0,.85,0,'solid',.48),...block(x,z,11,9,.35));for(let a of j.agents){let pref=by[s.preferred[a.id]];if(pref&&s.chosen[a.id]!==pref.id){let dest=scale(pref.pos);let v=norm(sub(dest,[x,0,z]));let q=add([x,0,z],mul(v,Math.min(12,Math.hypot(dest[0]-x,dest[2]-z))));faces.push(...segment([x,0,z],q,2.8,.4),...block(q[0],q[2],4,4,.42));lines.push({a:[x,.48,z],b:[q[0],.48,q[2]],dash:[3,3],agent:'Intervention'});}}}else{faces.push(...block(x+3,z,0.3,3.5,2.8,0,'solid',.5));}}}}
// Each recorded decision adds a small architectural module at its actual route node.
for(const step of j.steps){for(const id of new Set(Object.values(step.chosen))){let n=by[id];if(!n)continue;let [x,,z]=scale(n.pos);let group=Object.values(step.chosen).filter(v=>v===id).length;let dwell=averageDuration(step,id);let size=5+Math.min(5,dwell*.12),h=3+Math.min(2,dwell*.04);faces.push(...block(x-size*.48,z,.18,size,h,0,'solid',.45),...block(x,z-size*.48,size,.18,h,0,'solid',.45));if(group===1)faces.push(...block(x,z,size,.18,h,0,'solid',.45));if(step.decision==='compromise')faces.push(...block(x,z,size+.4,size+.4,.16,0,'screen',h+.4));if(step.rejoined)faces.push(...block(x,z,size+3,size+3,.3,0,'blue',.2));}}
return {faces,lines,labels,walk};}
function averageDuration(step,id){let entries=Object.entries(step.chosen).filter(([,v])=>v===id).map(([a])=>step.durations?.[a]||0);return entries.length?entries.reduce((a,b)=>a+b,0)/entries.length:0;}
export function exportOBJ(g){let out=['# The Distance Between Us â€” conceptual geometry, arbitrary units'];let i=1;for(let f of g.faces){for(let p of f.v)out.push('v '+p.map(v=>v.toFixed(4)).join(' '));out.push(`f ${i} ${i+1} ${i+2} ${i+3}`);i+=4;}return out.join('\n');}
function containedPhoto(texture,aspect){let source=texture.image;if(!source?.width||!source?.height)return texture;let canvas=document.createElement('canvas'),ratio=Math.max(.15,Math.min(8,aspect));canvas.width=ratio>=1?1024:Math.max(128,Math.round(1024*ratio));canvas.height=ratio>=1?Math.max(128,Math.round(1024/ratio)):1024;let ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);let scale=Math.min(canvas.width/source.width,canvas.height/source.height),w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(canvas.width-w)/2,(canvas.height-h)/2,w,h);let result=new THREE.CanvasTexture(canvas);result.colorSpace=THREE.SRGBColorSpace;return result;}
export class Scene {
 constructor(canvas,nodes=[],opts={}) {
  this.canvas=canvas; this.nodes=nodes; this.opts=opts; this.mode='orbit'; this.keys=new Set(); this.clock=new THREE.Clock(); this.world=new THREE.Scene(); this.world.background=new THREE.Color('#ffffff');
  this.camera=new THREE.PerspectiveCamera(45,1,.1,3000); this.camera.position.set(160,210,250);
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:!!opts.transparentStage}); this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  this.controls=new OrbitControls(this.camera,canvas); this.controls.enableDamping=true;this.controls.addEventListener('start',()=>{this.cameraMove=null;}); this.controls.zoomToCursor=true; this.controls.minDistance=5; this.controls.maxDistance=800; this.controls.maxPolarAngle=Math.PI*.49;this.controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.PAN,RIGHT:THREE.MOUSE.ROTATE};
  this.world.add(new THREE.HemisphereLight(0xffffff,0x99968a,2)); let light=new THREE.DirectionalLight(0xffffff,1.5); light.position.set(100,200,100); this.world.add(light);
  if(nodes.length){let positions=[];for(const n of nodes){positions.push(n.pos[0],-.3,n.pos[2]);positions.push(n.pos[0]+.55,-.3,n.pos[2]+.55);}let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));this.groundPoints=new THREE.Points(geo,new THREE.PointsMaterial({color:0x002fa7,size:.55,transparent:true,opacity:.15}));this.world.add(this.groundPoints);} this.ray=new THREE.Raycaster(); this.pointer=new THREE.Vector2(); this.objects=[];
  this.districtGroups=new Map();if(opts.atlas){let span=(opts.atlas.side-1)*2;for(const d of opts.atlas.districts){let group=new THREE.Group();group.position.set(d.origin[0]+span/2,0,d.origin[1]+span/2);let paper=new THREE.Mesh(new THREE.PlaneGeometry(span+4,span+4),new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide}));paper.rotation.x=-Math.PI/2;paper.position.y=-.15;group.add(paper);let border=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(span+4,span+4)),new THREE.LineBasicMaterial({color:0x002fa7,transparent:true,opacity:.12}));border.rotation.x=-Math.PI/2;border.position.y=-.1;group.add(border);group.userData.panel=paper;let labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=96;let labelCtx=labelCanvas.getContext('2d');labelCtx.fillStyle='#002FA7';labelCtx.font='24px monospace';let count=nodes.filter(n=>n.location===d.category).length;labelCtx.fillText(d.category.slice(0,30)+' / '+count,8,52);let labelTexture=new THREE.CanvasTexture(labelCanvas);let label=new THREE.Sprite(new THREE.SpriteMaterial({map:labelTexture,transparent:true,opacity:0,depthWrite:false}));label.scale.set(22,4.1,1);label.position.set(0,2,-span/2-3);group.add(label);group.userData.label=label;this.districtGroups.set(d.category,group);this.world.add(group);}}
  const box=new THREE.BoxGeometry(.72,.25,.72); for(const n of nodes){let mesh=new THREE.Mesh(box,new THREE.MeshStandardMaterial({color:n.id===opts.selected?0xf6d300:(n.interests?0x002fa7:0x999999)}));let group=this.districtGroups.get(n.location);if(group){mesh.position.set(n.pos[0]-group.position.x,.1,n.pos[2]-group.position.z);group.add(mesh);}else{mesh.position.set(n.pos[0],.35,n.pos[2]);this.world.add(mesh);}let cluster=new THREE.Group();let pixelGeo=new THREE.BoxGeometry(.22,.12,.22),pixelMat=new THREE.MeshBasicMaterial({color:0x002fa7,transparent:true,opacity:.48});for(const [x,z] of [[.7,0],[-.55,.4],[.25,-.65]]){let dot=new THREE.Mesh(pixelGeo,pixelMat);dot.position.set(x,.05,z);cluster.add(dot);}mesh.add(cluster);mesh.userData.node=n;mesh.userData.home=mesh.position.clone();mesh.userData.group=group||null;this.objects.push(mesh);}
  if(nodes.length){let b=new THREE.Box3().setFromObject(this.world);let c=b.getCenter(new THREE.Vector3());this.controls.target.copy(c);this.camera.position.copy(c).add(new THREE.Vector3(160,210,250));}
  this.click=e=>{if(this.pointerStart&&Math.hypot(e.clientX-this.pointerStart[0],e.clientY-this.pointerStart[1])>5)return;let r=canvas.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);let hits=this.ray.intersectObjects(this.objects);if(this.books)hits.sort((a,b)=>Number(b.object.isSprite||false)-Number(a.object.isSprite||false));let hit=hits.find(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent;}return true;});if(hit?.object.userData.paperAction){hit.object.userData.paperAction();return;}if(hit){let ripple=document.createElement('i');ripple.className='scene-ripple';ripple.style.left=(e.clientX-r.left)+'px';ripple.style.top=(e.clientY-r.top)+'px';canvas.parentElement.appendChild(ripple);setTimeout(()=>ripple.remove(),700);if(this.opts.onPick)this.opts.onPick(hit.object.userData.node);}}; canvas.addEventListener('click',this.click);
  this.dragDown=e=>{if(!e.shiftKey||this.mode==='walk'||this.mode==='replay')return;let r=canvas.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);let hit=this.ray.intersectObjects(this.objects).find(h=>h.object.userData.draggable);if(!hit)return;let direction=new THREE.Vector3();this.camera.getWorldDirection(direction);this.dragPlane=new THREE.Plane().setFromNormalAndCoplanarPoint(direction,hit.point);this.dragObject=hit.object;this.dragOffset=hit.object.position.clone().sub(hit.point);this.controls.enabled=false;e.preventDefault();};this.dragMove=e=>{if(!this.dragObject)return;let r=canvas.getBoundingClientRect();this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);let pos=new THREE.Vector3();if(this.ray.ray.intersectPlane(this.dragPlane,pos))this.dragObject.position.copy(pos.add(this.dragOffset));};this.dragUp=()=>{if(this.dragObject){this.dragObject=null;this.controls.enabled=this.mode!=='walk'&&this.mode!=='replay';}};canvas.addEventListener('pointerdown',this.dragDown);canvas.addEventListener('pointermove',this.dragMove);canvas.addEventListener('pointerup',this.dragUp);this.lookDown=e=>{this.pointerStart=[e.clientX,e.clientY];if(this.mode==='walk'){this.lookAtPointer=[e.clientX,e.clientY];this.canvas.setPointerCapture(e.pointerId);}};this.lookMove=e=>{if(this.mode!=='walk'||!this.lookAtPointer)return;let dx=e.clientX-this.lookAtPointer[0],dy=e.clientY-this.lookAtPointer[1];this.lookAtPointer=[e.clientX,e.clientY];let v=new THREE.Vector3();this.camera.getWorldDirection(v);let spherical=new THREE.Spherical().setFromVector3(v);spherical.theta-=dx*.005;spherical.phi=Math.max(.15,Math.min(Math.PI-.15,spherical.phi+dy*.005));v.setFromSpherical(spherical);this.camera.lookAt(this.camera.position.clone().add(v));};this.lookUp=()=>{this.lookAtPointer=null;};canvas.addEventListener('pointerdown',this.lookDown);canvas.addEventListener('pointermove',this.lookMove);canvas.addEventListener('pointerup',this.lookUp);this.keydown=e=>this.keys.add(e.key.toLowerCase());this.keyup=e=>this.keys.delete(e.key.toLowerCase());canvas.addEventListener('blur',()=>this.keys.clear());canvas.addEventListener('keydown',this.keydown);canvas.addEventListener('keyup',this.keyup); this.tick=this.tick.bind(this);this.raf=requestAnimationFrame(this.tick);
 }
 setMode(mode){this.mode=mode;this.cameraMove=null;
  this.camera.fov=this.chapters&&(mode==='walk'||mode==='replay')?76:45;
  this.camera.updateProjectionMatrix();
  if(this.chapters&&(mode==='walk'||mode==='replay')){
   this.controls.enabled=false;
   this.setChapter(null,false);
   this.guideStart=performance.now();
   if(this.guideCamera){this.camera.position.copy(this.guideCamera.getPoint(0));this.camera.lookAt(this.guideTarget.getPoint(0));}
   if(mode==='walk')this.camera.position.y=2.5;
   this.canvas.focus();
   return;
  }
this.world.traverse(o=>{if(o.userData?.architecture&&o.material){o.material.wireframe=mode==='xray';o.material.transparent=mode==='xray'||!!o.userData.printOpacity;o.material.opacity=mode==='xray'?.28:(o.userData.printOpacity??1);}});for(const p of this.photoPlanes||[]){if(mode==='unfold'){p.rotation.x=-Math.PI/2;p.position.y=.8;}else{p.rotation.copy(p.userData.original.rotation);p.position.copy(p.userData.original.position);}}this.controls.enabled=mode!=='walk'&&mode!=='replay';if(mode==='top'&&this.journeyMapBounds){
   const center=this.journeyMapBounds.getCenter(new THREE.Vector3()), span=this.journeyMapBounds.getSize(new THREE.Vector3());
   const aspect=this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight);
   const distance=Math.max(span.z,span.x/aspect)/(1.35*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2)));
   this.controls.target.copy(center);
   this.camera.position.copy(center).add(new THREE.Vector3(0,distance,.01));
   this.controls.update();
  }else if(mode==='top'){if(this.atlasMode==='perception'){this.fitPerception();}else{let t=this.controls.target;this.camera.position.set(t.x,t.y+250,t.z+.01);}}if(mode==='orbit'||mode==='xray'){let t=this.controls.target;this.camera.position.copy(t).add(this.chapters?new THREE.Vector3(17.5,18,21):new THREE.Vector3(100,130,160));}if(mode==='walk'||mode==='replay'){let p=this.geo?.walk?.[0]||[0,0,0];this.camera.position.set(p[0],2,p[2]);this.camera.lookAt(p[0],2,p[2]+1);this.canvas.focus();} }
 setAtlasMode(mode){this.atlasMode=mode;if(this.groundPoints)this.groundPoints.visible=mode!=='perception';if(this.axisGroup)this.axisGroup.visible=mode==='perception';if(this.axisLabels)this.axisLabels.hidden=mode!=='perception';this.districtGroups.forEach((group,category)=>{group.userData.targetAngle=mode==='fold'?(Array.from(this.districtGroups.keys()).indexOf(category)%2?-.28:.28):0;group.userData.panel.visible=mode!=='perception';group.children.forEach(o=>{if(o.isLineSegments)o.visible=mode!=='perception';});group.userData.panel.material.color.setHex(mode==='raster'?0xf0f3ff:0xffffff);});let bins=new Map();for(const mesh of [...this.objects].sort((a,b)=>a.userData.node.id.localeCompare(b.userData.node.id))){let n=mesh.userData.node,d=n.dimensions,group=mesh.userData.group;mesh.visible=mode!=='perception'||!!d;if(mode==='perception'&&d){let key=Math.round(d.scale*2)+','+Math.round(d.sensory*2),count=bins.get(key)||0;bins.set(key,count+1);let ring=Math.ceil(Math.sqrt(count)),angle=count*2.399963;mesh.position.set(d.scale*2-(group?.position.x||0)+Math.cos(angle)*ring*.3,d.sensory*1.3,(100-d.temporal)*2-(group?.position.z||0)+Math.sin(angle)*ring*.3);mesh.material.color.setHex(n.id===this.opts.selected?0xf6d300:(d.social>=50?0x007dd9:0x002fa7));}else{mesh.position.copy(mesh.userData.home);mesh.material.color.setHex(n.id===this.opts.selected?0xf6d300:(n.interests?0x002fa7:0x999999));}let size=mode==='perception'&&d?.temporal!=null?.65+d.temporal/100:mode==='raster'?.42:1;mesh.scale.set(size,1,size*(mode==='perception'&&d?.social!=null?.65+d.social/200:1));}if(mode==='perception'){
   this.mode='orbit';
   for(const group of this.districtGroups.values())group.rotation.x=0;
   this.world.updateMatrixWorld(true);
   this.perceptionPoints=this.objects.filter(mesh=>mesh.visible).map(mesh=>mesh.getWorldPosition(new THREE.Vector3()));
   if(this.perceptionPoints.length){
    this.addPerceptionAxes();
    this.fitPerception();
   }
  }this.updateUrbanNetwork();if(this.urbanLines)this.urbanLines.visible=mode!=='perception';if(this.preferenceAgent)this.setPreferenceOverlay(this.preferenceAgent,this.preferenceThreshold);}
 fitPerception(){
  if(!this.perceptionPoints?.length)return;
  const width=this.canvas.clientWidth,height=this.canvas.clientHeight;
  if(!width||!height)return;
  const center=this.perceptionBounds.getCenter(new THREE.Vector3());
  const direction=(this.mode==='top'?new THREE.Vector3(0,1,.035):new THREE.Vector3(.85,.55,1)).normalize();
  const projected=new THREE.Vector3();
  this.camera.aspect=width/height;
  this.camera.updateProjectionMatrix();
  this.cameraMove=null;
  this.controls.target.copy(center);

  // Keep the plotted points inside 80% of the viewport at its current aspect ratio.
  let near=this.controls.minDistance,far=this.controls.maxDistance;
  for(let i=0;i<15;i++){
   const distance=(near+far)/2;
   this.camera.position.copy(center).addScaledVector(direction,distance);
   this.camera.lookAt(center);
   this.camera.updateMatrixWorld();
   const fits=this.perceptionPoints.every(point=>{
    projected.copy(point).project(this.camera);
    return Math.abs(projected.x)<=.8&&Math.abs(projected.y)<=.8&&projected.z>=-1&&projected.z<=1;
   });
   if(fits)far=distance;
   else near=distance;
  }
  this.camera.position.copy(center).addScaledVector(direction,far);
  this.controls.update();
 }
 addPerceptionAxes(){
  this.perceptionBounds=new THREE.Box3().setFromPoints(this.perceptionPoints);
  if(this.axisGroup)return;
  const {min,max}=this.perceptionBounds;
  const origin=new THREE.Vector3(min.x-3,min.y-3,min.z-3);
  this.axisGroup=new THREE.Group();
  this.world.add(this.axisGroup);
  this.axisLabels=document.createElement('div');
  this.axisLabels.className='perception-axis-labels';
  this.canvas.after(this.axisLabels);
  const axes=[
   ['X / Open / Enclosed',new THREE.Vector3(max.x+3,origin.y,origin.z)],
   ['Y / Stimulating / Quiet',new THREE.Vector3(origin.x,max.y+3,origin.z)],
   ['Z / Moving / Dwelling',new THREE.Vector3(origin.x,origin.y,max.z+3)],
  ];
  this.perceptionLabels=axes.map(([text,end])=>{
   const geometry=new THREE.BufferGeometry().setFromPoints([origin,end]);
   this.axisGroup.add(new THREE.Line(geometry,new THREE.LineBasicMaterial({color:0x002fa7,transparent:true,opacity:.65})));
   const label=document.createElement('span');
   label.textContent=text;
   this.axisLabels.append(label);
   return {label,end};
  });
 }
 positionPerceptionLabels(width,height){
  if(this.atlasMode!=='perception'||!this.perceptionLabels)return;
  this.camera.updateMatrixWorld();
  const point=new THREE.Vector3();
  for(const {label,end} of this.perceptionLabels){
   point.copy(end).project(this.camera);
   const x=(point.x+1)*width/2;
   const y=(1-point.y)*height/2;
   label.style.left=Math.max(6,Math.min(width-label.offsetWidth-6,x-label.offsetWidth/2))+'px';
   label.style.top=Math.max(54,Math.min(height-label.offsetHeight-32,y-label.offsetHeight-5))+'px';
  }
 }
 setUrbanNetwork(nodes){this.urbanGraph=buildUrbanGraph(nodes);this.urbanMeshes=new Map(this.objects.filter(o=>o.userData.node).map(o=>[o.userData.node.id,o]));let edges=[];for(const [id,links] of Object.entries(this.urbanGraph))for(const e of links)if(id<e.id)edges.push([id,e.id]);this.urbanEdges=edges;let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(edges.length*6),3));this.urbanLines=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x002fa7,transparent:true,opacity:.18,depthWrite:false}));this.world.add(this.urbanLines);this.updateUrbanNetwork();}
 updateUrbanNetwork(){if(!this.urbanLines)return;let arr=this.urbanLines.geometry.attributes.position;this.world.updateMatrixWorld(true);this.urbanEdges.forEach(([a,b],i)=>{let x=this.urbanMeshes.get(a),y=this.urbanMeshes.get(b),p=new THREE.Vector3(),q=new THREE.Vector3();if(x&&y){x.getWorldPosition(p);y.getWorldPosition(q);}arr.setXYZ(i*2,p.x,p.y,p.z);arr.setXYZ(i*2+1,q.x,q.y,q.z);});arr.needsUpdate=true;this.urbanLines.geometry.computeBoundingSphere();}
 setPreferenceOverlay(agent,threshold=65){
  this.preferenceAgent=agent;
  this.preferenceThreshold=threshold;
  const colors={naturalist:0x007052,observer:0x762da3,wanderer:0xb44912,explorer:0x007aae};
  const ranked=agent?this.objects
   .filter(mesh=>mesh.userData.node.interests&&mesh.userData.node.dimensions)
   .map(mesh=>({node:mesh.userData.node,score:score(agent,mesh.userData.node)}))
   .sort((a,b)=>b.score-a.score||a.node.id.localeCompare(b.node.id)):[];
  this.preferenceScores=new Map(ranked.map(result=>[result.node.id,result.score]));
  this.preferenceTop=new Set(ranked.slice(0,6).map(result=>result.node.id));
  this.preferenceBandScore=ranked[Math.ceil(ranked.length*.10)-1]?.score;
  this.preferenceColor=colors[agent?.id];
  this.updateAtlasColors();
  return {top:ranked.slice(0,6),count:ranked.filter(result=>result.score>=threshold).length,color:this.preferenceColor};
 }
 updateAtlasColors(){
  const accent=new THREE.Color(this.preferenceColor??0x002fa7);
  const muted=new THREE.Color(0xd7dfea);
  for(const mesh of this.objects){
   const node=mesh.userData.node;
   const selected=node.id===this.opts.selected;
   const top=this.preferenceTop?.has(node.id);
   const fit=this.preferenceScores?.get(node.id);
   const passes=fit>=this.preferenceThreshold;
   const nearTop=fit>=this.preferenceBandScore;
   const overlay=this.preferenceAgent;
   const base=this.atlasMode==='perception'&&node.dimensions?.social>=50?0x007dd9:node.interests?0x002fa7:0x999999;
   mesh.material.color.setHex(selected?0xf6d300:base);
   if(overlay&&!selected){
    mesh.material.color.copy(muted).lerp(accent,top?1:passes?.75:nearTop?.50:0);
   }
   mesh.children[0].visible=!overlay;
  }
  if(this.urbanLines)this.urbanLines.material.opacity=this.atlasMode==='perception'?0:this.preferenceAgent?.035:.14;
 }
 frameNode(n){let mesh=this.objects.find(o=>o.userData.node?.id===n.id);if(!mesh)return;let point=new THREE.Vector3();mesh.getWorldPosition(point);let dir=this.camera.position.clone().sub(this.controls.target).normalize();this.cameraMove={target:point,position:point.clone().addScaledVector(dir,this.books?17:35)};}
 highlightJourneyPoint(id){
  const mesh=this.objects.find(o=>o.userData.node?.id===id);
  if(!mesh)return;
  if(!this.pointHighlight){
   const ring=new THREE.Mesh(new THREE.RingGeometry(.65,1,40),new THREE.MeshBasicMaterial({color:0xf6ba00,side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false}));
   ring.renderOrder=28;this.world.add(ring);this.pointHighlight=ring;
  }
  this.pointHighlight.position.copy(mesh.getWorldPosition(new THREE.Vector3()));
  this.pointHighlight.visible=true;
  this.highlightStarted=performance.now();
 }
 setSelected(id){this.opts.selected=id;this.updateAtlasColors();}
 setJourney(j,analytical=false){
  this.journey=j;
  this.routeLines=[];
  this.journeyMarkers=[];
  this.walkers=[];
  this.traceStarted=performance.now();
  this.world.background.set('#f7f9fd');
  if(this.groundPoints)this.groundPoints.visible=false;
  for(const mesh of this.objects){
   mesh.material.color.setHex(0xb0bdd2);
   mesh.children[0].visible=false;
  }
  if(this.urbanLines){
   this.urbanLines.material.color.setHex(0xadbcd3);
   this.urbanLines.material.opacity=.19;
  }
  const by=new Map(this.nodes.map(node=>[node.id,node]));
  const graph=this.urbanGraph||buildUrbanGraph(this.nodes);
  const position=id=>{
   const node=by.get(id);
   return node&&new THREE.Vector3(node.pos[0],.8,node.pos[2]);
  };
  const itinerary=j.initialItineraries?.you;
  const groups=new Map([[j.start,['Start']]]);
  const addStop=(id,label)=>{
   if(!groups.has(id))groups.set(id,[]);
   if(!groups.get(id).includes(label))groups.get(id).push(label);
  };
  if(!j.round&&itinerary)itinerary.stops.forEach((id,i)=>addStop(id,'S'+(i+1)));
  for(const step of j.steps)for(const id of Object.values(step.chosen))addStop(id,'S'+step.round);
  for(const [id,labels] of groups){
   const point=position(id);
   if(!point)continue;
   const label=this.journeyMarker('stop','#173b7c',labels.join(' / '));
   label.position.copy(point).add(new THREE.Vector3(0,2.8,0));
   label.center.set(.5,-.85);
  }
  j.agents.forEach((agent,index)=>{
   const color=JOURNEY_COLORS[agent.id]||'#28469c';
   const path=j.paths[agent.id]||[];
   const lane=index-(j.agents.length-1)/2;
   if(!j.round){
    for(const leg of j.initialItineraries?.[agent.id]?.legs||[]){
     const points=leg.path.map(position).filter(Boolean);
     if(points.length<2)continue;
     const geometry=new LineGeometry();
     geometry.setPositions(points.flatMap(point=>[point.x,point.y+index*.24,point.z]));
     const material=new LineMaterial({color,linewidth:1.8,dashed:true,dashSize:2,gapSize:1,transparent:true,opacity:.71,depthTest:false});
     const line=new Line2(geometry,material);
     line.computeLineDistances();
     line.renderOrder=5+index;
     this.world.add(line);
     this.routeLines.push({line,id:agent.id});
    }
   }
   let animation=null;
   for(let leg=1;leg<path.length;leg++){
    const step=j.steps[leg-1];
    const ids=step?.evidence?.[agent.id]?.path?.length?step.evidence[agent.id].path:shortestPath(graph,path[leg-1],path[leg]).path;
    const points=ids.map(position).filter(Boolean);
    if(points.length<2)continue;
    const curve=new THREE.CurvePath();
    const nodes=analytical?points:points.map((point,i)=>{
     const direction=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]);
     const side=new THREE.Vector3(-direction.z,0,direction.x).normalize();
     return point.clone().addScaledVector(side,lane*3.2).setY(1+Math.sin(i*1.7)*.65+index*.28);
    });
    if(analytical)for(let i=1;i<nodes.length;i++)curve.add(new THREE.LineCurve3(nodes[i-1],nodes[i]));
    const route=analytical?curve:new THREE.CatmullRomCurve3(nodes);
    if(!route.getLength())continue;
    const samples=route.getSpacedPoints(Math.max(36,points.length*4));
    const geometry=new LineGeometry();
    geometry.setPositions(samples.flatMap(point=>point.toArray()));
    const current=leg===path.length-1;
    const material=new LineMaterial({color,linewidth:current?4:2.4,transparent:!current,opacity:current?1:.74,depthTest:false});
    const line=new Line2(geometry,material);
    line.renderOrder=5+index;
    this.world.add(line);
     this.routeLines.push({line,id:agent.id});
    if(current){
     const marks=Math.min(12,Math.max(3,Math.floor(route.getLength()/5)));
     const footprints=Array.from({length:marks},(_,i)=>{
      const mark=this.journeyMarker('footprint',color);
      mark.position.copy(route.getPointAt((i+1)/(marks+1))).setY(1.05);
      mark.center.x=.5-lane*.34;
      mark.visible=false;
      return mark;
     });
     animation={route,footprints};
    }
   }
   const pawn=this.journeyMarker('pawn',color);
   pawn.position.copy(position(j.current[agent.id])||new THREE.Vector3());
   pawn.center.x=.5-lane*.72;
   this.walkers.push({pawn,animation,index});
  });
  const mapBounds=new THREE.Box3().setFromPoints(this.nodes.map(node=>new THREE.Vector3(node.pos[0],0,node.pos[2])));
  this.journeyMapBounds=mapBounds;
  const center=mapBounds.getCenter(new THREE.Vector3());
  const span=mapBounds.getSize(new THREE.Vector3());
  const distance=Math.max(80,Math.max(span.x,span.z)*1.20);
  this.controls.target.copy(center);
  this.camera.position.copy(center).addScaledVector(new THREE.Vector3(.51,.83,.56).normalize(),distance);
 }
 focusJourneyRoute(id){
  for(const {line,id:owner} of this.routeLines||[]){
   const focused=owner===id;
   line.material.transparent=true;
   line.material.opacity=focused?1:.38;
   line.material.linewidth=focused?4.5:1.65;
   line.renderOrder=focused?18:6;
  }
 }
 journeyMarker(kind,color,text=''){
  const canvas=document.createElement('canvas');
  canvas.width=kind==='stop'?Math.max(95,text.length*20):96;
  canvas.height=kind==='stop'?52:96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=color;
  ctx.strokeStyle='#fff';
  ctx.lineWidth=5;
  if(kind==='stop'){
   ctx.beginPath();ctx.roundRect(2,3,canvas.width-4,46,12);ctx.fill();
   ctx.fillStyle='#fff';ctx.font='bold 29px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(text,canvas.width/2,26,canvas.width-12);
  }else if(kind==='pawn'){
   ctx.beginPath();ctx.arc(48,22,15,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.beginPath();ctx.moveTo(48,39);ctx.lineTo(77,76);ctx.quadraticCurveTo(78,83,69,83);
   ctx.lineTo(27,83);ctx.quadraticCurveTo(18,83,19,76);ctx.closePath();ctx.fill();ctx.stroke();
  }else{
   ctx.globalAlpha=.72;
   ctx.beginPath();ctx.ellipse(33,57,10,22,-.25,0,Math.PI*2);ctx.ellipse(62,33,10,22,.25,0,Math.PI*2);ctx.fill();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false,depthWrite:false,sizeAttenuation:false}));
  sprite.renderOrder=kind==='stop'?24:kind==='pawn'?22:20;
  this.world.add(sprite);
  this.journeyMarkers.push({kind,sprite,texture,pixels:kind==='pawn'?40:kind==='stop'?24:17,ratio:canvas.width/canvas.height});
  return sprite;
 }
 animateJourney(height){
  if(!this.walkers)return;
  const elapsed=performance.now()-this.traceStarted;
  const motion=Math.min(1,elapsed/1250);
  for(const {pawn,animation,index} of this.walkers){
   if(animation){
    pawn.position.copy(animation.route.getPointAt(motion));
    animation.footprints.forEach((mark,i)=>{mark.visible=motion>=(i+1)/(animation.footprints.length+1);});
   }
   if(!animation)pawn.position.y=.8;
   pawn.position.y=4.5+(motion<1?Math.abs(Math.sin(elapsed*.019+index))*.72:0);

  }
  const units=2*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))/height;
  const labels=[];
  const screen=new THREE.Vector3();
  this.camera.updateMatrixWorld();
  for(const {kind,sprite,pixels,ratio} of this.journeyMarkers){
   sprite.scale.set(pixels*ratio*units,pixels*units,1);
   if(kind!=='stop')continue;
   screen.copy(sprite.position).project(this.camera);
   const width=pixels*ratio;
   const x=(screen.x+1)*this.viewportWidth/2-width/2;
   const y=(1-screen.y)*height/2;
   const left=Math.max(4,Math.min(this.viewportWidth-width-4,x));
   let top=Math.max(42,y-2*pixels);
   while(labels.some(other=>left<other.left+other.width+4&&left+width+4>other.left&&Math.abs(top-other.top)<pixels+3))top+=pixels+3;
   sprite.center.set(.5+(x-left)/width,1+(top-y)/pixels);
   labels.push({left,top,width});
  }
 }
 setPhotographs(j,nodes){
  let by=Object.fromEntries(nodes.map(n=>[n.id,n])),ids=[...new Set(j.agents.flatMap(a=>j.paths[a.id]||[]))];this.photoTextures=[];this.photoPlanes=[];
  ids.forEach((id,i)=>{let n=by[id];if(!n?.thumb)return;let related=nodes.filter(x=>x.location===n.location&&x.id!==n.id&&x.thumb&&x.pca&&n.pca).sort((a,b)=>Math.hypot(...a.pca.map((v,k)=>v-n.pca[k]))-Math.hypot(...b.pca.map((v,k)=>v-n.pca[k]))||a.id.localeCompare(b.id)).slice(0,2);[n,...related].forEach((photo,layer)=>{let aspect=photo.width&&photo.height?photo.width/photo.height:1,maxW=layer===0?8:5,maxH=layer===0?5:3.3,w=Math.min(maxW,maxH*aspect),h=Math.min(maxH,maxW/aspect);let material=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});let plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);plane.position.set(n.pos[0]*.65+(layer-1)*3,2.5+h/2+layer*.45,n.pos[2]*.65-layer*2.2);plane.rotation.y=(layer-1)*.18;plane.userData.node=photo;plane.userData.draggable=true;plane.scale.setScalar(.01);plane.userData.intro=performance.now()+layer*110;plane.userData.original={position:plane.position.clone(),rotation:plane.rotation.clone()};this.world.add(plane);this.objects.push(plane);this.photoPlanes.push(plane);let edge=new THREE.LineSegments(new THREE.EdgesGeometry(plane.geometry),new THREE.LineBasicMaterial({color:0x002fa7}));plane.add(edge);new THREE.TextureLoader().load(photo.thumb,t=>{t.colorSpace=THREE.SRGBColorSpace;this.photoTextures.push(t);material.map=t;material.needsUpdate=true;});});});let latest=by[(j.paths[j.agents[0]?.id]||[]).at(-1)];if(latest)this.frameNode(latest);
 }
 setMemoryShell(j,nodes,reviews=[],options={}){
  const by=new Map(nodes.map(node=>[node.id,node]));
  this.photoTextures=[];
  this.photoPlanes=[];
  this.chapters=new Map();
  this.books=[];this.paperGroups=[];this.canvas.parentElement.classList.add("paper-stage");
  this.spaceWaypoints=new Map(j.agents.map(agent=>[agent.id,[]]));
  const variant=options.variant??0;
  this.routeColors=options.colors||{};this.planFlow(j,by,variant);
  const palette=new THREE.Color(['#a8c4e8','#9bb9df','#a9c9ec','#91b6e1'][variant%4]);
  this.world.background=null;
  this.renderer.setClearColor(palette,.13);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(220,220),new THREE.MeshStandardMaterial({color:palette,roughness:1,transparent:true,opacity:.26}));
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-.14;
  floor.receiveShadow=true;
  this.world.add(floor);
  this.renderer.shadowMap.enabled=true;
  const light=this.world.children.find(child=>child.isDirectionalLight);
  light.position.set(-15,28,14);
  light.intensity=2.6;
  light.castShadow=true;
  light.shadow.camera.left=light.shadow.camera.bottom=-20;
  light.shadow.camera.right=light.shadow.camera.top=20;
  light.shadow.camera.far=80;
  light.shadow.mapSize.set(1024,1024);
  light.shadow.normalBias=.06;
  this.world.children.find(child=>child.isHemisphereLight).intensity=1.3;
  const loader=new THREE.TextureLoader();
  const textures=new Map();
  const occurrences=[{round:0,chosen:Object.fromEntries(j.agents.map(agent=>[agent.id,j.start]))},...j.steps];
  const paletteSource=Object.values(j.steps[0]?.chosen||{})[0]||j.start;
  for(const step of occurrences){
   const grouped=new Map();
   for(const [agent,id] of Object.entries(step.chosen)){
    if(!grouped.has(id))grouped.set(id,[]);
    grouped.get(id).push(agent);
   }
   const round=step.round;
   const disagreement=step.conflict||step.initialDisagreement;

   for(const [id,agents] of grouped){
    const node=by.get(id);
    if(!node?.thumb)continue;
    const position=this.flow[round].get(id);
    const incoming=position.clone().sub(this.flow[round-1]?.get(step.old?.[agents[0]])||position);
    const rotation=-Math.atan2(incoming.z,incoming.x)*.65+(disagreement?.14:0);
    const view=new THREE.Vector3(Math.sin(rotation),0,Math.cos(rotation));

    const group=new THREE.Group();
    group.position.copy(position);
    group.rotation.y=rotation;
    this.world.add(group);
    this.paperGroups.push(group);
    const chapter=String(round);
    if(!this.chapters.has(chapter))this.chapters.set(chapter,[]);
    this.chapters.get(chapter).push(group);
    for(const id of agents)this.spaceWaypoints.get(id)?.push({position:position.clone(),radial:view.clone()});
    const fits=agents.map(id=>step.fits?.[id]??50);
    const fit=fits.reduce((sum,value)=>sum+value,0)/fits.length/100;
    const spread=(Math.max(...fits)-Math.min(...fits))/100;
    const dwell=Math.max(0,...agents.map(id=>step.durations?.[id]||0));
    const enclosed=(node.dimensions?.scale??50)/100;
    const family=(round+2*variant+Math.floor(fit*3)+Number(enclosed>.58)+Number(disagreement))%7;
    const width=4.2+dwell*.045+fit*1.1;
    const height=2.1+Math.min(2.2,dwell*.045)+enclosed*.7+spread*4+(disagreement?1:0);
    const layers=1+Number(dwell>17)+Number(agents.length>2)+Number(reviews.some(r=>r.node_id===id));
    let texture=textures.get(id);
    if(!texture){
     texture=loader.load(node.thumb,loaded=>{
      if(this.destroyed)return;
      loaded.colorSpace=THREE.SRGBColorSpace;
      loaded.needsUpdate=true;
      for(const book of this.books)if(book.node===node)this.pastePrint(book.page,loaded.image);
      loaded.image=this.printPhoto(loaded.image);
      for(const strip of this.strips)if(strip.destination===id){
       strip.veil.material.map=loaded;strip.veil.material.color.lerp(new THREE.Color(0xffffff),.67);
       strip.veil.material.opacity+=.18;strip.veil.material.needsUpdate=true;
      }
      if(id!==paletteSource)return;
      const swatch=document.createElement('canvas');
      swatch.width=swatch.height=16;
      const ctx=swatch.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(loaded.image,0,0,16,16);
      const pixels=ctx.getImageData(0,0,16,16).data;
      const rgb=[0,0,0];
      for(let i=0;i<pixels.length;i+=4)for(let k=0;k<3;k++)rgb[k]+=pixels[i+k]/256;
      const photoColor=new THREE.Color().setRGB(...rgb.map(value=>value/255),THREE.SRGBColorSpace);
      const lightness=photoColor.getHSL({h:0,s:0,l:0}).l;
      const stage=palette.clone().offsetHSL(0,0,(lightness-.5)*.13);
      this.renderer.setClearColor(stage,.13);
      floor.material.color.copy(stage);
     });
     textures.set(id,texture);
     this.photoTextures.push(texture);
    }
    for(let layer=0;layer<layers;layer++){
     const geometry=this.foldedSheet({family,width,height,fit,spread,enclosed,layer,disagreement,intervention:options.intervention});
     const front=new THREE.MeshStandardMaterial({map:texture,color:0xffffff,side:THREE.DoubleSide,roughness:.96});
     const mesh=new THREE.Mesh(geometry,front);
     mesh.position.set(layer*(family===3?.32:.22),layer*(family===3?.47:.11),-layer*(family===4?.95:.48));
     mesh.rotation.y=(layer-(layers-1)/2)*(disagreement?.19:.1);
     mesh.castShadow=true;
     mesh.receiveShadow=true;
     front.transparent=true;front.opacity=layer===0?.93:.42;front.depthWrite=layer===0;
     mesh.userData.printOpacity=front.opacity;
     mesh.userData={node,architecture:true,printOpacity:front.opacity,original:{position:mesh.position.clone(),rotation:mesh.rotation.clone()}};
     group.add(mesh);
     this.objects.push(mesh);
     this.photoPlanes.push(mesh);
     
     const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry,17),new THREE.LineBasicMaterial({color:0x193b72,transparent:true,opacity:.78}));
     mesh.add(edges);edges.material.opacity=.35;
    }
    this.sceneCutouts(group,texture,width,height,family,node);
    this.mountBook(group,round,node,width,height,options.paper);
    const joined=new Set(agents.map(a=>step.old?.[a])).size>1;
    const mark=this.paperTexture(k=>{
     k.font='bold 41px sans-serif';k.fillStyle='#132f61';
     const title=(round?'S'+round:'Start')+(joined?' / Meet':'')+(grouped.size>1?' / Apart':'')+(disagreement?' / Tension':'');
     k.textAlign='center';k.fillText(title,256,50,490);
     k.lineWidth=9;k.strokeStyle=joined?'#008977':disagreement?'#e9af00':'#5574a0';
     k.beginPath();k.moveTo(210,67);k.quadraticCurveTo(256,61,302,66);k.stroke();
    },512,86);
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:mark,depthTest:false,depthWrite:false}));
    label.scale.set(8,1.34,1);label.position.set(0,.2,2.55);label.renderOrder=10;group.add(label);
   }
  }
  this.setGuideTraveller(j.agents[0].id);
  this.setMode('orbit');
  this.fitFlow(!this.books.some(b=>b.state.open),true);
 }
 // Time runs along x. The recorded street bends displace the paper across z.
 planFlow(j,by,variant){
  this.flow=[];this.strips=[];this.washes=[];this.phase=0;this.focusRound=null;
  const V=THREE.Vector3,mean=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length);
  let x=0,z=0,prev=new Map(j.agents.map(a=>[a.id,new V()]));
  this.flow.push(new Map([[j.start,new V()]]));
  const pigment=this.paperTexture(k=>{
   let g=k.createRadialGradient(252,190,2,252,190,201);
   g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');
   k.fillStyle=g;k.fillRect(0,0,512,384);
  });
  for(const [index,step] of j.steps.entries()){
   const ids=[...new Set(Object.values(step.chosen))],agents=j.agents;
   const legs=agents.map(a=>step.evidence?.[a.id]||{});
   const dispute=!!(step.conflict||step.initialDisagreement);
   const dissent=new Set(Object.values(step.preferred||{})).size;
   const distance=mean(legs.map(l=>l.distance||0)),pause=mean(Object.values(step.durations||{}));
   const bend=mean(agents.map(a=>{
    const p=by.get(step.old?.[a.id])?.pos,q=by.get(step.chosen[a.id])?.pos;
    return p&&q?Math.atan2(q[2]-p[2],Math.abs(q[0]-p[0])+1):0;
   }));
   x+=5.7+Math.min(5,Math.log1p(distance))+.035*pause;
   const drift=mean(agents.map(a=>{
    const desired=by.get(step.preferred?.[a.id])?.pos,chosen=by.get(step.chosen[a.id])?.pos;
    return desired&&chosen?Math.tanh((desired[2]-chosen[2]+.35*(desired[0]-chosen[0]))/22):0;
   }));
   z=z*.5+bend*8+drift*6+Math.sin((index+1)*1.38+variant*.8)*(3+variant*.85);
   const destinations=new Map();
   const members=id=>agents.filter(a=>step.chosen[a.id]===id);
   ids.sort((a,b)=>mean(members(a).map(m=>prev.get(m.id).z))-mean(members(b).map(m=>prev.get(m.id).z)));
   ids.forEach((id,i)=>destinations.set(id,new V(x,0,z+(i-(ids.length-1)/2)*(7.2+Math.min(3,distance*.018)))));
   this.flow.push(destinations);
   agents.forEach((a,i)=>{
    const end=destinations.get(step.chosen[a.id]),start=prev.get(a.id);
    const raw=(legs[i].path||[]).map(id=>by.get(id)?.pos).filter(Boolean);
    const lane=i-(agents.length-1)/2,fit=(step.fits?.[a.id]??50)/100;
    const conceded=step.preferred?.[a.id]!=null&&step.preferred[a.id]!==step.chosen[a.id];
    const meeting=new Set(members(step.chosen[a.id]).map(m=>step.old?.[m.id])).size>1;
    const wish=by.get(step.preferred?.[a.id])?.pos,actual=by.get(step.chosen[a.id])?.pos;
    const pull=wish&&actual?Math.tanh((wish[2]-actual[2]+.45*(wish[0]-actual[0]))/18):0;
    const reach=wish&&actual?Math.tanh(Math.hypot(wish[0]-actual[0],wish[2]-actual[2])/34):0;
    const linger=Math.min(1,(step.durations?.[a.id]||0)/32);
    const points=[],N=64;
    for(let n=0;n<=N;n++){
     const t=n/N,s=t*t*(3-2*t),wave=Math.sin(Math.PI*t);
     let deviation=0;
     if(raw.length>1){
      const f=t*(raw.length-1),k=Math.floor(f),u=raw[k],v=raw[Math.min(k+1,raw.length-1)],p=raw[0],q=raw.at(-1);
      const dx=q[0]-p[0],dz=q[2]-p[2];
      deviation=Math.tanh(((u[2]+(v[2]-u[2])*(f-k)-p[2])*dx-(u[0]+(v[0]-u[0])*(f-k)-p[0])*dz)/(1+Math.hypot(dx,dz)*10));
     }
     const swell=wave*(1+(t-.5)*1.35*(linger-.5+pull));
     const depth=lane*(.23+wave*(dispute?.36+dissent*.16:.12))+wave*deviation*3.5+pull*swell*5.4;
     const y=.15+swell*(.48+fit+linger*2+(conceded?1+reach*3.4:0)+.22*lane)+(meeting?2.4*s*wave:0);
     points.push(new V(start.x+(end.x-start.x)*t,y,start.z+(end.z-start.z)*s+depth));
    }
    const color=this.routeColors?.[a.id]||a.color||a.colour||['#1736a1','#ab6038','#007b79','#6947a0'][i%4];
    const verts=[],uv=[],idx=[],heights=[];
    points.forEach((p,n)=>{
     const t=n/N,wave=Math.sin(Math.PI*t),width=.44+fit*.54+wave*(.45+pause*.025)+(meeting?t*t*1.6:0);
     for(const side of [-1,1]){
      verts.push(p.x,.035,p.z+side*width*.5);
      heights.push(p.y+side*wave*(.55+linger+reach*1.45+Math.sin(t*6+i)*.55));uv.push(t,(side+1)/2);
     }
     if(n){let k=n*2;idx.push(k-2,k-1,k,k,k-1,k+1);}
    });
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    const veil=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:meeting?0x6bbba7:color,side:THREE.DoubleSide,transparent:true,opacity:conceded?.17:.29,depthWrite:false}));
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity:.98}));
    veil.frustumCulled=line.frustumCulled=false;this.world.add(veil,line);this.strips.push({geo,heights,line,points,index,agent:a.id,veil,origin:step.old?.[a.id],destination:step.chosen[a.id]});
   });
   for(const [id,p] of destinations){
    const joined=new Set(members(id).map(a=>step.old?.[a.id])).size>1;
    const quiet=(by.get(id)?.dimensions?.sensory??50)/100;
    for(let k=0;k<4;k++){
     const fog=new THREE.Sprite(new THREE.SpriteMaterial({map:pigment,color:k%2?0xffffff:joined?0xa2e2d7:dispute?0xc0bbef:0x93c6ea,transparent:true,depthWrite:false}));
     fog.position.copy(p);fog.position.x+=Math.sin(k*4)*3;fog.position.z+=k-1.5;
     fog.scale.set(13+quiet*7,5+quiet*5,1);this.world.add(fog);
     this.washes.push({fog,index,k,quiet,x:fog.position.x});
    }
   }
   prev=new Map(agents.map(a=>[a.id,destinations.get(step.chosen[a.id])]));
  }
  this.flowBounds=new THREE.Box3().setFromPoints(this.flow.flatMap(m=>[...m.values()]));
  this.flowBounds.expandByVector(new V(4,3,5));
  this.world.fog=new THREE.FogExp2(0xe4efff,.003);
 }
 fitFlow(flat=false,instant=false){
  const box=this.flowBounds.clone();
  if(this.focusRound!=null){
   box.setFromPoints([...this.flow[this.focusRound].values()]);box.expandByVector(new THREE.Vector3(6,3,5));
  }
  const size=box.getSize(new THREE.Vector3()),target=box.getCenter(new THREE.Vector3());
  target.y=flat?0:1.2;
  const aspect=this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight);
  const d=1.29*Math.max(size.x/aspect,size.z+4)+size.z*.19;
  const position=target.clone().addScaledVector(new THREE.Vector3(flat?0:-.24,flat?1:.86,flat?.035:1).normalize(),d);
  this.controls.maxDistance=Math.max(180,d*1.6);
  this.cameraMove={target,position};
  if(instant||this.paperInstant){this.controls.target.copy(target);this.camera.position.copy(position);this.controls.update();this.cameraMove=null;}
 }
 animateFlow(dt){
  this.phase+=this.paperInstant?0:dt;
  const levels=this.flow.map(()=>0),lift=new Map();for(const b of this.books){levels[b.round]=Math.max(levels[b.round],b.t);lift.set(b.round+"/"+b.node.id,b.t);}
  for(const strip of this.strips){
   const {geo,line,points,index,heights}=strip,amount=((lift.get(index+"/"+strip.origin)??levels[index])+(lift.get((index+1)+"/"+strip.destination)??levels[index+1]))/2;
   if(strip.last===amount)continue;
   strip.last=amount;
   const pos=geo.attributes.position,stroke=line.geometry.attributes.position;
   for(let i=0;i<pos.count;i++)pos.setY(i,.035+amount*heights[i]);
   points.forEach((p,i)=>stroke.setY(i,.065+amount*p.y));
   pos.needsUpdate=stroke.needsUpdate=true;
  }
  for(const {fog,index,k,quiet,x} of this.washes){
   fog.material.opacity=(.32+.18*quiet)*levels[index+1];
   fog.position.y=.35+k*.47+.18*Math.sin(this.phase*.38+k);
   fog.position.x=x+.58*Math.sin(this.phase*.23+k+index);
  }
 }
 sceneCutouts(group,texture,width,height,family,node){
  const collage=family===6||family===2;
  if(collage){
   const shapes=[
    [[-.95,.2],[-.2,0],[.5,.28],[.92,.85],[.1,1],[-.5,.65]],
    [[-.8,.1],[.4,.05],[.9,.6],[.47,1],[-.25,.82]],
   ];
   for(const [i,points] of shapes.entries()){
    const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x*width*.44,y*height*.65)));
    const geometry=new THREE.ShapeGeometry(shape);
    const uv=geometry.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)/width+.5,uv.getY(k)/height+.08);
    const panel=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,roughness:1,color:i?0xe1cdb4:0xffffff}));
    panel.position.set((i-.5)*width*.86,i*.48,1.1+i*.65);
    panel.rotation.y=i?.22:-.34;
    panel.userData={node,architecture:true,original:{position:panel.position.clone(),rotation:panel.rotation.clone()}};
    panel.castShadow=true;
    group.add(panel);
    this.objects.push(panel);
    this.photoPlanes.push(panel);
   }
  }
  if((node.interests?.nature??0)<53&&family!==6)return;
  const shape=new THREE.Shape();
  shape.moveTo(-.08,0);shape.lineTo(.08,0);shape.lineTo(.08,.75);shape.lineTo(.69,.75);
  shape.lineTo(.39,1.22);shape.lineTo(.53,1.22);shape.lineTo(0,2.05);shape.lineTo(-.55,1.22);
  shape.lineTo(-.37,1.22);shape.lineTo(-.69,.75);shape.lineTo(-.08,.75);shape.closePath();
  const geometry=new THREE.ShapeGeometry(shape);
  const material=new THREE.MeshStandardMaterial({color:0x3b5d4e,side:THREE.DoubleSide,roughness:1});
  for(let i=0;i<3;i++){
   const tree=new THREE.Mesh(geometry,material);
   tree.position.set((i-1)*width*.44,0,1.55+(i%2)*.75);
   tree.rotation.y=(i-1)*.35;
   tree.scale.setScalar(.77+i*.13);
   tree.castShadow=true;
   group.add(tree);
  }
 }

 // A warm print margin, broken ink contour and a little paper showing through the shadows.
 printPhoto(image){
  const c=document.createElement('canvas'),k=c.getContext('2d');
  c.width=640;c.height=640;
  k.fillStyle='#fff9e9';k.fillRect(0,0,640,640);
  k.filter='saturate(78%) contrast(106%)';k.drawImage(image,19,19,602,582);k.filter='none';
  const data=k.getImageData(19,19,602,582),d=data.data;
  for(let i=0;i<d.length;i+=4){
   const grain=((i*16807%101)/101-.5)*10;
   const edge=i+2410<d.length&&Math.abs(d[i+1]-d[i+2409])+Math.abs(d[i+1]-d[i+5])>96;
   for(let a=0;a<3;a++){
    const v=d[i+a],ink=edge?[25,48,88][a]:v*.68+Math.round(v/40)*12;
    d[i+a]=ink*.93+[255,244,220][a]*.07+grain;
   }
  }
  k.putImageData(data,19,19);k.strokeStyle='#183571';k.lineWidth=3;
  k.stroke(new Path2D('M9 24 L7 6 318 10 630 5 633 322 628 631 287 626 10 634 8 17 M16 596 L16 625 189 624 M475 14 L625 11 626 142'));
  k.globalCompositeOperation='destination-in';
  const wash=k.createLinearGradient(0,0,610,320);
  wash.addColorStop(0,'#0001');wash.addColorStop(.24,'#000b');wash.addColorStop(.56,'#000');wash.addColorStop(1,'#0007');
  k.fillStyle=wash;k.fillRect(0,0,640,640);
  return c;
 }
 paperTexture(draw,w=512,h=384){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.photoTextures.push(t);return t;
 }
 pastePrint(page,image){
  const k=page.image.getContext('2d'),scale=Math.min(247/image.width,212/image.height);
  const w=image.width*scale,h=image.height*scale;
  k.save();k.setLineDash([]);k.translate(267,186);k.rotate(-.09);
  k.fillStyle='#132d5630';k.fillRect(-w/2-3,-h/2-2,w+20,h+33);
  k.fillStyle='#fffdf5';k.fillRect(-w/2-10,-h/2-10,w+20,h+33);
  k.drawImage(image,-w/2,-h/2,w,h);
  k.strokeStyle='#173474';k.lineWidth=1.6;k.strokeRect(-w/2-10,-h/2-10,w+20,h+33);
  k.translate(0,-h/2-7);k.rotate(.18);k.fillStyle='#ffce45ce';
  k.fill(new Path2D('M-47 -12 L45 -12 41 -5 46 1 42 5 44 13 -47 13 -43 6 -48 1 -44 -5Z'));
  k.restore();
  k.globalCompositeOperation='destination-in';
  k.beginPath();for(let i=0;i<=100;i++){const a=i*Math.PI/50,r=1+.05*Math.sin(i*9)+.035*Math.sin(i*4);k.lineTo(267+Math.cos(a)*r*(w*.52+11),186+Math.sin(a)*r*(h*.52+19));}k.fill();page.needsUpdate=true;
 }
 mountBook(group,round,node,width,height,memory={}){
  const state=memory[round+'/'+node.id]??={open:false,clip:false};
  const pop=new THREE.Group();pop.add(...group.children.slice());group.add(pop);
  const page=this.paperTexture(()=>{},512,384);
  const leaf=new THREE.Mesh(new THREE.PlaneGeometry(width*1.55,6.1),new THREE.MeshBasicMaterial({map:page,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
  leaf.position.y=.16;leaf.rotation.x=-Math.PI/2;group.add(leaf);
  const book={state,pop,leaf,node,page,round,t:+state.open,clips:[]};this.books.push(book);
  leaf.userData.paperAction=()=>{if(!state.clip){state.open=!state.open;book.delay=0;this.fitFlow(!this.books.some(b=>b.state.open));}this.onPaper?.();};this.objects.push(leaf);
  const hinge=group,W=width,D=.45,ink='#153b93';
  for(const attached of [false,true]){
   const map=this.paperTexture(k=>{
    k.lineCap=k.lineJoin='round';
    if(attached){k.fillStyle='#ffda32';k.beginPath();k.arc(64,66,53,0,7);k.fill();}
    const wire=new Path2D('M80 45 L59 91 Q48 109 34 97 Q24 89 32 74 L60 20 Q71 2 88 13 Q105 22 95 42 L68 99 Q51 128 26 109');
    k.strokeStyle='#fffdf4';k.lineWidth=16;k.stroke(wire);k.strokeStyle=ink;k.lineWidth=7;k.stroke(wire);
    k.lineWidth=3;k.stroke(new Path2D('M21 26 l10 8 M36 12 l4 12 M10 45 l14 1'));
   },128,128);
   const pin=new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,depthTest:false}));
   pin.scale.set(.94,.94,1);pin.position.set(W*.29,.27,1.1);pin.renderOrder=11;
   pin.userData.paperAction=()=>{state.clip=!state.clip;this.onPaper?.();};
   hinge.add(pin);book.clips.push(pin);this.objects.unshift(pin);
  }
  this.turnPages(0);
 }
 turnPages(dt){
  const speed=this.paperInstant??=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const b of this.books){
   const target=+b.state.open;
   if(!speed&&b.delay>0){b.delay-=dt;continue;}
   b.t=speed?target:b.t+Math.sign(target-b.t)*Math.min(Math.abs(target-b.t),dt*.94);
   const ease=t=>t*t*(3-2*t);
   const lift=ease(b.t);
   b.leaf.rotation.x=-Math.PI/2+lift*.52;
   b.leaf.position.y=.16+lift*.94;b.leaf.material.opacity=1-lift*.84;
   b.clips.forEach(pin=>pin.position.y=.28+lift*2.3);
   b.pop.visible=lift>.012;b.pop.scale.set(.72+.65*lift,.008+.992*lift,.52+.48*lift);
   b.pop.rotation.x=-1.15*(1-lift);
   b.clips.forEach((pin,i)=>pin.visible=i===+b.state.clip);
  }
 }
 foldedSheet({family,width,height,fit,spread,enclosed,layer,disagreement,intervention}){
  const cols=family===1||family===5?12:8,rows=5,vertices=[],uv=[],indices=[];
  const amplitude=.24+(1-fit)*.42+spread*.9+(disagreement?.32:0);
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const u=x/cols,v=y/rows,span=(u-.5)*width;
   const crease=(x%2?1:-1)*amplitude;
   const theta=(u-.5)*(1.35+enclosed*1.65);
   let px=span,py=v*height,pz=crease;
   if(family===0){pz+=Math.abs(span)*.33;py+=Math.sin(u*Math.PI)*(.4+layer*.1)*v;}
   if(family===1){const radius=width/(1.7+enclosed);px=Math.sin(theta)*radius;pz+=radius*(Math.cos(theta)-1);py+=Math.sin(u*Math.PI*2)*.5*v;}
   if(family===2){pz+=v*(1.6+enclosed)*Math.sin(u*Math.PI);py+=v*(Math.sin(x*7+layer*2)*.75+.28);px+=(v-.5)*Math.sin(x*2.6)*.38;}
   if(family===3){
    const outline=[[-.5,.35],[-.5,-.32],[.5,-.32],[.5,.35],[.15,.35]];
    const i=Math.min(3,Math.floor(u*4)),t=u*4-i;
    px=THREE.MathUtils.lerp(outline[i][0],outline[i+1][0],t)*width;
    pz=THREE.MathUtils.lerp(outline[i][1],outline[i+1][1],t)*width;
    py=v*height*(.62+layer*.12);
   }
   if(family===4){px=span*1.26;pz=Math.abs(span)*.43+(layer%2?.27:-.27);py=v*height+v*Math.abs(span)*.14;}
   if(family===5){const ring=(u-.5)*(4.25+enclosed*.65);px=Math.sin(ring)*width*.49;pz=(Math.cos(ring)-.76)*width*.49;py=v*height*(.74+.16*Math.cos(ring)+layer*.12);}
   if(family===6){px=span*(1+v*.24);py+=v*Math.sin(x*1.95+layer)*.95;pz+=Math.sin(u*Math.PI)*(v-.4)*1.65;}
   vertices.push(px,py,pz);
   uv.push(u,v);
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const portal=layer===0&&y<(intervention?4:3)&&Math.abs(x+.5-cols/2)<(intervention?1.8:1);
   const torn=(family===2||family===6)&&y>=rows-2&&((x+layer*2)%5===0||((x+layer)%4===0&&y===rows-1));
   const voidPanel=family===3&&layer%2===1&&y>1&&x===2;
   if(portal||torn||voidPanel)continue;
   const i=y*(cols+1)+x;
   indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
 }
 setGuideTraveller(id){
  const waypoints=this.spaceWaypoints.get(id)||[];
  if(waypoints.length<2)return;
  for(const strip of this.strips)strip.line.material.opacity=strip.agent===id?1:.67;
  
  const trace=this.strips.filter(s=>s.agent===id).flatMap((s,i)=>s.points.slice(i?1:0));
  this.guideTarget=new THREE.CatmullRomCurve3(trace.map(p=>p.clone().setY(p.y*.45+1.3)));
  this.guideCamera=new THREE.CatmullRomCurve3(trace.map(p=>p.clone().add(new THREE.Vector3(-2,5.5,8))));
  this.guideDuration=(waypoints.length-1)*3700;
  this.guideStart=performance.now();
 }
 setChapter(id,frame=true){
  if(!this.chapters)return;
  this.focusRound=id?Number(id):null;
  if(frame)this.fitFlow(!this.books.some(b=>b.state.open));
 }
 setGeometry(g){this.geo=g;for(const f of g.faces){let v=f.v.flat(),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();let color;try{color=new THREE.Color(f.color.startsWith('rgba')?'#c9d3e5':f.color);}catch{color=new THREE.Color('#e4e3db');}let mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.9}));mesh.userData.architecture=true;this.world.add(mesh);}if(g.walk?.length){let p=g.walk[0];this.controls.target.set(p[0],0,p[2]);this.camera.position.set(p[0]+80,110,p[2]+110);}}
 tick(){let dt=Math.min(this.clock.getDelta(),.1),w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(w&&h){if(this.viewportWidth!==w||this.viewportHeight!==h){this.viewportWidth=w;this.viewportHeight=h;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.books&&this.controls.enabled)this.fitFlow(!this.books.some(b=>b.state.open));if(this.atlasMode==='perception')this.fitPerception();}if(this.mode==='walk'){let forward=new THREE.Vector3();this.camera.getWorldDirection(forward);forward.y=0;forward.normalize();let right=new THREE.Vector3().crossVectors(forward,this.camera.up).normalize();if(this.keys.has('w'))this.camera.position.addScaledVector(forward,dt*12);if(this.keys.has('s'))this.camera.position.addScaledVector(forward,-dt*12);if(this.keys.has('a'))this.camera.position.addScaledVector(right,-dt*12);if(this.keys.has('d'))this.camera.position.addScaledVector(right,dt*12);}if(this.mode==='replay'&&this.guideCamera){
 const progress=Math.min(1,(performance.now()-this.guideStart)/this.guideDuration);
 this.camera.position.copy(this.guideCamera.getPointAt(progress));
 this.camera.lookAt(this.guideTarget.getPointAt(progress));
}else if(this.mode==='replay'&&this.geo?.walk?.length>1){let path=this.geo.walk,t=(performance.now()*.00012)%(path.length-1),i=Math.floor(t),a=path[i],b=path[i+1],f=t-i;let eased=f*f*(3-2*f),desired=new THREE.Vector3(a[0]+(b[0]-a[0])*eased,2.2,a[2]+(b[2]-a[2])*eased);this.camera.position.lerp(desired,1-Math.exp(-dt*2.5));this.camera.lookAt(b[0],2.2,b[2]);}for(const plane of this.photoPlanes||[]){if(plane.userData.intro){let q=Math.max(.01,Math.min(1,(performance.now()-plane.userData.intro)/800));plane.scale.setScalar(1-Math.pow(1-q,3));if(q>=1)delete plane.userData.intro;}}if(this.animateMini)this.animateMini(dt);if(this.cameraMove&&this.controls.enabled){let q=1-Math.exp(-dt*3);this.controls.target.lerp(this.cameraMove.target,q);this.camera.position.lerp(this.cameraMove.position,q);if(this.camera.position.distanceTo(this.cameraMove.position)<.1)this.cameraMove=null;}if(this.opts.selected){let selected=this.objects.find(o=>o.userData.node?.id===this.opts.selected);if(selected){let pulse=1+.18*Math.sin(performance.now()*.004);selected.scale.setScalar(pulse);}}if(this.trajectoryLines){let q=Math.min(1,(performance.now()-this.traceStarted)/900);for(const t of this.trajectoryLines)t.line.geometry.setDrawRange(0,t.newest?Math.max(2,Math.floor(t.count*q)):t.count);}for(const group of this.districtGroups.values()){let target=group.userData.targetAngle||0;if(group.userData.label){let distance=this.camera.position.distanceTo(group.getWorldPosition(new THREE.Vector3()));group.userData.label.material.opacity=this.atlasMode==='perception'?0:Math.max(0,Math.min(.9,(180-distance)/85));}group.rotation.x+=(target-group.rotation.x)*Math.min(1,dt*5);}if(this.controls.enabled)this.controls.update();this.positionPerceptionLabels(w,h);this.animateJourney(h);if(this.books){this.turnPages(dt);this.animateFlow(dt);}if(this.pointHighlight){
 const ring=this.pointHighlight,age=performance.now()-this.highlightStarted;
 const phase=matchMedia('(prefers-reduced-motion: reduce)').matches?0:(age%620)/620;
 ring.visible=age<2600;
 ring.quaternion.copy(this.camera.quaternion);
 ring.scale.setScalar(Math.max(1.6,ring.position.distanceTo(this.camera.position)*.017)*(1+phase));
 ring.material.opacity=1-phase*.76;
 }this.renderer.render(this.world,this.camera);}this.raf=requestAnimationFrame(this.tick);}
 destroy(){this.destroyed=true;this.axisLabels?.remove();cancelAnimationFrame(this.raf);this.controls.dispose();this.canvas.removeEventListener('click',this.click);this.canvas.removeEventListener('pointerdown',this.dragDown);this.canvas.removeEventListener('pointermove',this.dragMove);this.canvas.removeEventListener('pointerup',this.dragUp);this.canvas.removeEventListener('pointerdown',this.lookDown);this.canvas.removeEventListener('pointermove',this.lookMove);this.canvas.removeEventListener('pointerup',this.lookUp);this.canvas.removeEventListener('keydown',this.keydown);this.canvas.removeEventListener('keyup',this.keyup);this.world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});for(const group of this.districtGroups.values())group.userData.label?.material.map?.dispose();this.photoTextures?.forEach(t=>t.dispose());this.journeyMarkers?.forEach(({texture})=>texture.dispose());this.renderer.dispose();}
}


// A miniature interpretation of the recorded journey, in the same scene lifecycle.
export function miniature(scene,j,nodes,change){
 const T=THREE,V=T.Vector3,by=new Map(nodes.map(n=>[n.id,n])),world=scene.world;
 scene.photoTextures=[];scene.routeColors=JOURNEY_COLORS;scene.planFlow(j,by,0);
 for(const s of scene.strips){world.remove(s.line,s.veil);s.geo.dispose();s.line.geometry.dispose();s.line.material.dispose();s.veil.material.dispose();}
 for(const w of scene.washes){world.remove(w.fog);w.fog.material.dispose();}
 world.background=new T.Color(0xeaf4ff);world.fog=new T.FogExp2(0xeaf4ff,.006);
 scene.renderer.setClearColor(0xeaf4ff,1);
 scene.renderer.shadowMap.enabled=true;scene.renderer.shadowMap.type=T.PCFSoftShadowMap;
 const sun=world.children.find(o=>o.isDirectionalLight);
 sun.position.set(-16,31,14);sun.intensity=2.05;sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,far:90});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.025;
 world.children.find(o=>o.isHemisphereLight).intensity=1.55;
 const root=new T.Group();world.add(root);
 let seed=173;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const cream=0xfff4df,ink=0x433949,rose=0xce829f,pine=0x467b98,water=0x559fcf;
 const mats=new Map(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),cone=new T.ConeGeometry(1,1,8),disc=new T.CylinderGeometry(1,1,1,32);
 function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;}
 function mesh(parent,geo,color,x,y,z,w=1,h=1,d=1){
  if(!color.isMaterial&&!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:1,side:T.DoubleSide}));
  const m=new T.Mesh(geo,color.isMaterial?color:mats.get(color));parent.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m;
 }
 const box=(p,c,...a)=>mesh(p,cube,c,...a),oval=(p,c,...a)=>mesh(p,ball,c,...a);
 function thread(points,color,r,parent=root){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(10,points.length),r,6,false),color,0,0,0);}
 const outline=new T.Shape();
 for(let i=0;i<=112;i++){const a=i*Math.PI/56,r=1+.024*Math.sin(7*a)+.018*Math.cos(13*a)+.009*rnd();outline[i?'lineTo':'moveTo'](17*r*Math.cos(a),12.6*r*Math.sin(a));}
 outline.closePath();
 for(const [y,c,depth] of [[-1.47,0x405c89,.36],[-1.14,0x8da9d2,.83],[-.32,0xc9ddf4,.28]]){
  const m=mesh(root,new T.ExtrudeGeometry(outline,{depth,bevelSize:.12,bevelThickness:.055,bevelSegments:2}),c,0,y,0);m.rotation.x=-Math.PI/2;
 }
 const river=z=>1.4*Math.sin(z*.48)+.16*z;
 const stream=Array.from({length:101},(_,i)=>{let z=-12.35+i*.245;return new V(river(z),-.02,z)});
 for(const [r,c,y] of [[.94,cream,-.84],[.79,water,-.66]])thread(stream.map(p=>p.clone().setY(y)),c,r);
 oval(root,cream,-2,.015,-7.5,3.45,.12,2.45);oval(root,water,-2,.09,-7.5,3.28,.12,2.3);
 const ripples=[];
 for(let i=0;i<43;i++){const z=rnd()*22-11;const m=box(root,0xd7edf0,river(z)+(rnd()-.5)*.65,.14,z,.027,.012,.12+rnd()*.45);ripples.push(m);}
 const birds=[];
 for(let i=0;i<3;i++){const g=group(root,-3+i,.25,-7.4+Math.sin(i*3)*.8);oval(g,cream,0,0,0,.26,.14,.15);oval(g,cream,.17,.18,0,.11,.13,.1);box(g,0xe6a23c,.31,.17,0,.12,.05,.07);birds.push(g);}
 const anchors=[[-12,3],[-9,-3],[-4,2],[4,-5],[11,-2],[8,5],[-3,8]];
 const sites=scene.flow.map((row,r)=>{
  const [x,z]=anchors[r]||[0,0],values=[...row.values()],mean=values.reduce((s,p)=>s+p.z,0)/values.length;
  return new Map([...row].map(([id,p],i)=>{
   const off=i-(row.size-1)/2;
   return [id,new V(x+off*(r===6?3.6:1.45)+.5*Math.sin(p.x),.25,z+Math.tanh(mean/9)*1.3+off*(r===6?.35:2.55))];
  }));
 });
 const all=sites.flatMap(m=>[...m.values()]);
 function tree(x,z,h){
  const g=group(root,x,0,z);g.scale.setScalar(h);
  box(g,0x725346,0,.27,0,.1,.55,.1);
  for(let k=0;k<3;k++){const r=.38-k*.065,y=.53+.24*k;mesh(g,cone,k===1?0x739ab5:pine,0,y,0,r,.77,r);mesh(g,cone,cream,0,y+.095,0,r*.82,.63,r*.82);}
 }
 for(let i=0;i<19;i++){
  const x=-11+i*1.23,z=-10.7*Math.sqrt(1-(x/16)**2)+rnd()*.9,h=1.5+rnd()*3.7;
  if(Math.abs(x-river(z))<2||all.some(p=>Math.hypot(p.x-x,p.z-z)<2.6))continue;
  const m=mesh(root,cone,0x8e9bc8,x,h/2,z,1.8,h,1.36);m.rotation.y=i;
  mesh(root,cone,cream,x,h*.73,z,1.03,h*.56,.79).rotation.y=i;
 }
 const routes=new Map(),roads=[],bridges=[];
 for(const [i,a] of j.agents.entries()){
  const legs=[],color=JOURNEY_COLORS[a.id]||'#174999';
  for(const s of scene.strips.filter(q=>q.agent===a.id)){
   const p=sites[s.index].get(s.origin??j.paths[a.id][s.index]),q=sites[s.index+1].get(s.destination);
   const lateral=new V(q.z-p.z,0,p.x-q.x).normalize(),base=s.points[0],end=s.points.at(-1);
   const points=s.points.map((v,k)=>{
    const t=k/(s.points.length-1),bend=v.z-base.z-(end.z-base.z)*t*t*(3-2*t);
    const offset=(i-(j.agents.length-1)/2)*.18+.27*bend+Math.sin(Math.PI*t)*(.68*Math.sin(s.index*2+1));
    const pt=p.clone().lerp(q,t).addScaledVector(lateral,offset*Math.min(1,Math.sin(Math.PI*t)*6));pt.y=.245+i*.007;return pt;
   });
   const curve=new T.CatmullRomCurve3(points);legs.push(curve);roads.push(...points.filter((_,k)=>k%5===0));
   const track=thread(points,color,.046);track.castShadow=false;
   const geo=new T.BufferGeometry().setFromPoints(points.map(p=>p.clone().setY(.29)));
   const dash=new T.Line(geo,new T.LineDashedMaterial({color:cream,dashSize:.15,gapSize:.26}));dash.computeLineDistances();root.add(dash);
   for(let k=1;k<points.length;k++){
    const u=points[k-1],v=points[k];if((u.x-river(u.z))*(v.x-river(v.z))>0||bridges.some(p=>p.distanceTo(v)<1.65))continue;
    bridges.push(v);const g=group(root,v.x,.17,v.z);g.rotation.y=-Math.atan2(v.z-u.z,v.x-u.x);
    for(let n=-7;n<=7;n++)box(g,n%2?0xc9a866:0xe9ce8e,n*.2,0,0,.19,.085,1.45);
    for(const side of [-1,1]){box(g,rose,0,.36,side*.74,3,.06,.07);for(const x of [-1.4,0,1.4])box(g,ink,x,.18,side*.74,.08,.45,.08);}
   }
  }
  routes.set(a.id,legs);
 }
 for(let i=0;i<320;i++){
  const x=rnd()*30-15,z=rnd()*22-11;
  if((x/16)**2+(z/11.7)**2>1||Math.abs(x-river(z))<1.25||Math.hypot(x+2,z+7.5)<3.4||all.some(p=>Math.hypot(p.x-x,p.z-z)<2)||roads.some(p=>Math.hypot(p.x-x,p.z-z)<.85))continue;
  if(rnd()<.66)tree(x,z,.75+rnd()*1.55);else oval(root,rnd()<.5?cream:0xa493cb,x,.08,z,.22,.18,.19);
 }
 // Batch the stationary landscape. Moving water, birds and selectable stops stay independent.
 const batches=new Map();root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh||ripples.includes(o)||birds.includes(o.parent)||![cube,ball,cone].includes(o.geometry))return;
  const key=o.geometry.uuid+o.material.uuid;
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(o);
 });
 for(const list of batches.values()){
  if(list.length<2)continue;
  const batch=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((o,i)=>{batch.setMatrixAt(i,o.matrixWorld);o.removeFromParent();});
  batch.castShadow=batch.receiveShadow=true;root.add(batch);
 }
 const labels=[],cars=[],loader=new T.TextureLoader();
 function tag(text,color,w){
  const map=scene.paperTexture(k=>{
   k.fillStyle='#f5f9ff';k.strokeStyle=color;k.lineWidth=6;k.beginPath();k.roundRect(4,4,376,90,31);k.fill();k.stroke();
   k.fillStyle='#24395e';k.textAlign='center';k.textBaseline='middle';k.font='bold 47px Georgia';k.fillText(text,192,49,345);
  },384,100);
  const m=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,transparent:true}));m.scale.set(w,w*.26,1);m.renderOrder=8;return m;
 }
 function house(parent,x,z,h,c,roof,dome=false){
  const g=group(parent,x,0,z);box(g,c,0,h/2,0,1.32,h,1.18);
  if(dome){oval(g,roof,0,h,0,.78,.8,.78);oval(g,0xe7aa43,0,h+.84,0,.08,.16,.08);}
  else for(const d of [-1,1]){const m=box(g,roof,d*.4,h+.22,0,1,.13,1.55);m.rotation.z=-d*.54;const cap=box(g,cream,d*.4,h+.29,0,1,.045,1.55);cap.rotation.z=m.rotation.z;}
  box(g,ink,0,.36,.6,.32,.72,.045);
  for(const x of [-.44,.44])for(let y=.62;y<h-.08;y+=.57){box(g,ink,x,y,.61,.26,.32,.04);box(g,0xffce73,x,y,.64,.18,.24,.03);}
  box(g,rose,.46,h+.35,-.35,.2,.66,.21);
 }
 for(const [r,row] of sites.entries())for(const [id,p] of row){
  const n=by.get(id),step=j.steps[r-1],members=j.agents.filter(a=>!r||step.chosen[a.id]===id);
  const joined=r&&new Set(members.map(a=>step.old[a.id])).size>1;
  const conflict=step?.conflict||step?.initialDisagreement;
  const tint=joined?0x3c9989:conflict?0xd89531:0x527eae;
  const g=group(root,p.x,0,p.z),h=1+Math.min(1.5,Math.max(0,...members.map(a=>step?.durations?.[a.id]||0))*.035);
  mesh(g,disc,cream,0,.07,0,1.72,.12,1.45);
  mesh(g,new T.TorusGeometry(1.57,.055,7,48),tint,0,.18,0).rotation.x=Math.PI/2;
  const nature=(n?.interests?.nature||0)>55;
  if(nature){tree(-.95+p.x,p.z-.45,2.4);tree(p.x+.88,p.z-.7,1.6);}
  if(joined){for(const x of [-.94,.94])box(g,0x448f86,x,1,-.72,.26,2,.35);box(g,0x448f86,0,2,-.72,2.14,.32,.4);}
  else if(r%3===2){
   // A folded market canopy opens wider when proposals diverge.
   const spread=new Set(Object.values(step.preferred||{})).size;
   for(let k=0;k<6;k++){
    const x=(k-2.5)*.38;
    box(g,k%2?cream:rose,x,h+.32+spread*.09,-.55,.45,.1,1.62).rotation.z=k%2?.38:-.38;
    if(k===0||k===5)box(g,ink,x,h*.5,-.55,.09,h+.84,.09);
   }
  }else house(g,-.58,-.8,h,cream,conflict?rose:0x8577b9,r%3===1);
  if(!nature&&members.length>1){const wing=group(g,1,0,-.8);wing.scale.setScalar(.7);house(wing,0,0,h*.83,0xefc0d3,0x8075b2,r%2===0);}
  const print=group(g,.22,1.24,.28);print.rotation.y=-.12;print.rotation.x=-.22;
  box(print,cream,0,0,0,1.72,1.37,.09);
  if(n?.thumb){const tex=loader.load(n.thumb,t=>{const ratio=t.image.width/t.image.height/1.37;if(ratio>1)t.repeat.x=1/ratio;else t.repeat.y=ratio;t.offset.set((1-t.repeat.x)/2,(1-t.repeat.y)/2);});tex.colorSpace=T.SRGBColorSpace;scene.photoTextures.push(tex);
   mesh(print,new T.PlaneGeometry(1.52,1.11),new T.MeshBasicMaterial({map:tex}),0,.045,.052);}
  const label=tag(r?'S'+r+(joined?'  Reunion':row.size>1?'  Apart':conflict?'  Tension':'  Together'):'Start','#617ca9',3.3);
  label.position.set(0,h+1.63,0);g.add(label);labels.push({label,r});
  g.traverse(o=>{if(o.isMesh||o.isSprite){o.userData.paperAction=()=>api.visit(r,id);scene.objects.push(o);}});
 }
 for(const [i,a] of j.agents.entries()){
  const color=JOURNEY_COLORS[a.id]||'#214977',g=group(root),car=group(g);
  box(car,color,0,.29,0,1.04,.36,.57);box(car,cream,-.08,.58,0,.62,.37,.55);
  for(const z of [-.282,.282])box(car,ink,-.07,.59,z,.49,.22,.02);
  box(car,ink,.24,.59,0,.025,.23,.47);box(car,color,-.08,.8,0,.64,.07,.56);
  for(const x of [-.34,.34])for(const z of [-.3,.3])oval(car,ink,x,.16,z,.165,.165,.075);
  for(const z of [-.18,.18])oval(car,0xffdc76,.53,.32,z,.045,.066,.066);
  const label=tag(a.short,color,3.15);g.add(label);
  const portrait=scene.paperTexture(k=>{
   const circle=(x,y,r,c)=>{k.fillStyle=c;k.beginPath();k.arc(x,y,r,0,7);k.fill();};
   circle(128,124,117,'#fff8e9');circle(128,124,110,color);circle(128,124,103,'#fff4df');
   circle(128,117,78,'#382f38');circle(128,137,61,['#edb78c','#c78363','#ffd3af','#e8ad87'][i%4]);
   circle(105,137,5,'#352833');circle(151,137,5,'#352833');
   k.strokeStyle='#482738';k.lineWidth=5;k.beginPath();k.arc(128,151,17,.4,2.75);k.stroke();
   if(i%2){for(const x of [105,151]){k.beginPath();k.arc(x,137,17,0,7);k.stroke();}}
   k.fillStyle=color;k.beginPath();k.arc(128,101,76,Math.PI,Math.PI*2);k.fill();k.fillRect(43,91,170,17);
   circle(128,35,18,color);k.fillRect(82,188,92,23);
  },256,256);
  const face=new T.Sprite(new T.SpriteMaterial({map:portrait,depthTest:false,depthWrite:false}));
  face.scale.set(1.65,1.65,1);face.renderOrder=10;g.add(face);
  cars.push({a,g,car,label,face});
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const api={time:0,playing:!reduced,follow:false,agent:j.agents[0].id,selected:null,elapsed:0,
  visit(r,id){this.time=r;this.playing=false;this.follow=false;this.selected=id||j.paths[this.agent][r];
   const p=sites[r].get(this.selected);scene.cameraMove={target:p.clone(),position:p.clone().add(new V(2,11,12))};change(this);},
  overview(){this.follow=false;const d=Math.max(35,46/Math.max(.45,scene.canvas.clientWidth/scene.canvas.clientHeight));scene.cameraMove={target:new V(.8,-.65,0),position:new V(.09,.94,1).normalize().multiplyScalar(d)};change(this);}
 };
 scene.controls.addEventListener('start',()=>{api.follow=false;change(api);});
 scene.controls.maxPolarAngle=1.39;scene.controls.minDistance=6;
 scene.camera.fov=45;scene.camera.updateProjectionMatrix();
 api.overview();scene.camera.position.copy(scene.cameraMove.position);scene.controls.target.copy(scene.cameraMove.target);
 let last=-1,stamp=performance.now();
 scene.animateMini=dt=>{
  const now=performance.now();dt=Math.min(.5,(now-stamp)/1000);stamp=now;
  if(!reduced)api.elapsed+=dt;
  if(api.playing){api.time=Math.min(j.steps.length,api.time+dt/5);if(api.time===j.steps.length)api.playing=false;}
  const i=Math.min(j.steps.length-1,Math.floor(api.time)),u=Math.min(1,(api.time-i)/.8),r=Math.floor(api.time+.2);
  const t=u*u*(3-2*u);
  for(const item of labels)item.label.visible=!api.follow||item.r===r||item.r===Math.min(r+1,j.steps.length);
  for(const [k,{a,g,car,label,face}] of cars.entries()){
   const path=routes.get(a.id)[i],v=path.getTangentAt(t);g.position.copy(path.getPointAt(t));
   const park=Math.pow(Math.abs(2*t-1),5);g.position.z+=park*.85;g.position.x+=park*(k-(cars.length-1)/2)*1.15;
   car.rotation.y=-Math.atan2(v.z,v.x);car.position.y=api.playing?.035*Math.sin(api.elapsed*16):0;
   label.visible=a.id===api.agent;label.position.y=1.45;face.visible=label.visible;face.position.y=2.53+.08*Math.sin(api.elapsed*2);label.renderOrder=11;
   if(api.follow&&a.id===api.agent){const target=g.position.clone().setY(1);scene.cameraMove={target,position:target.clone().add(new V(2,11,12))};}
  }
  birds.forEach((g,i)=>g.position.z=-7.4+Math.sin(api.elapsed*.45+i)*.55);
  ripples.forEach((m,i)=>m.scale.z=.21+.13*Math.sin(api.elapsed*1.4+i));
  if(last!==r){last=r;change(api);}
  api.progress?.(api.time);
 };
 return api;
}
