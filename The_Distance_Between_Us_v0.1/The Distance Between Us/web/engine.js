export const CATS=['nature','culture','urban','adventure'];
export const DIM=[['scale','Open','Enclosed'],['sensory','Stimulating','Quiet'],['temporal','Moving','Dwelling'],['social','Collective','Individual']];
export const AGENTS=[
{id:'naturalist',name:'The Naturalist',short:'Naturalist',desc:'I look for room to breathe, natural textures and places worth staying in.',interest:[95,40,25,60],dims:[10,90,75,65],dash:[],glyph:'growth'},
{id:'observer',name:'The Observer',short:'Observer',desc:'I slow down to see what other people pass by: detail, history and the traces of human hands.',interest:[45,95,60,25],dims:[75,70,90,70],dash:[7,3],glyph:'focus'},
{id:'wanderer',name:'The Urban Wanderer',short:'Wanderer',desc:'I follow the rhythms of everyday life, street corners and unexpected encounters.',interest:[35,70,95,50],dims:[45,20,35,30],dash:[2,4],glyph:'loop'},
{id:'explorer',name:'The Explorer',short:'Explorer',desc:'I am drawn to the unfamiliar, the detour and the path just beyond sight.',interest:[80,40,45,95],dims:[20,35,10,80],dash:[10,3,2,3],glyph:'branch'}];
export const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x));
export const average=arr=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:0;
export const clone=x=>JSON.parse(JSON.stringify(x));
export function hash(s){let h=2166136261;for(let c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function rand(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
export function score(agent,node){if(!node.interests||!node.dimensions)return 50;let a=agent.interest,b=CATS.map(k=>node.interests[k]);let interest=a.reduce((s,x,i)=>s+x*b[i],0)/(a.reduce((s,x)=>s+x,0)||1);let fit=100-average(DIM.map((d,i)=>Math.abs(agent.dims[i]-node.dimensions[d[0]])));return Math.round(.55*interest+.45*fit);}
export function profile(items){let valid=items.filter(x=>x.interests&&x.dimensions);return {...clone(AGENTS[0]),id:'you',name:'You',short:'You',dash:[],interest:CATS.map(k=>valid.length?Math.round(average(valid.map(x=>x.interests[k]))):50),dims:DIM.map(d=>valid.length?Math.round(average(valid.map(x=>x.dimensions[d[0]]))):50),desc:'A profile shaped by your own choices.',valid:valid.length};}
export function coords(node){let f=node.features||{},d=node.dimensions;let x=d?(d.scale-50)*1.9:((f.brightness??50)-50)*1.9;let z=d?(d.sensory-50)*1.9:((f.edge_intensity??15)-15)*4;let y=d?(d.temporal-50)*.6:((f.contrast??30)-30)*.6;return [x,y,z];}
let atlasSnapshot=null;
export function setAtlasSnapshot(snapshot){atlasSnapshot=snapshot;}
export function layout(nodes){
 // Fixed category districts and fixed quantised CLIP attributes: adding records does not move existing plots.
 const cats=[...new Set(nodes.map(n=>n.location))].sort();
 return nodes.map(n=>{if(atlasSnapshot?.positions[n.id])return {...n,pos:[...atlasSnapshot.positions[n.id]]};let district=cats.indexOf(n.location), d=n.dimensions||{}, i=n.interests||{};
 let x=Math.max(0,Math.min(7,Math.floor((i.nature??50)/12.51))), z=Math.max(0,Math.min(7,Math.floor((i.urban??50)/12.51)));
 let slot=hash(n.id)%16; return {...n,pos:[(district%6)*45+x*4+(slot%4)*.7,0,Math.floor(district/6)*45+z*4+Math.floor(slot/4)*.7]};});
}
export function demoNodes(){return Array.from({length:32},(_,i)=>{let g=i%4,r=rand(i+200),centers=[[15,82,70,65],[78,68,86,55],[50,20,35,30],[22,40,18,83]],d=centers[g].map(v=>Math.round(clamp(v+(r()-.5)*42)));let names=[['Open horizon','Quiet woodland','Water edge','Meadow'],['Gallery','Stone arcade','Archive room','Courtyard'],['Street corner','Market','Public square','Cafe edge'],['Ridge path','Hidden passage','Rock cleft','Unmarked trail']];let interest=Array.from({length:4},(_,j)=>Math.round(j===g?75+r()*25:15+r()*55));let id='study-'+String(i+1).padStart(2,'0');return {id,name:id,location:names[g][Math.floor(i/4)%4],caption:'Synthetic spatial study plate. Not a real photograph.',thumb:demoImage(g,i),interests:Object.fromEntries(CATS.map((k,j)=>[k,interest[j]])),dimensions:Object.fromEntries(DIM.map((k,j)=>[k[0],d[j]])),source:'Synthetic demo values',features:{brightness:60,contrast:25,edge_intensity:15},demo:true};});}
function demoImage(g,i){let r=rand(i+89),s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240"><rect width="360" height="240" fill="#e9e8e1"/>';let ink=['#66736e','#74777d','#81766b','#606a79'][g];for(let k=0;k<28;k++){let x=r()*360,y=r()*240; if(g===0){s+=`<path d="M0 ${y} Q${x} ${y-75} 360 ${y+10}" fill="none" stroke="${ink}" opacity=".4" stroke-width="${.5+r()*2}"/>`;}else if(g===1){s+=`<rect x="${x}" y="${y*.42}" width="${12+r()*42}" height="${100+r()*100}" fill="none" stroke="${ink}" stroke-width="1"/>`;}else if(g===2){s+=`<rect x="${x}" y="${y}" width="${10+r()*50}" height="${8+r()*55}" fill="${ink}" opacity="${.2+r()*.6}"/>`;}else{s+=`<path d="M${x} 0 L${180+(x-180)*.3} ${y} L${x} 240" stroke="${ink}" stroke-width="${1+r()*3}" fill="none" opacity=".6"/>`;}}s+=`<text x="10" y="225" font-size="10" font-family="monospace" fill="#002fa7">SYNTHETIC STUDY / ${String(i+1).padStart(2,'0')}</text></svg>`;return 'data:image/svg+xml,'+encodeURIComponent(s);}
// Experimental objective weights, normalised before use. Distances are fictional atlas units.
export const ITINERARY_WEIGHTS={preference:.40,travel:.20,backtracking:.15,fairness:.15,novelty:.10};
const edgeKey=(a,b)=>[a,b].sort().join('|');
let graphCacheKey=null,graphCache=null;
export function buildUrbanGraph(nodes){
 const cacheKey=nodes.map(n=>n.id).sort().join("|");if(cacheKey===graphCacheKey)return graphCache;
 const ordered=[...nodes].sort((a,b)=>a.id.localeCompare(b.id)), graph={};for(const n of ordered)graph[n.id]=[];
 const link=(a,b)=>{if(!a||!b||a.id===b.id||graph[a.id].some(e=>e.id===b.id))return;let length=Math.max(1,dist(a,b));graph[a.id].push({id:b.id,length});graph[b.id].push({id:a.id,length});};
 // Close plots can be reached directly, including across district boundaries.
 const proximity=new Map(ordered.map(node=>[node.id,ordered.filter(other=>other.id!==node.id)
  .map(other=>({x:other,d:dist(node,other)})).sort((a,b)=>a.d-b.d||a.x.id.localeCompare(b.x.id))]));
 const nearest=ordered.map(node=>proximity.get(node.id)[0]?.d).filter(d=>d>0).sort((a,b)=>a-b);
 const radius=(nearest[Math.floor(nearest.length/2)]||2)*2.65;
 for(const node of ordered){
  const near=proximity.get(node.id);
  near.filter(entry=>entry.d<=radius).forEach(entry=>link(node,entry.x));
  near.slice(0,3).forEach(entry=>link(node,entry.x));
  near.filter(entry=>entry.x.location!==node.location&&entry.d<=radius*1.8).slice(0,2).forEach(entry=>link(node,entry.x));
  near.filter(entry=>entry.x.location===node.location&&entry.x.pca&&node.pca)
   .map(entry=>({...entry,semantic:Math.hypot(...entry.x.pca.map((x,k)=>x-node.pca[k]))}))
   .sort((a,b)=>a.semantic-b.semantic||a.d-b.d).slice(0,2).forEach(entry=>link(node,entry.x));
 }
 // Join components by their nearest pair, producing a connected pedestrian network.
 let seen=new Set();function visit(id){let stack=[id];while(stack.length){let x=stack.pop();if(seen.has(x))continue;seen.add(x);for(let e of graph[x])stack.push(e.id);}}if(ordered.length)visit(ordered[0].id);while(seen.size<ordered.length){let best=null;for(const a of ordered){if(!seen.has(a.id))continue;for(const b of ordered){if(seen.has(b.id))continue;let d=dist(a,b);if(!best||d<best.d)best={a,b,d};}}if(!best)break;link(best.a,best.b);visit(best.b.id);}graphCacheKey=cacheKey;graphCache=graph;return graph;
}
const treeCache=new WeakMap();
function shortestTree(graph,start,used){const key=used||graph;let cache=treeCache.get(key);if(!cache){cache=new Map();treeCache.set(key,cache);}if(cache.has(start))return cache.get(start);let distances={[start]:0},prev={},heap=[[0,start]];while(heap.length){heap.sort((a,b)=>b[0]-a[0]);let [d,u]=heap.pop();if(d!==distances[u])continue;for(const e of graph[u]||[]){let next=d+e.length*(used?.has(edgeKey(u,e.id))?3:1);if(next<(distances[e.id]??Infinity)){distances[e.id]=next;prev[e.id]=u;heap.push([next,e.id]);}}}let result={distances,prev};cache.set(start,result);return result;}
function pathFromTree(tree,start,end){if(!Number.isFinite(tree.distances[end]))return {distance:Infinity,path:[]};let path=[end];while(path[0]!==start)path.unshift(tree.prev[path[0]]);return {distance:tree.distances[end],path};}
export function shortestPath(graph,start,end){return pathFromTree(shortestTree(graph,start),start,end);}
export function lowRepeatPath(graph,start,end,used,budget=Infinity){
 const direct=shortestPath(graph,start,end);
 const repeats=path=>path.slice(1).filter((id,i)=>used.has(edgeKey(path[i],id))).length;
 if(!repeats(direct.path))return direct;
 const path=pathFromTree(shortestTree(graph,start,used),start,end).path;
 const distance=path.slice(1).reduce((sum,id,i)=>sum+graph[path[i]].find(e=>e.id===id).length,0);
 if(path.length&&distance<=Math.min(direct.distance*1.25,budget)&&repeats(path)<repeats(direct.path))return {path,distance};
 return direct;
}

export function orderStops(graph,start,stops){
 if(stops.length>6)return stops.slice();
 let best=Infinity,order=stops.slice();
 function search(from,left,path,used,cost){
  if(cost>=best)return;
  if(!left.length){best=cost;order=path;return;}
  left.forEach((to,index)=>{
   const leg=shortestPath(graph,from,to),nextUsed=new Set(used);
   let added=leg.distance;
   leg.path.slice(1).forEach((id,i)=>{
    const edge=edgeKey(leg.path[i],id);
    if(nextUsed.has(edge))added+=2*graph[leg.path[i]].find(e=>e.id===id).length;
    nextUsed.add(edge);
   });
   search(to,left.filter((_,i)=>i!==index),[...path,to],nextUsed,cost+added);
  });
 }
 search(start,stops,[],new Set(),0);
 return order;
}
export function plannedStopLegs(graph,start,stops){
 let used=new Set();
 return stops.map(to=>{
  const from=start,leg=lowRepeatPath(graph,from,to,used);
  used=new Set([...used,...leg.path.slice(1).map((id,i)=>edgeKey(leg.path[i],id))]);
  start=to;
  return {from,to,...leg};
 });
}
export function greedyItinerary(j,nodes,agent,graph,start,remaining,visited=[],usedEdges=[]){let by=Object.fromEntries(nodes.map(n=>[n.id,n])),current=start,stops=[],legs=[],seen=new Set(visited),used=new Set(usedEdges),weights=Object.assign({},ITINERARY_WEIGHTS,j.weights||{}),sum=Object.values(weights).reduce((a,b)=>a+b,0)||1;for(let k=0;k<remaining;k++){let pool=nodes.filter(n=>n.interests&&n.dimensions&&!seen.has(n.id)&&n.id!==current);if(!pool.length)pool=nodes.filter(n=>n.id!==current&&n.interests&&n.dimensions);if(!pool.length)break;let tree=shortestTree(graph,current);let choices=pool.map(n=>{let leg=pathFromTree(tree,current,n.id),repeat=leg.path.slice(1).filter((id,i)=>used.has(edgeKey(leg.path[i],id))).length/Math.max(1,leg.path.length-1),concessions=j.stats?.[agent.id]?.compromises||0;return {node:n,leg,repeat,fit:score(agent,n),fairness:Math.min(1,concessions/Math.max(1,j.round))};}).filter(x=>Number.isFinite(x.leg.distance));if(!choices.length)break;let max=Math.max(1,...choices.map(x=>x.leg.distance));for(let x of choices)x.utility=(weights.preference*x.fit/100+weights.travel*(1-x.leg.distance/max)+weights.backtracking*(1-x.repeat)+weights.fairness*x.fairness*x.fit/100+weights.novelty*(seen.has(x.node.id)?0:1))/sum;choices.sort((a,b)=>b.utility-a.utility||a.node.id.localeCompare(b.node.id));let pick=choices[0];stops.push(pick.node.id);legs.push({from:current,to:pick.node.id,path:pick.leg.path,distance:pick.leg.distance,fit:pick.fit,utility:pick.utility});pick.leg.path.slice(1).forEach((id,i)=>used.add(edgeKey(pick.leg.path[i],id)));seen.add(pick.node.id);current=pick.node.id;}return {start,stops,endpoint:stops.at(-1)||start,legs};}
// Bounded beam search retains alternative partial journeys rather than committing one stop at a time.
export function itinerary(j,nodes,agent,graph,start,remaining,visited=[],usedEdges=[]){
 const by=new Map(nodes.map(n=>[n.id,n]));
 const valid=nodes.filter(n=>n.interests&&n.dimensions);
 const fit=new Map(valid.map(node=>[node.id,score(agent,node)]));
 const descending=[...fit.values()].sort((a,b)=>b-a);
 const high=descending[Math.min(descending.length-1,Math.max(6,Math.ceil(descending.length*.22)))];
 const claimed=j.claimedStops||new Set();
 const claimedDistricts=j.claimedDistricts||new Map();
 const weights={...ITINERARY_WEIGHTS,...j.weights};
 const fitWeight=weights.preference/ITINERARY_WEIGHTS.preference;
 let beam=[{current:start,stops:[],legs:[],seen:new Set(visited),used:new Set(usedEdges),value:0}];
 for(let step=0;step<remaining;step++){
  const next=[];
  for(const state of beam){
   let pool=valid.filter(n=>n.id!==state.current&&!state.seen.has(n.id));
   if(!pool.length)pool=valid.filter(n=>n.id!==state.current);
   const tree=shortestTree(graph,state.current);
   const ranked=pool.filter(n=>Number.isFinite(tree.distances[n.id])).map(n=>{
    const fitness=fit.get(n.id);
    const distance=tree.distances[n.id];
    const last=by.get(state.current);
    const older=state.legs.length?by.get(state.legs.at(-1).from):null;
    const forward=older&&last?[last.pos[0]-older.pos[0],last.pos[2]-older.pos[2]]:null;
    const turn=forward?[n.pos[0]-last.pos[0],n.pos[2]-last.pos[2]]:null;
    const reverse=turn?Math.max(0,-(forward[0]*turn[0]+forward[1]*turn[1])/Math.max(1,Math.hypot(...turn)*Math.hypot(...forward))):0;
    const districtRepeats=state.stops.filter(id=>by.get(id)?.location===n.location).length;
    const cost=weights.travel*Math.log1p(distance/12)*27;
    const value=(fitness+(fitness>=high?8:0))*fitWeight-cost-weights.backtracking*30*reverse
     -districtRepeats*9-Math.min(16,(claimedDistricts.get(n.location)||0)*8)-(claimed.has(n.id)?7:0)-(state.seen.has(n.id)?15:0);
    return {n,distance,fitness,value};
   }).sort((a,b)=>b.value-a.value||a.n.id.localeCompare(b.n.id));
   const perDistrict=new Map();
   const shortlist=ranked.filter(entry=>{
    const count=perDistrict.get(entry.n.location)||0;
    perDistrict.set(entry.n.location,count+1);
    return count<2;
   }).slice(0,14);
   for(const {n,fitness,value} of shortlist){
    const leg=pathFromTree(tree,state.current,n.id);
    const edges=leg.path.slice(1).map((id,i)=>edgeKey(leg.path[i],id));
    const repeated=edges.filter(id=>state.used.has(id)).length;
    const utility=value-weights.backtracking*(20*repeated/Math.max(1,edges.length)+3*repeated);
    next.push({current:n.id,stops:[...state.stops,n.id],legs:[...state.legs,{from:state.current,to:n.id,...leg,fit:fitness,utility}],
     seen:new Set([...state.seen,n.id]),used:new Set([...state.used,...edges]),value:state.value+utility});
   }
  }
  if(!next.length)break;
  next.sort((a,b)=>b.value-a.value||a.stops.join('|').localeCompare(b.stops.join('|')));
  beam=next.slice(0,4);
 }
 const best=beam[0];
 return {start,stops:best.stops,endpoint:best.stops.at(-1)||start,legs:best.legs,objective:best.value,method:'profile-ranked graph beam search'};
}
export function routeMetrics(j,agentId,graph,nodes){let path=j.paths[agentId]||[],edges=[],distance=0;for(let i=1;i<path.length;i++){let recorded=j.steps[i-1]?.evidence?.[agentId];let leg=recorded?.path?.length?recorded:shortestPath(graph,path[i-1],path[i]);distance+=leg.distance;leg.path.slice(1).forEach((id,k)=>edges.push(edgeKey(leg.path[k],id)));}let agent=j.agents.find(a=>a.id===agentId),by=Object.fromEntries(nodes.map(n=>[n.id,n]));return {distance,repeatedEdges:edges.length-new Set(edges).size,revisitedDestinations:path.length-new Set(path).size,preferenceFit:average(path.slice(1).filter(id=>by[id]).map(id=>score(agent,by[id]))),concessions:j.stats[agentId].compromises,sharedStops:j.steps.filter(s=>Object.values(s.chosen).filter(x=>x===s.chosen[agentId]).length>1).length};}
export function startJourney(nodes,agents,mode,seed=74){if(!nodes.length||!agents.length)throw new Error('Select at least one traveller and archive node.');let start=nodes.reduce((a,b)=>Math.hypot(...a.pos)<Math.hypot(...b.pos)?a:b),dest=nodes.filter(n=>n.id!==start.id).reduce((a,b)=>dist(start,a)>dist(start,b)?a:b,start);let graph=buildUrbanGraph(nodes),base={round:0,claimedStops:new Set(),claimedDistricts:new Map(),stats:Object.fromEntries(agents.map(a=>[a.id,{compromises:0}]))},initialItineraries=Object.fromEntries(agents.map(a=>{const plan=itinerary(base,nodes,a,graph,start.id,6,[start.id]);if(a.id!=='you'){const districts=new Set();for(const id of plan.stops){base.claimedStops.add(id);districts.add(nodes.find(node=>node.id===id).location);}for(const district of districts)base.claimedDistricts.set(district,(base.claimedDistricts.get(district)||0)+1);}return [a.id,plan];}));return {mode,seed,negotiationWeights:{...NEGOTIATION_WEIGHTS},weights:{...ITINERARY_WEIGHTS},initialItineraries,revisedItineraries:clone(initialItineraries),startApproved:mode!=='experience',agents:clone(agents),start:start.id,dest:dest.id,current:Object.fromEntries(agents.map(a=>[a.id,start.id])),paths:Object.fromEntries(agents.map(a=>[a.id,[start.id]])),visited:[start.id],steps:[],round:0,max:6,done:false,stats:Object.fromEntries(agents.map(a=>[a.id,{fit:0,compromises:0,proposed:0,accepted:0,solo:0,shared:0,wait:0}])),intervention:false};}
export const dist=(a,b)=>Math.hypot(a.pos[0]-b.pos[0],a.pos[2]-b.pos[2]);
export const NEGOTIATION_WEIGHTS={fit:.24,lowestFit:.16,concession:.18,walking:.20,detour:.12,backtracking:.06,novelty:.04};
const travelledCache=new WeakMap();
function travelledEdges(j,agent,graph){
 let cached=travelledCache.get(j);
 if(!cached||cached.round!==j.round||cached.graph!==graph){
  cached={round:j.round,graph,agents:new Map()};
  travelledCache.set(j,cached);
 }
 if(cached.agents.has(agent.id))return cached.agents.get(agent.id);
 let path=j.paths[agent.id]||[],used=new Set();for(let i=1;i<path.length;i++){let leg=j.steps[i-1]?.evidence?.[agent.id]?.path||shortestPath(graph,path[i-1],path[i]).path;leg.slice(1).forEach((id,k)=>used.add(edgeKey(leg[k],id)));}cached.agents.set(agent.id,used);return used;}
export function decisionEvidence(j,agent,node,graph){let current=j.current[agent.id],plan=j.revisedItineraries?.[agent.id],next=plan?.stops?.find(id=>id!==node.id),nextLeg=next?shortestPath(graph,node.id,next).distance:0,baseline=plan?.legs?.[0]?.distance||0,baselineNext=plan?.legs?.[1]?.distance||0,used=travelledEdges(j,agent,graph),plannedDistance=(plan?.legs||[]).reduce((v,x)=>v+x.distance,0),remaining=Math.max(1,j.max-j.round),budget=Math.max(20,plannedDistance/remaining*3),leg=lowRepeatPath(graph,current,node.id,used,budget),detour=Math.max(0,leg.distance+nextLeg-baseline-baselineNext),repeated=leg.path.slice(1).filter((id,i)=>used.has(edgeKey(leg.path[i],id))).length;return {fit:score(agent,node),distance:leg.distance,path:leg.path,detour,repeatedEdges:repeated,revisit:(j.paths[agent.id]||[]).includes(node.id),concessions:j.stats[agent.id].compromises||0,remainingBudget:budget*remaining,legBudget:budget,feasible:Number.isFinite(leg.distance)&&leg.path.length>0,withinBudget:leg.distance<=budget};}
export function candidates(j,nodes){
 const graph=buildUrbanGraph(nodes);
 const valid=nodes.filter(n=>n.interests&&n.dimensions);
 const by=new Map(valid.map(n=>[n.id,n]));
 const picked=new Map();
 for(const agent of j.agents){
  const current=j.current[agent.id],tree=shortestTree(graph,current);
  const reachable=valid.filter(n=>n.id!==current&&Number.isFinite(tree.distances[n.id]));
  const local=[...reachable].sort((a,b)=>tree.distances[a.id]-tree.distances[b.id]||a.id.localeCompare(b.id));
  for(const n of local.slice(0,12))picked.set(n.id,n);
  for(const id of j.revisedItineraries?.[agent.id]?.stops||[])if(by.has(id))picked.set(id,by.get(id));
  const variety=[...reachable].filter(node=>!j.visited.includes(node.id)).sort((a,b)=>
   (score(agent,b)-Math.log1p(tree.distances[b.id]/6)*4)-(score(agent,a)-Math.log1p(tree.distances[a.id]/6)*4)||a.id.localeCompare(b.id));
  const districts=new Set();
  for(const node of variety){
   if(districts.has(node.location))continue;
   districts.add(node.location);
   picked.set(node.id,node);
   if(districts.size===6)break;
  }
 }
 let list=[...picked.values()].filter(n=>j.agents.every(a=>Number.isFinite(shortestPath(graph,j.current[a.id],n.id).distance)));
 if(!list.length)list=valid.slice(0,1);
 Object.defineProperty(j,'_planning',{value:{graph,nodes},writable:true,configurable:true,enumerable:false});
 return list;
}
export function rankCandidates(agent,choices,j){let graph=j._planning?.graph;if(!graph)return choices.map(node=>({node,score:score(agent,node),utility:score(agent,node),reason:'Preference fit.'})).sort((a,b)=>b.utility-a.utility||a.node.id.localeCompare(b.node.id));return choices.map(node=>{let e=decisionEvidence(j,agent,node,graph),distance=e.distance/Math.max(1,e.legBudget);return {node,score:e.fit,utility:e.fit*.4-Math.min(4,distance)*22-Math.min(4,e.detour/Math.max(1,e.legBudget))*12-e.repeatedEdges*2-(e.revisit?12:0),evidence:e,reason:'Preference fit, graph walking cost, detour and previously used streets.'};}).filter(x=>x.evidence.feasible).sort((a,b)=>b.utility-a.utility||a.node.id.localeCompare(b.node.id));}
export const EVENTS=['An unfamiliar space appears ahead.','A discovery invites a longer stay.','The group has less time than expected.','Some travellers want to rest.','The next space is visually intense.','Consider a reachable reunion or continue separately.'];
export function eventFor(j){return EVENTS[j.round%EVENTS.length];}
export function decisionUtility(a,n,round){let fit=score(a,n);if(!n.dimensions)return fit;let t=n.dimensions.temporal;let adjustments=[(100-t)*.08,t*.10,(100-t)*.10,t*.12,n.dimensions.sensory*.10,0];return fit+adjustments[round%6];}
export function proposals(j,choices){
 const voice={
  naturalist:place=>`I would linger at ${place}. I'd like a stop where I can take my time.`,
  observer:place=>`I had ${place} on my route. I'd like time to look at the details.`,
  wanderer:place=>`My next pick is ${place}. Let's see where the route leads from there.`,
  explorer:place=>`I'd take the detour to ${place}. It gives us somewhere different to explore.`,
 };
 const named=new Set();
 const districts=new Map(j._planning?.nodes.map(node=>[node.id,node.location]));
 const recent=new Set((j.steps.at(-1)?.proposals||[]).filter(p=>p.agent!=='you')
  .map(p=>districts.get(p.originalChoice||p.choice)));
 const result=new Map();
 // Reserve independent companion proposals before allocating the human's editable suggestion.
 const order=[...j.agents.filter(agent=>agent.id!=='you'),...j.agents.filter(agent=>agent.id==='you')];
 for(const agent of order){
  const ranking=rankCandidates(agent,choices,j);
  const byId=new Map(ranking.map(entry=>[entry.node.id,entry]));
  const planned=(j.revisedItineraries?.[agent.id]?.stops||[]).map(id=>byId.get(id)).filter(Boolean);
  const last=j.steps.at(-1)?.proposals?.find(p=>p.agent===agent.id);
  const previous=districts.get(last?.originalChoice||last?.choice);
  const distinct=entry=>!named.has(entry.node.location)&&!j.visited.includes(entry.node.id);
  const fresh=entry=>distinct(entry)&&entry.node.location!==previous;
  const newForGroup=entry=>fresh(entry)&&!recent.has(entry.node.location);
  const pick=agent.id==='you'?(planned[0]||ranking[0]):
   (planned.find(newForGroup)||ranking.find(newForGroup)||planned.find(fresh)||ranking.find(fresh)||planned.find(distinct)||ranking.find(distinct)||planned[0]||ranking[0]);
  const node=pick.node;
  named.add(node.location);
  result.set(agent.id,{agent:agent.id,choice:node.id,originalChoice:node.id,
   line:agent.id==='you'?'My choice is still open.':voice[agent.id]?.(node.location)||`I would visit ${node.location}.`,
   model:'Evidence-based rule fallback',ranking:ranking.map(r=>({id:r.node.id,score:r.score,utility:Math.round(r.utility*10)/10,reason:r.reason,evidence:r.evidence}))});
 }
 return j.agents.map(agent=>result.get(agent.id));
}
export function acceptsAlternative(agent,proposal,alternative,explicitSuggestion){
 if(alternative===proposal.originalChoice)return true;
 const own=proposal.ranking.find(row=>row.id===proposal.originalChoice);
 const offered=proposal.ranking.find(row=>row.id===alternative);
 const tolerance={naturalist:4,observer:5,wanderer:4,explorer:6}[agent.id]??4;
 return !!(own&&offered&&offered.evidence?.withinBudget&&(explicitSuggestion?offered.score>=own.score-tolerance:offered.score>=own.score+3&&offered.utility>own.utility+4));
}
export function discussRound(j, choices, initial, humanChoice=null) {
 const byId=new Map(choices.map(node=>[node.id,node]));
 const positions=new Map(j.agents.map(agent=>[agent.id,agent]));
 const voices={
  naturalist:['I could slow down at','I would rather pause at'],
  observer:['I can take a closer look at','I am still curious about'],
  wanderer:['Let us head over to','I would keep moving toward'],
  explorer:['I am up for trying','I would take the detour to'],
 };
 const alternatives=initial.filter(item=>item.agent!=='you');
 const replies=[];
 const proposals=initial.map(item=>{
  const agent=positions.get(item.agent);
  if(item.agent==='you')return item;
  const peers=[...replies,...alternatives.filter(other=>other.agent!==item.agent)];
  const human=byId.get(humanChoice);
  const alternative=human||byId.get(peers.find(other=>other.choice!==item.choice)?.choice||peers[0]?.choice);
  const own=byId.get(item.choice);
  if(!alternative||!own)return item;
  const willing=acceptsAlternative(agent,item,alternative.id,!!human);
  const voice=voices[agent.id]||['I could visit','I would prefer'];
  const choice=willing?alternative:own;
  const sources={naturalist:'It gives us room to take our time.',observer:'I want time to look at its details.',wanderer:'I would like us to keep some momentum.',explorer:'I am interested in where the detour takes us.'};
  const reference=human?'your suggestion':positions.get(peers.find(peer=>peer.choice===alternative.id)?.agent)?.short||'the other proposal';
  const line=willing
   ? `${voice[0]} ${choice.location}. I can go with ${reference}.`
   : `${voice[1]} ${choice.location}. ${sources[agent.id]||'It is a closer fit for me.'}`;
  const reply={...item,choice:choice.id,line,model:'Evidence-based rule fallback'};
  replies.push(reply);
  return reply;
 });
 return {proposals, replies};
}
export function bestCollective(j,choices){let graph=j._planning?.graph;if(!graph)return [...choices].sort((a,b)=>average(j.agents.map(x=>score(x,b)))-average(j.agents.map(x=>score(x,a))))[0];let w={...NEGOTIATION_WEIGHTS,...j.negotiationWeights};return choices.map(node=>{let evidence=j.agents.map(a=>decisionEvidence(j,a,node,graph)),fits=evidence.map(e=>e.fit/100),concessionTotal=evidence.reduce((v,e)=>v+1+e.concessions,0),weighted=evidence.reduce((v,e)=>v+(1+e.concessions)*e.fit/100,0)/concessionTotal,cost=average(evidence.map(e=>Math.min(4,e.distance/e.legBudget))),detour=average(evidence.map(e=>Math.min(4,e.detour/e.legBudget))),repeat=average(evidence.map(e=>Math.min(1,e.repeatedEdges/5))),revisit=average(evidence.map(e=>+e.revisit));return {node,evidence,value:w.fit*average(fits)+w.lowestFit*Math.min(...fits)+w.concession*weighted-w.walking*cost-w.detour*detour-w.backtracking*repeat-w.novelty*revisit};}).filter(x=>x.evidence.every(e=>e.feasible)).sort((a,b)=>b.value-a.value||a.node.id.localeCompare(b.node.id))[0]?.node;}
export function planReunion(j,nodes,props,playerChoice){
 if(j.agents.length<2||j.round>=j.max-1||j.rendezvous)return null;
 const graph=buildUrbanGraph(nodes);
 const branches=Object.fromEntries(props.map(p=>[p.agent,p.choice]));
 if(playerChoice)branches.you=playerChoice;
 const origins=j.agents.map(a=>branches[a.id]);
 if(origins.some(id=>!graph[id])||new Set(origins).size<2)return null;
 const budgets=j.agents.map((a,i)=>{
  const start=j.current[a.id];
  const moving=shortestPath(graph,start,origins[i]).distance;
  const averageLeg=average((j.revisedItineraries?.[a.id]?.legs||[]).map(l=>l.distance))||12;
  return Math.min(95,Math.max(25,averageLeg*2.25))-moving*.35;
 });
 const trees=origins.map(id=>shortestTree(graph,id));
 let best=null;
 for(const node of nodes){
  if(origins.includes(node.id)||j.visited.includes(node.id)||!node.interests||!node.dimensions)continue;
  const legs=trees.map(tree=>tree.distances[node.id]??Infinity);
  if(legs.some((distance,i)=>distance>budgets[i]))continue;
  const cost=Math.max(...legs)+average(legs)-average(j.agents.map(agent=>score(agent,node)))*.12;
  if(!best||cost<best.cost)best={nodeId:node.id,round:j.round+2,branches,legs,cost};
 }
 return best;
}
export const STOP_ACTIVITIES=['Buy clothes','Browse a supermarket','Browse local shops and street food','Visit an amusement park','Take an unplanned city walk','Look out to sea','Have a meal','Take a break'];
export function stopActivity(node,round){
 const place=node.location.toLowerCase();
 if(round===4)return 'Take a break';
 if(/sea|beach|coast|island|hainan|bali|qingdao/.test(place))return 'Look out to sea';
 if(/clothes|fashion/.test(place))return 'Buy clothes';
 if(/supermarket|grocery/.test(place))return 'Browse a supermarket';
 if(/amusement|disney|theme park/.test(place))return 'Visit an amusement park';
 if(/coffee|food|market|shopping|shop hopping/.test(place))return 'Browse local shops and street food';
 if(/restaurant|meal/.test(place))return 'Have a meal';
 if((node.dimensions?.sensory??0)>72&&(node.dimensions?.temporal??0)>56)return 'Take a break';
 return 'Take an unplanned city walk';
}
export function applyDecision(j,nodes,choices,props,decision,playerChoice,options={}){if(j.done)return;let final=j.round>=j.max-1;let byId=Object.fromEntries(nodes.map(n=>[n.id,n]));let old={...j.current};let preferred=Object.fromEntries(props.map(p=>[p.agent,p.choice]));if(playerChoice)preferred.you=playerChoice;let unique=new Set(Object.values(preferred));let conflict=unique.size>1;let collective=bestCollective(j,choices);let chosen={};let graph=buildUrbanGraph(nodes);if(!collective)throw new Error('No mutually reachable destination');let reunionReason='';
 const due=j.rendezvous?.round===j.round+1?j.rendezvous:null;
 if(due&&byId[due.nodeId]&&j.agents.every(a=>decisionEvidence(j,a,byId[due.nodeId],graph).feasible)){
  decision='reunion';
  reunionReason='The group met at the agreed next-round stop.';
  for(const a of j.agents)chosen[a.id]=due.nodeId;
 }else if(decision==='personal'){
  for(const a of j.agents){
   const target=byId[preferred[a.id]],destination=target&&decisionEvidence(j,a,target,graph).feasible?target.id:old[a.id];
   chosen[a.id]=destination;
  }
 }else if(decision==='split'&&j.agents.length>1){for(let a of j.agents){let target=byId[preferred[a.id]];chosen[a.id]=target&&decisionEvidence(j,a,target,graph).feasible?target.id:collective.id;}}else{let target=decision==='follow'?(playerChoice||props[0].choice):collective.id;if(!byId[target]||!j.agents.every(a=>decisionEvidence(j,a,byId[target],graph).feasible))target=collective.id;if(final&&new Set(Object.values(old)).size>1&&decision!=='follow'&&!j.agents.every(a=>decisionEvidence(j,a,byId[target],graph).withinBudget)){for(let a of j.agents)chosen[a.id]=preferred[a.id]&&byId[preferred[a.id]]&&decisionEvidence(j,a,byId[preferred[a.id]],graph).feasible?preferred[a.id]:a.id in old?old[a.id]:target;decision='separate';reunionReason='No shared candidate met every participant?s remaining walking budget.';}else{for(let a of j.agents)chosen[a.id]=target;if(final&&new Set(Object.values(old)).size>1){decision='reunion';reunionReason='Mutually reachable within the participants? remaining walking budgets.';}}}let evidence=Object.fromEntries(j.agents.map(a=>[a.id,decisionEvidence(j,a,byId[chosen[a.id]],graph)]));let separated=new Set(Object.values(chosen)).size>1;let rejoined=!separated&&new Set(Object.values(old)).size>1;let fits={};let durations={};let waits={};for(let a of j.agents){let id=chosen[a.id];let n=byId[id];let stats=j.stats[a.id];let own=preferred[a.id]===id;let fit=score(a,n);fits[a.id]=fit;stats.fit+=fit;stats.proposed++;if(own)stats.accepted++;else stats.compromises++;let time=Math.round(2+decisionEvidence(j,a,n,graph).distance*.12+a.dims[2]*.09);durations[a.id]=time;j.paths[a.id].push(id);j.current[a.id]=id;if(!j.visited.includes(id))j.visited.push(id);}
let max=Math.max(...Object.values(durations));for(let a of j.agents){let s=j.stats[a.id],group=j.agents.filter(b=>chosen[b.id]===chosen[a.id]).length;if(group>1)s.shared+=durations[a.id];else s.solo+=durations[a.id];let wait=group>1?Math.max(...j.agents.filter(b=>chosen[b.id]===chosen[a.id]).map(b=>durations[b.id]))-durations[a.id]:0;waits[a.id]=wait;s.wait+=wait;}
const round=j.round+1;
 const booked=separated&&options.meeting?.round===round+1?options.meeting:null;
 if(due)j.rendezvous=null;
 if(booked)j.rendezvous={nodeId:booked.nodeId,round:booked.round};
 const activities=Object.fromEntries(Object.entries(chosen).map(([id,nodeId])=>[id,id==='you'&&nodeId===playerChoice&&STOP_ACTIVITIES.includes(options.activity)?options.activity:stopActivity(byId[nodeId],round)]));
 j.steps.push({round,activities,rendezvous:booked?{...j.rendezvous,status:'planned'}:due?{...due,status:rejoined?'met':'missed'}:undefined,event:eventFor(j),decision,conflict,separated,rejoined,reunionReason,old,chosen,preferred,fits,durations,waits,evidence,proposals:clone(props)});j.round++;j.done=j.round>=j.max;if(!j.done){let graph=j._graph||buildUrbanGraph(nodes);Object.defineProperty(j,'_graph',{value:graph,writable:true,configurable:true,enumerable:false});j.revisedItineraries=Object.fromEntries(j.agents.map(a=>[a.id,itinerary(j,nodes,a,graph,j.current[a.id],j.max-j.round,j.visited,(j.paths[a.id]||[]).slice(1).flatMap((id,i)=>{let leg=shortestPath(graph,j.paths[a.id][i],id).path;return leg.slice(1).map((v,k)=>edgeKey(leg[k],v));}))]));}return j;}
export function replayWithIntervention(j,nodes){let base=clone(j);let revised=clone(j);revised.intervention=true;let opportunities=0;for(let step of revised.steps){if(step.conflict||step.initialDisagreement){opportunities++;for(let a of revised.agents){if(step.chosen[a.id]!==step.preferred[a.id]){let old=step.fits[a.id];let own=nodes.find(n=>n.id===step.preferred[a.id]);if(!own)continue;let gain=Math.max(0,score(a,own)-old);let improved=Math.round(old+gain*.55);step.fits[a.id]=improved;revised.stats[a.id].fit+=improved-old;}}}for(let a of revised.agents){let old=step.waits[a.id]||0;let next=Math.round(old*.5);step.waits[a.id]=next;revised.stats[a.id].wait-=old-next;}}return {base,revised,opportunities};}
