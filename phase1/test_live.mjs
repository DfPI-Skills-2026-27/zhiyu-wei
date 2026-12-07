import {AGENTS,layout,startJourney,candidates,proposals,applyDecision} from '../The_Distance_Between_Us_v0.1/The Distance Between Us/web/engine.js';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:8765';
const r=await fetch(base+'/api/archive'); assert.equal(r.status,200); const archive=await r.json();
assert.equal(archive.music.tracks.length,7);
const nodes=layout(archive.items.filter(n=>n.interests&&n.dimensions&&n.pca));
assert.ok(nodes.length>=26); assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);
assert.equal(new Set(nodes.map(n=>n.location)).size,26);
const thumb=await fetch(base+nodes[0].thumb);assert.equal(thumb.status,200);assert.ok(thumb.headers.get('content-type').startsWith('image/')); await thumb.arrayBuffer();
const video=archive.items.find(n=>n.video_url);assert.ok(video);const vr=await fetch(base+video.video_url,{headers:{Range:'bytes=0-99'}});assert.equal(vr.status,206);assert.equal((await vr.arrayBuffer()).byteLength,100);
const audio=await fetch(base+archive.music.tracks[0].url,{headers:{Range:'bytes=0-99'}});assert.equal(audio.status,206);await audio.arrayBuffer();
let experiments=[];
for(const mode of ['research','experience']){
 const agents=mode==='research'?AGENTS: [{...AGENTS[0],id:'you',short:'You'},...AGENTS.slice(1,4)];
 let j=startJourney(nodes,agents,mode,74);
 while(!j.done){let choices=candidates(j,nodes),offers=proposals(j,choices);applyDecision(j,nodes,choices,offers,j.round===1?'split':'compromise',mode==='experience'?choices[0].id:undefined);}
 assert.equal(j.steps.length,6);assert.ok(j.steps.every(s=>Object.values(s.chosen).every(id=>nodes.some(n=>n.id===id))));assert.ok(j.steps.at(-1).chosen[agents[0].id]===j.dest);experiments.push(j);
}
const save=await fetch(base+'/api/experiment',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({purpose:'Phase 2 automated real archive workflow verification',experiments})}); assert.equal(save.status,200);
console.log(JSON.stringify({experiences:archive.items.length,scored:nodes.length,categories:new Set(nodes.map(n=>n.location)).size,tracks:archive.music.tracks.length,modes:experiments.map(x=>x.mode),events:experiments.map(x=>x.steps.length),saved:await save.json()},null,2));
