import assert from 'node:assert/strict';
import {AGENTS,layout,demoNodes,startJourney,candidates,proposals,applyDecision,replayWithIntervention,profile} from '../web/engine.js';
import {geometry,exportOBJ} from '../web/scene.js';
const nodes=layout(demoNodes());
let groups=0;
for(let mask=1;mask<16;mask++){
 const agents=AGENTS.filter((_,i)=>mask&(1<<i));
 for(const decision of ['compromise','split','follow']){
  const j=startJourney(nodes,agents,'research');
  while(!j.done){const cs=candidates(j,nodes),ps=proposals(j,cs);applyDecision(j,nodes,cs,ps,decision);}
  assert.equal(j.round,6); assert.equal(j.steps.length,6);
  for(const id of Object.values(j.current)) assert.ok(nodes.some(n=>n.id===id));
  for(const a of agents){assert.equal(j.paths[a.id].length,7);assert.equal(j.stats[a.id].proposed,6);assert.ok(j.stats[a.id].wait>=0);}
  const cmp=replayWithIntervention(j,nodes);assert.equal(cmp.base.steps.length,6);assert.equal(cmp.revised.steps.length,6);
  const g=geometry(j,nodes,true);assert.ok(g.faces.length);assert.ok(g.faces.flatMap(f=>f.v.flat()).every(Number.isFinite));assert.match(exportOBJ(g),/^# The Distance/);
 }
 groups++;
}
assert.equal(groups,15);assert.equal(profile([]).valid,0);assert.equal(profile(nodes.slice(0,2)).valid,2);
let two=nodes.slice(0,2),j=startJourney(two,AGENTS,'research');while(!j.done){let cs=candidates(j,two);applyDecision(j,two,cs,proposals(j,cs),'split');}assert.ok(j.done);
console.log('PASS: 15 groups × 3 policies, route invariants, intervention, 3D coordinates, OBJ, profile, two-node archive.');
