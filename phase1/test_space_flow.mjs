import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Scene} from '../The_Distance_Between_Us_v0.1/The Distance Between Us/web/scene.js';

const nodes=new Map(['start','west','east','end'].map((id,i)=>[id,{pos:[i*8,0,i===1?-20:20]}]));
const agents=[{id:'a'},{id:'b'}];
const together=id=>({a:id,b:id});
const apart={a:'west',b:'east'};
const journey={agents,start:'start',steps:[
 {old:together('start'),chosen:apart,preferred:apart,conflict:true},
 {old:apart,chosen:together('end'),preferred:apart,rejoined:true}
]};
function build(j){
 const scene=Object.create(Scene.prototype);
 scene.world=new THREE.Scene();
 scene.paperTexture=()=>null;
 scene.planFlow(j,nodes,0);
 return scene;
}
const s=build(journey);
assert.deepEqual(s.flow.map(m=>m.size),[1,2,1]);
assert.equal(s.strips.length,4);
for(const i of [0,1]){
 assert.ok(s.strips[i].points.at(-1).distanceTo(s.strips[i+2].points[0])<1e-6);
}
assert.ok(s.strips[0].points.at(-1).distanceTo(s.strips[1].points.at(-1))>6);
assert.ok(s.strips[2].points.at(-1).distanceTo(s.strips[3].points.at(-1))<.3);
const agreement=structuredClone(journey);
agreement.steps[1].preferred=together('end');
assert.notDeepEqual(build(agreement).strips[2].points[32],s.strips[2].points[32]);
s.books=s.flow.flatMap((m,round)=>[...m.keys()].map(id=>({round,node:{id},t:0})));
s.animateFlow(.1);
const pos=s.strips[2].geo.attributes.position;
assert.ok(pos.getY(64)<.1);
s.books.forEach(b=>b.t=1);
s.animateFlow(.1);
assert.ok(pos.getY(65)>1);
console.log('Space flow: split, continuity, reunion, proposal response and unfolding passed.');
