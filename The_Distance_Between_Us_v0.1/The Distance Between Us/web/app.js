import {miniature} from './scene.js';
import {mountPhotoSphere} from './photo-sphere.js';
import {AGENTS,CATS,DIM,clone,score,profile,layout,setAtlasSnapshot,demoNodes,startJourney,candidates,eventFor,proposals,discussRound,acceptsAlternative,applyDecision,planReunion,bestCollective,replayWithIntervention,average,rand,hash,buildUrbanGraph,routeMetrics,shortestPath,orderStops,plannedStopLegs} from './engine.js';
import {Scene,sticker,coverAnimation,geometry,exportOBJ,JOURNEY_COLORS} from './scene.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const title=s=>s.charAt(0).toUpperCase()+s.slice(1);const main=$('#main');const dialog=$('#modal');
const S={page:'cover',mode:'experience',archive:[],nodes:[],demo:false,selected:new Set(),agents:clone(AGENTS),active:'naturalist',companions:new Set(['observer','wanderer','explorer']),human:profile([]),humanEdited:false,filter:'All',archivePage:0,config:{},music:{tracks:[],mapping:{}},sound:false,playing:null,modelOnline:false,useAI:true,journey:null,jNodes:null,pending:null,busy:false,view:'orbit',atlasPicked:null,space:null,intervention:false,version:0,scan:false,seed:74,sceneView:false,woven:true,reviews:[],memoryReady:null,atlasSnapshot:null,atlasMode:'perception'};
let scene=null,cleanup=null,toastTimer=null,activeAudio=0,fadeId=0,scanTimer=0;
const api=async(path,body)=>{let r=await fetch('/api/'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});let j=await r.json();if(!r.ok)throw Error(j.error||r.statusText);return j;};
function toast(s){let el=$('#toast');el.textContent=s;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',4600);}
function closeModal(){if(dialog.open)dialog.close();}function modal(title,body){$('#modalContent').innerHTML=`<div class="modal-head"><h2>${esc(title)}</h2><button id="closeModal" aria-label="Close">×</button></div>${body}`;$('#closeModal').onclick=closeModal;if(!dialog.open)dialog.showModal();}
const act=(label,id,cls='')=>`<button class="action ${cls}" id="${id}">${label} <span>↗</span></button>`;
function header(name,sub,desc,actions=''){return `<div class="split-head"><div><p class="eyebrow">${name}</p><h1 class="heading">${['atlas','journey','space'].includes(S.page)?sub.replaceAll('<br>',' '):sub}</h1><p class="intro">${desc}</p></div><div class="toolbar">${actions}</div></div>`;}
function status(){return `<span class="mode">PERSONAL ARCHIVE / ${S.nodes.length} experiences</span>`;}
function meter(label,v){return `<div class="meter"><span>${esc(label)}</span><span>${v===null?'—':Math.round(v)}</span><i><b style="width:${v??0}%"></b></i></div>`;}
function dispose(){scene?.destroy();scene=null;cleanup?.();cleanup=null;}
function goto(page){if(S.busy&&page!=='journey'){toast('An agent is responding. You can stop using Ollama after this turn.');return;}S.page=page;location.hash=page;render();window.scrollTo({top:0,behavior:'instant'});}
function render(){document.body.dataset.page=S.page;dispose();$$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===S.page));$('#footStatus').textContent=`${S.nodes.length} EXPERIENCES / LOCAL EDITION`;({cover,archive,agents,atlas,journey,space}[S.page]||cover)();}
function bind(id,fn){let e=$('#'+id);if(e)e.onclick=fn;}
function cover(){main.innerHTML=`<section class="cover"><canvas id="coverCanvas" aria-hidden="true"></canvas><div class="cover-index">A SPATIAL EXPERIMENT<br>PERSONAL ARCHIVE / 2026</div><div class="cover-content"><p class="eyebrow blue">Personal archive / collective space</p><h1 class="cover-title">The City<br>Between Us.</h1><p class="intro">One archive. Different perceptions. A city negotiated together.</p><div class="toolbar">${act('Begin your journey','experience','primary')}${act('Open demo island','openDemo','ghost')}</div><p class="note">Choose photographs, negotiate six stops, and replay the route as a miniature city.</p></div><div class="cover-bottom">FOUR TRAVELLERS<br>ONE FICTIONAL GEOGRAPHY</div></section>`;cleanup=coverAnimation($('#coverCanvas'),S.archive[0]?.thumb);bind('experience',()=>{goto('agents');});bind('openDemo',openDemoIsland);$('#openDemo').disabled=!S.loadedOnce;}
function updateHuman(){if(!S.humanEdited)S.human=profile(S.nodes.filter(n=>S.selected.has(n.id)));}
function archive(){updateHuman();let locations=[...new Set(S.nodes.map(n=>n.location))].sort();let filtered=S.nodes.filter(n=>S.filter==='All'||n.location===S.filter);const groups=S.agents.map(agent=>filtered
  .map(node=>({node,fit:score(agent,node),scored:!!(node.interests&&node.dimensions)}))
  .sort((a,b)=>Number(b.scored)-Number(a.scored)||b.fit-a.fit)
  .map(row=>row.node));
 const maxPage=Math.max(0,Math.ceil(Math.max(...groups.map(group=>group.length))/4)-1);
 S.archivePage=Math.min(maxPage,S.archivePage);
 const boardPages=groups.map(group=>group.slice(S.archivePage*4,S.archivePage*4+4));
 const page=boardPages.flat();
 let annotated=S.nodes.filter(n=>n.interests&&n.dimensions).length;main.innerHTML=`<section class="section archive-pinboard">${header('01 / PERSONAL ARCHIVE','Archive pinboard.','Choose the photographs or video frames you feel drawn to. CLIP estimates help shape your editable spatial profile.',act('Continue to individuals','toAgents','primary')+act('Compare saved journeys','archiveCompare','ghost'))}<div class="banner">${status()}<span class="micro">${annotated} model-scored / ${S.nodes.length} experiences · ${S.progress?.completed||0}/${S.progress?.total||0} processing</span></div><div class="toolbar"><button class="action ghost" id="experimentEvidence" data-evidence>Experiment evidence</button></div><div class="archive-layout"><div><div class="toolbar"><select id="locationFilter" style="width:auto;max-width:230px"><option>All</option>${locations.map(l=>`<option ${l===S.filter?'selected':''}>${esc(l)}</option>`).join('')}</select>${act('Shuffle view','shuffle','ghost')}<span class="note">Each board ranks the archive independently. A photo can appear on several boards.</span></div><div class="collage">${page.map((n,i)=>`<article class="photo ${S.selected.has(n.id)?'selected':''}" style="--rot:${[-3,2,-1,4,1,-4,2,-2][i%8]}deg"><img src="${esc(n.thumb)}" alt="${esc(n.caption||'Archive image '+n.id)}" loading="lazy"><button class="inspect" data-inspect="${esc(n.id)}" aria-label="Inspect image">↗</button><div class="caption">${esc(n.location)} / ${n.interests?'MODEL ESTIMATE':'UNSCORED'}</div><button class="pick" data-pick="${esc(n.id)}" aria-label="${S.selected.has(n.id)?'Remove':'Select'} image">${S.selected.has(n.id)?'✓':'+'}</button></article>`).join('')}</div><div class="toolbar archive-pagination"><button class="action ghost" id="prev" ${S.archivePage===0?'disabled':''}>← PREV</button><span class="micro">${S.archivePage+1} / ${maxPage+1}</span><button class="action ghost" id="next" ${S.archivePage>=maxPage?'disabled':''}>NEXT →</button></div></div><aside class="archive-side"><p class="eyebrow">YOUR FIELD NOTES</p><h3>${S.selected.size} selected.</h3><p class="note">${S.human.valid} selected images with model estimates. Unannotated images do not imply a preference.</p>${CATS.map((c,i)=>meter(title(c),S.human.interest[i])).join('')}<div class="rule"></div><p class="note">These are experimental affinities, not personality test results. You can edit them before travelling.</p><button class="textbtn" id="clearPick">Clear selection</button><div class="rule"></div><button class="action ghost" id="openSettings">Archive settings ↗</button></aside></div></section>`;bind('toAgents',()=>goto('agents'));bind('archiveCompare',compareSaved);bind('prev',()=>{S.archivePage--;render();});bind('next',()=>{S.archivePage++;render();});bind('clearPick',()=>{S.selected.clear();S.humanEdited=false;render();});bind('openSettings',settings);bind('shuffle',()=>{S.nodes=[...S.nodes].sort(()=>Math.random()-.5);S.archivePage=0;render();});$('#locationFilter').onchange=e=>{S.filter=e.target.value;S.archivePage=0;render();};$$('[data-pick]').forEach(b=>b.onclick=()=>{let id=b.dataset.pick;S.selected.has(id)?S.selected.delete(id):S.selected.add(id);S.humanEdited=false;render();});$$('[data-inspect]').forEach(b=>b.onclick=()=>inspect(S.nodes.find(n=>n.id===b.dataset.inspect)));arrangeArchiveBoards(boardPages,groups);}
function inspect(n){if(!n)return;modal('Archive / '+n.location+' / '+n.name,`<div class="inspect-grid"><div>${n.video_url?`<video controls playsinline poster="${esc(n.thumb)}" style="width:100%;max-height:340px" src="${esc(n.video_url)}"></video>`:`<img src="${esc(n.thumb)}" alt="Archive photograph">`}<p class="note">${esc(n.location)} / ${esc(n.name)}<br>Capture date: ${esc(n.date||'Not available')}<br>Dimensions: ${n.width||'?'} × ${n.height||'?'}<br>GPS: ${n.latitude==null?'Not available':esc(n.latitude+', '+n.longitude)}<br>${esc(n.pair_status||'Single indexed media record')}</p><a class="textbtn" href="/original/${n.id}" target="_blank" rel="noopener">Open original</a></div><div><p class="eyebrow">CLIP MODEL ESTIMATES</p><p class="note">These scores are model-derived visual estimates, not measured environmental conditions or observed behaviour.</p>${n.interests?CATS.map(k=>meter(title(k),n.interests[k])).join('')+DIM.map(d=>meter(d[1]+' → '+d[2],n.dimensions[d[0]])).join(''):'<p>Perception has not yet processed this experience.</p>'}<p class="eyebrow">MEASURED IMAGE ATTRIBUTES</p><p class="note">${esc(JSON.stringify(n.features||{}))}</p><p class="eyebrow">HUMAN REVIEWS</p>${S.reviews.filter(r=>r.node_id===n.id).slice(0,5).map(r=>`<p class="note">${esc(r.text)} <br>Human / ${new Date(r.created*1000).toLocaleString()}</p>`).join('')||'<p class="note">No human review has been recorded here.</p>'}${S.journey?.session_id?'<label class="field">Leave a review<textarea id="reviewText" maxlength="1000" rows="3"></textarea></label><button class="action ghost" id="saveReview">Save human review</button>':''}</div></div>`);bind('saveReview',async()=>{let text=$('#reviewText').value.trim();if(!text)return toast('Write a review first.');try{await S.memoryReady;await api('city/memory',{session_id:S.journey.session_id,node_id:n.id,text});let city=await api('city');S.reviews=city.memories;inspect(n);toast('Review saved to this destination.');}catch(e){toast('Review could not be saved: '+e.message);}});}
function updateItem(item){S.archive=S.archive.map(n=>n.id===item.id?item:n);S.nodes=layout(S.archive);}
function batchDialog(){let pending=S.archive.filter(n=>!n.interests);modal('Machine perception',`<p class="intro">Generate visual estimates with an installed Ollama vision model, then review them in the archive.</p><p class="note">${pending.length} unannotated images. The first run may take time. Only thumbnails are sent to your local Ollama instance.</p><div class="field"><label>MAXIMUM IMAGES THIS RUN</label><input type="number" id="batchN" min="1" max="500" value="12"></div><div class="toolbar">${act('Start analysis','runBatch','primary')}${act('Stop after current','stopBatch','ghost')}</div><p class="note" id="batchProgress">Ready.</p>`);let stop=false;bind('stopBatch',()=>stop=true);bind('runBatch',async()=>{if(!S.config.vision_model){toast('Choose a vision-capable Ollama model in Settings.');return;}$('#runBatch').disabled=true;let count=Math.min(pending.length,Math.max(1,Math.min(500,+$('#batchN').value||12))),ok=0,failed=0;for(let n of pending.slice(0,count)){if(stop||!dialog.open)break;let p=$('#batchProgress');if(p)p.textContent=`Analysing ${ok+failed+1}/${count} · ${ok} saved · ${failed} failed`;try{updateItem(await api('analyse',{id:n.id}));ok++;}catch(e){failed++;if(p)p.textContent=e.message;if(failed===1&&!ok){toast(e.message);break;}}}if(dialog.open&&$('#batchProgress'))$('#batchProgress').textContent=`Finished. ${ok} saved, ${failed} failed. Review estimates in Archive.`;render();});}
function profileSummary(a){return 'Current preference: '+DIM.map((d,i)=>a.dims[i]<40?d[1].toLowerCase():a.dims[i]>60?d[2].toLowerCase():'balanced '+d[0]).join(', ')+'. These are design preferences, not measured conditions.';}
function currentAgent(){return S.agents.find(a=>a.id===S.active)||S.agents[0];}
function agents(){updateHuman();let a=currentAgent();main.innerHTML=`<section class="section">${header('02 / INDIVIDUALS','Four ways<br>of seeing.','Same world, different attention. Select a traveller to hear their theme, then choose who takes part.',act('Unfold your map','toAtlas','primary'))}<div class="toolbar"><button id="expMode" class="action ${S.mode==='experience'?'active':'ghost'}">EXPERIENCE / YOU + COMPANIONS</button><button id="resMode" class="action ${S.mode==='research'?'active':'ghost'}">RESEARCH / FOUR AGENTS</button><label class="checkline">Seed <input type="number" id="experimentSeed" value="${S.seed}" style="width:82px"></label><button class="action ghost" id="randomGroup">Shuffle companions</button><button class="action ghost" id="randomOrder">Shuffle speaking order</button><label class="checkline"><input type="checkbox" id="useAI" ${S.useAI?'checked':''}> Ollama decisions</label></div><div class="agent-grid">${S.agents.map((a,i)=>`<article class="agent-tile ${a.id===S.active?'active':''}" data-agent="${a.id}"><div class="micro">TRAVELLER / 0${i+1}</div><div class="sticker">${sticker(a.glyph)}</div><h3>${esc(a.name)}</h3><p>${esc(a.desc)}</p><button class="selectAgent" data-companion="${a.id}">${S.companions.has(a.id)?'✓ IN JOURNEY':'＋ JOIN JOURNEY'}</button></article>`).join('')}</div><section class="preferences" aria-labelledby="preferencesTitle"><h2 id="preferencesTitle">Fine-tune your preferences</h2><div class="agent-detail"><div><p class="eyebrow">INDIVIDUAL / ${esc(a.short.toUpperCase())}</p><h2 class="subhead">${esc(a.name)}</h2><p class="desc">${esc(a.desc)}</p><p class="note" id="profileSummary">${profileSummary(a)}</p><div class="musicrow"><button class="action ghost" id="playTheme">${S.sound&&S.playing===a.id?'Ⅱ PAUSE':'▷ PLAY THEME'}</button><div class="wave ${S.sound&&S.playing===a.id?'playing':''}">${Array.from({length:20},(_,i)=>`<i style="--h:${5+Math.abs(Math.sin(i*1.4))*22}px;--d:${-i*.07}s"></i>`).join('')}</div><span class="note" id="musicName">${trackFor(a.id)?'':'No theme assigned'}</span></div><p class="eyebrow">INTEREST AFFINITIES</p>${CATS.map((k,i)=>`<div class="dim"><label>${title(k)}</label><span id="iV${i}">${a.interest[i]}</span><input type="range" data-interest="${i}" min="0" max="100" value="${a.interest[i]}"></div>`).join('')}</div><div><p class="eyebrow">SPATIAL PREFERENCES / DESIGN PARAMETERS</p>${DIM.map((d,i)=>`<div class="dim"><label>${d[1]} → ${d[2]}</label><span id="dV${i}">${a.dims[i]}</span><input type="range" data-dimension="${i}" min="0" max="100" value="${a.dims[i]}"></div>`).join('')}<div class="rule"></div><p class="eyebrow">${S.mode==='experience'?'YOUR PROFILE':'EXPERIMENT GROUP'}</p>${S.mode==='experience'?`<p class="note">You + ${S.companions.size} companion(s). ${S.human.valid} annotated selections. Speaking order: You, then ${[...S.companions].map(id=>S.agents.find(a=>a.id===id)?.short).join(' / ')||'no companions'}.</p><button class="textbtn" id="editHuman">Edit your spatial profile ↗</button>`:`<p class="note">${S.companions.size} rule-based traveller(s). Select one to four. Selection order is the proposal order; deselect and reselect to change it.</p><p class="note">Order: ${[...S.companions].map(id=>S.agents.find(a=>a.id===id)?.short).join(' → ')||'None'}</p>`}<div class="rule"></div><button class="textbtn" id="resetAgents">Restore preset preferences</button></div></div></section><div class="banner">${status()}<span class="micro">${S.mode==='experience'?1+S.companions.size:S.companions.size} / 4 TRAVELLERS</span></div></section>`;bind('toAtlas',()=>goto('atlas'));$('#experimentSeed').onchange=e=>{S.seed=Number(e.target.value)>>>0;};bind('randomGroup',()=>{let r=rand(S.seed),ids=S.agents.map(a=>a.id).map(id=>({id,key:r()})).sort((a,b)=>a.key-b.key).map(x=>x.id);S.companions=new Set(ids.slice(0,S.companions.size));render();});bind('randomOrder',()=>{let r=rand(S.seed);S.companions=new Set([...S.companions].map(id=>({id,key:r()})).sort((a,b)=>a.key-b.key).map(x=>x.id));render();});bind('expMode',()=>{S.mode='experience';if(S.companions.size>3)S.companions.delete([...S.companions].at(-1));render();});bind('resMode',()=>{S.mode='research';render();});$('#useAI').onchange=e=>{if(e.target.checked&&!S.config.ollama_model){e.target.checked=false;S.useAI=false;toast('Select an installed Ollama model in Settings first.');return;}S.useAI=e.target.checked;if(S.useAI&&!S.modelOnline)toast('Ollama status unknown or offline. Rule-based fallback will be labelled.');};$$('[data-agent]').forEach(b=>b.onclick=e=>{if(e.target.closest('[data-companion]'))return;S.active=b.dataset.agent;playTheme(S.active,true);render();});$$('[data-companion]').forEach(b=>b.onclick=e=>{e.stopPropagation();let id=b.dataset.companion;if(S.companions.has(id))S.companions.delete(id);else if(S.companions.size<(S.mode==='experience'?3:4))S.companions.add(id);else toast('Maximum four travellers, including you.');render();});$$('[data-interest]').forEach(e=>e.oninput=()=>{a.interest[+e.dataset.interest]=+e.value;$('#iV'+e.dataset.interest).textContent=e.value;});$$('[data-dimension]').forEach(e=>e.oninput=()=>{a.dims[+e.dataset.dimension]=+e.value;$('#dV'+e.dataset.dimension).textContent=e.value;$('#profileSummary').textContent=profileSummary(a);});bind('playTheme',()=>{if(S.playing===a.id&&S.sound){setSound(false);render();}else{playTheme(a.id,true);render();}});bind('editHuman',editHuman);bind('resetAgents',()=>{S.agents=clone(AGENTS);render();});}
function editHuman(){let h=S.human;modal('Your spatial profile',`<p class="note">Adjust the profile inferred from your selections. These are design parameters, not a psychological assessment.</p>${CATS.map((k,i)=>`<div class="dim"><label>${title(k)}</label><span id="hi${i}">${h.interest[i]}</span><input type="range" data-hi="${i}" min="0" max="100" value="${h.interest[i]}"></div>`).join('')}${DIM.map((d,i)=>`<div class="dim"><label>${d[1]} → ${d[2]}</label><span id="hd${i}">${h.dims[i]}</span><input type="range" data-hd="${i}" min="0" max="100" value="${h.dims[i]}"></div>`).join('')}<div class="toolbar">${act('Save profile','saveHuman','primary')}${act('Use photo profile','autoHuman','ghost')}</div>`);$$('[data-hi]').forEach(e=>e.oninput=()=>$('#hi'+e.dataset.hi).textContent=e.value);$$('[data-hd]').forEach(e=>e.oninput=()=>$('#hd'+e.dataset.hd).textContent=e.value);bind('saveHuman',()=>{h.interest=$$('[data-hi]').map(e=>+e.value);h.dims=$$('[data-hd]').map(e=>+e.value);S.humanEdited=true;closeModal();render();});bind('autoHuman',()=>{S.humanEdited=false;updateHuman();closeModal();render();});}
function canvasHTML(label,foot,buttons){return `<div class="canvas-wrap"><canvas id="world" tabindex="0" aria-label="Interactive three-dimensional spatial model"></canvas><div class="canvas-tag">${label}</div><div id="spatialJournal" class="spatial-journal" hidden></div><div class="canvas-foot">${foot}</div><div class="canvas-right">${buttons.map(([id,label])=>`<button id="${id}">${label}</button>`).join('')}</div></div>`;}
function showSpatialJournal(n){let panel=$('#spatialJournal'),j=S.journey;if(!panel||!j)return;let notes=j.steps.flatMap(step=>(step.proposals||[]).filter(p=>p.choice===n.id).map(p=>({text:p.line,source:p.model||'Rule-based',round:step.round,agent:j.agents.find(a=>a.id===p.agent)?.short||p.agent}))).slice(-4);let reviews=S.reviews.filter(r=>r.node_id===n.id).slice(0,3);panel.hidden=false;panel.innerHTML=`<button id="closeJournal" class="journal-close" aria-label="Close journal">&times;</button><p class="eyebrow">SPATIAL JOURNAL / ${esc(n.location)}</p><h3>${esc(n.location)}</h3><p class="note">${esc(j.session_id?.slice(0,8)||'saved journey')}</p>${notes.map(q=>`<blockquote>${esc(q.text)}<small>${esc(q.agent)} / ${esc(q.source)} / ROUND ${q.round}</small></blockquote>`).join('')}${reviews.map(r=>`<blockquote>${esc(r.text)}<small>HUMAN REVIEW / ${new Date(r.created*1000).toLocaleDateString()}</small></blockquote>`).join('')||'<p class="note">No human review recorded here.</p>'}<label class="field">Add a human review<textarea id="journalReview" maxlength="1000" rows="2"></textarea></label><button class="textbtn" id="saveJournalReview">Save review</button> <button class="textbtn" id="journalInspect">Full archive record</button>`;bind('closeJournal',()=>{panel.hidden=true;});bind('journalInspect',()=>inspect(n));if(!j.session_id){$('#journalReview')?.closest('label')?.remove();$('#saveJournalReview')?.remove();}bind('saveJournalReview',async()=>{let text=$('#journalReview').value.trim();if(!text)return toast('Write a review first.');try{await S.memoryReady;await api('city/memory',{session_id:j.session_id,node_id:n.id,text});S.reviews=(await api('city')).memories;showSpatialJournal(n);toast('Human review saved.');}catch(e){toast('Review could not be saved: '+e.message);}});scene?.frameNode(n);}
function inferredTags(n){let d=n.dimensions||{},i=n.interests||{},tags=[];if(d.sensory>=60)tags.push('Quiet');if(d.sensory<=40)tags.push('Stimulating');if(d.scale<=40)tags.push('Open');if(d.scale>=60)tags.push('Enclosed');if(d.temporal>=60)tags.push('Restful');if(d.social>=60)tags.push('Solitary');if(d.social<=40)tags.push('Collective');if(i.nature>=65)tags.push('Natural');if(i.urban>=65)tags.push('Urban');if(i.adventure>=65)tags.push('Adventurous');return tags;}
function nodeDetail(n){return n?`<p class="eyebrow">ARCHIVE EXPERIENCE</p><img src="${esc(n.thumb)}" alt="Selected archive node"><h3>${esc(n.location)}</h3><p>${esc(n.caption||'No semantic annotation yet.')}</p><p class="note">${esc(n.source)}</p><p class="note">Model-inferred tags: ${esc(inferredTags(n).join(' ? ')||'Unclassified')}</p><p class="note">${S.reviews.filter(r=>r.node_id===n.id).length} human reviews</p>${n.dimensions?DIM.map(d=>meter(d[1]+' → '+d[2],n.dimensions[d[0]])).join(''):'<p class="note">This node is placed using pixel descriptors only.</p>'}<button class="textbtn" id="inspectNode">Inspect archive record ↗</button>`:'<p class="eyebrow">SELECT A NODE</p><h3>One point, one image.</h3><p>Orbit, zoom or click a point to reveal its source. Each plot represents an indexed archive experience.</p><p class="note">Select an overlay to see which photos best match a traveller.</p>'}
function atlasExplanation(){return S.atlasMode==='perception'?'Each point is an archive photo or video. Nearby points share similar estimated qualities.':'Each point is an archive photo or video. Districts group photos by category, and blue lines link stops.';}
function atlas(){let n=S.atlasPicked&&S.nodes.find(n=>n.id===S.atlasPicked);main.innerHTML=`<section class="section">${header('03 / THE LIVING ATLAS','A fictional<br>geography.','A city of archive districts, arranged from cached CLIP embedding projections. This is not a geographic map.',act('Start the journey','start','primary'))}<div class="banner">${status()}<span class="micro">ABSTRACT COORDINATES / NOT A MAP OF REAL DISTANCES</span></div><div class="scene-grid">${canvasHTML('ATLAS / 3D POINT FIELD','DRAG TO ORBIT · SCROLL TO ZOOM · CLICK A NODE',[['field','CITY'],['perception','PERCEPTION'],['top','TOP'],['resetAtlas','RESET'],['fullAtlas','FULLSCREEN']])}<aside class="panel"><label class="field">Agent preference overlay<select id="atlasAgent"><option value="">No overlay</option>${S.agents.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></label><label class="field">Minimum estimated fit <span id="thresholdValue">65</span><input id="atlasThreshold" type="range" min="0" max="100" value="65"></label><div id="agentRanking"></div><div id="nodePanel">${nodeDetail(n)}</div></aside></div><div class="axis-legend" id="atlasLegend" ${S.atlasMode==='perception'?'':'hidden'}><span><b>X</b> Open to enclosed</span><span><b>Y</b> Stimulating to quiet</span><span><b>Z</b> Moving to dwelling</span><span>Wider points indicate more individual spaces.</span></div><p class="note" id="atlasExplanation">${atlasExplanation()}</p></section>`;scene=new Scene($('#world'),S.nodes,{atlas:S.atlasSnapshot,selected:n?.id,onPick:n=>{S.atlasPicked=n.id;scene.setSelected(n.id);scene.frameNode(n);$('#nodePanel').innerHTML=nodeDetail(n);bind('inspectNode',()=>inspect(n));}});scene.setUrbanNetwork(S.nodes);scene.setAtlasMode(S.atlasMode);$('#atlasAgent').onchange=e=>{let {top,count,color}=scene.setPreferenceOverlay(S.agents.find(a=>a.id===e.target.value),+$('#atlasThreshold').value);let list=$('#agentRanking');list.innerHTML=e.target.value?`<p class="eyebrow atlas-fit-summary" style="--fit-color:#${color.toString(16).padStart(6,'0')}">${count} meet threshold. Top 10% by score shaded, with ties. Six strongest shown in solid colour.</p>`+top.map(x=>`<button class="atlas-result" data-atlas-result="${esc(x.node.id)}"><img src="${esc(x.node.thumb)}" alt=""><span>${esc(x.node.location)} / fit ${x.score}</span></button>`).join(''):'';$$('[data-atlas-result]').forEach(b=>b.onclick=()=>{let n=S.nodes.find(x=>x.id===b.dataset.atlasResult);if(n){S.atlasPicked=n.id;scene.setSelected(n.id);scene.frameNode(n);$('#nodePanel').innerHTML=nodeDetail(n);bind('inspectNode',()=>inspect(n));}});};$('#atlasThreshold').oninput=e=>{$('#thresholdValue').textContent=e.target.value;$('#atlasAgent').dispatchEvent(new Event('change'));};for(let mode of ['field','raster','fold','perception'])bind(mode,()=>{S.atlasMode=mode;scene.setAtlasMode(mode);$('#atlasLegend').hidden=mode!=='perception';$('#atlasExplanation').textContent=atlasExplanation();});bind('top',()=>scene.setMode('top'));bind('resetAtlas',()=>scene.setAtlasMode(S.atlasMode));bind('fullAtlas',()=>$('#world').parentElement.requestFullscreen?.());bind('inspectNode',()=>inspect(n));bind('start',()=>{if(S.journey&&!S.journey.done){goto('journey');return;}newJourney();});}
function travellers(){let list=[...S.companions].map(id=>S.agents.find(a=>a.id===id)).filter(Boolean);return S.mode==='experience'?[S.human,...list.slice(0,3)]:list;}
function shuffleJourneyStops(j,seed){
 const random=rand(seed),nodes=S.jNodes;
 const graph=buildUrbanGraph(nodes);
 const groups=new Map();
 for(const node of nodes){
  if(node.id===j.start)continue;
  if(!groups.has(node.location))groups.set(node.location,[]);
  groups.get(node.location).push(node);
 }
 const districts=[...groups.values()].map(nodes=>({nodes,order:random()})).sort((a,b)=>a.order-b.order);
 const plan=j.initialItineraries.you;
 const picked=[];
 let from=j.start;
 for(const {nodes} of districts){
  const node=nodes[Math.floor(random()*nodes.length)];
  const leg=shortestPath(graph,from,node.id);
  if(!Number.isFinite(leg.distance))continue;
  picked.push(node.id);
  from=node.id;
  if(picked.length===plan.stops.length)break;
 }
 const size=plan.stops.length;
 plan.stops=[...new Set([...picked,...plan.stops])].slice(0,size);
 plan.stops=orderStops(graph,plan.start,plan.stops);
 refreshStopLegs(j);
}
function refreshStopLegs(j){
 const plan=j.initialItineraries.you;
 const graph=buildUrbanGraph(S.jNodes),you=j.agents.find(a=>a.id==='you');
 plan.legs=plannedStopLegs(graph,plan.start,plan.stops).map(leg=>({...leg,fit:score(you,S.jNodes.find(node=>node.id===leg.to))}));
 plan.endpoint=plan.stops.at(-1);
 j.revisedItineraries.you=clone(plan);
}
function newJourney(options={}){
 const {mode=S.mode,agents=mode==='research'?S.agents:travellers()}=options;
 if(!agents.length){toast('Select at least one traveller.');goto('agents');return;}
 const annotated=S.nodes.filter(n=>n.interests&&n.dimensions&&n.pca);
 if(annotated.length<2){toast('At least two CLIP-scored experiences are needed.');return;}
 S.jNodes=clone(annotated);
 const j=startJourney(S.jNodes,agents,mode,S.seed);
 S.journey=j;
 if(mode==='experience')shuffleJourneyStops(j,S.seed);
 j.conditions={seed:S.seed,model:S.useAI?(S.config.ollama_model||'unconfigured'):'Rule-based',archiveExperiences:S.nodes.length,atlas:'atlas_snapshot.json',speakingOrder:agents.map(x=>x.id)};
 j.session_id=crypto.randomUUID();
 S.memoryReady=api('city/session',{id:j.session_id,journey:j});
 S.space=null;S.foldVariant=0;S.pending=null;S.intervention=false;S.sceneView=false;S.journeyMapMode='orbit';
 goto('journey');
 if(mode==='research')runAutomaticJourney(j);
}
async function runAutomaticJourney(j){
 j.running=true;
 const nodes=S.jNodes;
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 try{
  while(S.journey===j&&!j.done){
   await prepareTurn();
   if(S.journey!==j)break;
   await pause(1150);
   if(S.journey!==j)break;
   const round=S.pending;
   if(!round)break;
   const branches=splitProposals(round.ps);
   const meeting=automaticMeeting(j,nodes,branches);
   if(meeting)for(const proposal of branches)if(!round.cs.some(n=>n.id===proposal.choice)){
    const stop=nodes.find(n=>n.id===proposal.choice);
    if(stop)round.cs.push(stop);
   }
   applyDecision(j,nodes,round.cs,meeting?branches:round.ps,meeting?'split':'compromise',null,{meeting});
   const step=j.steps.at(-1);
   step.initialDisagreement=new Set(round.chat.filter(q=>q.phase==='proposal').map(q=>q.choice)).size>1;
   step.chat=[...round.chat,...(meeting?branches.filter(q=>q.line.startsWith('I can take a shorter solo stop')).map(q=>({...q,phase:'reply'})):[]),roundResult(step,nodes)];
   S.pending=null;
   if(S.page==='journey')render();
   await pause(1350);
  }
 }finally{
  j.running=false;
  if(j.done)api('experiment',{journey:j,nodes:nodes.map(({thumb,...n})=>n)}).catch(e=>console.error('Journal save failed',e));
  if(S.journey===j&&S.page==='journey')render();
 }
}
async function prepareTurn(reuse=false){let j=S.journey;if(!j||j.done||S.busy||!j.startApproved)return;let cs=reuse&&S.pending?S.pending.cs:candidates(j,S.jNodes),ps=proposals(j,cs);if(!reuse||!S.pending)S.pending={cs,ps,playerChoice:cs[0].id,playerMessage:'',chat:[]};else S.pending.ps=ps;if(j.mode==='experience'&&!reuse){const planned=j.initialItineraries?.you?.stops?.[j.round];
 const node=S.jNodes.find(n=>n.id===planned);
 const you=ps.find(p=>p.agent==='you');
 if(node&&!cs.some(n=>n.id===planned))cs.push(node);
 S.pending.playerChoice=node?.id||you?.choice||cs[0].id;}const pending=S.pending;
 if(j.rendezvous){
  const meet=S.jNodes.find(node=>node.id===j.rendezvous.nodeId);
  if(meet&&!cs.some(node=>node.id===meet.id))cs.push(meet);
  pending.playerChoice=j.rendezvous.nodeId;
  pending.explicitChoice=true;
 }
 const message=(proposal,phase)=>({agent:proposal.agent,choice:proposal.choice,line:proposal.line,model:proposal.model,phase});
 const initial=ps.map(proposal=>({...proposal}));
 const rules=discussRound(j,cs,initial,reuse?pending.playerChoice:null);
 const recordReplies=replies=>{
  pending.chat.push(...replies.map(reply=>message(reply,'reply')));
  if(j.mode==='experience')pending.meeting=planReunion(j,S.jNodes,splitProposals(pending.ps),pending.playerChoice);
  if(S.journey===j&&S.page==='journey')render();
 };
 if(!reuse){
  if(j.rendezvous)pending.chat.push({agent:'system',line:'Meet here as agreed.',choice:j.rendezvous.nodeId});
  pending.chat.push(...initial.filter(q=>q.agent!=='you').map(q=>message(q,'proposal')));
 }
 if(!S.useAI||j.rendezvous){
  pending.ps=rules.proposals;
  recordReplies(rules.replies);return;
 }
 S.busy=true;if(S.page==='journey')render();
 const makeBody=(a,p,args,phase)=>({phase,agent:{id:a.id,name:a.name,description:a.desc,interest:Object.fromEntries(CATS.map((k,i)=>[k,a.interest[i]])),dimensions:Object.fromEntries(DIM.map((d,i)=>[d[0],a.dims[i]]))},rankedInterests:CATS.map((name,i)=>({name,value:a.interest[i]})).sort((x,y)=>y.value-x.value),originalItinerary:j.initialItineraries?.[a.id],currentPosition:j.current[a.id],remainingItinerary:j.revisedItineraries?.[a.id],previouslyVisited:j.visited,concessions:j.stats[a.id].compromises,otherProposals:ps.filter(q=>q.agent!==a.id).map(q=>({agent:q.agent,choice:q.originalChoice})),independentRanking:p.ranking,requiredChoice:phase==='initial'?p.originalChoice:null,event:eventFor(j),humanMessage:phase==='negotiation'?pending.playerMessage||'':'',humanChoice:reuse?pending.playerChoice:null,conversation:phase==='negotiation'?pending.chat.slice(-12):[],choices:cs.map(n=>({id:n.id,location:n.location,date:n.date,affinity:score(a,n),interests:n.interests,dimensions:n.dimensions,humanReviews:S.reviews.filter(r=>r.node_id===n.id).slice(0,3).map(r=>r.text)})),history:phase==='negotiation'?j.steps.map(s=>({event:s.event,decision:s.decision,chosen:s.chosen})):[],currentArguments:args,round:j.round+1});
 let args=initial.filter(q=>q.agent!=='you').map(q=>({agent:j.agents.find(a=>a.id===q.agent).name,choice:q.choice,line:q.line,phase:'proposal'}));for(let i=0;i<ps.length;i++){let a=j.agents[i],p=ps[i];if(a.id==='you')continue;try{let out=await api('negotiate',makeBody(a,p,args,'negotiation'));if(S.pending!==pending||S.journey!==j)return;let norm=t=>t.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);let similar=(x,y)=>{let aa=new Set(norm(x)),bb=new Set(norm(y)),over=[...aa].filter(v=>bb.has(v)).length;return over/Math.max(1,aa.size+bb.size-over)>.72;};if((!j.rendezvous&&!acceptsAlternative(a,p,out.choice,reuse))||!out.line||/^[a-f0-9]{20,}$/i.test(out.line.trim())||/independentRanking|currentArguments|humanMessage|speaker_id/i.test(out.line)||args.some(q=>similar(q.line,out.line))||/\b[^\s]+\.(jpg|jpeg|png|heic|mov|mp4)\b/i.test(out.line))throw Error('Duplicate or unverified filename');p.choice=out.choice;p.line=out.line;p.model=out.model;}catch(e){if(S.pending!==pending||S.journey!==j)return;Object.assign(p,rules.proposals[i]);p.error=e.message;}args.push({agent:a.name,choice:p.choice,line:p.line,source:p.model});}S.busy=false;recordReplies(ps.filter(q=>q.agent!=='you'));}
function itineraryMetrics(j){
 const graph=buildUrbanGraph(S.jNodes);
 return `<table class="metrics-table route-comparison"><thead><tr><th>Traveller</th><th>Planned / walked</th><th>Planned / actual fit</th><th>Repeat edges</th></tr></thead><tbody>${j.agents.map(a=>{
  const m=routeMetrics(j,a.id,graph,S.jNodes),legs=j.initialItineraries?.[a.id]?.legs||[];
  return `<tr><th scope="row">${esc(a.short)}</th><td>${Math.round(legs.reduce((n,l)=>n+l.distance,0))} / ${Math.round(m.distance)}</td><td>${Math.round(average(legs.map(l=>l.fit))||0)} / ${Math.round(m.preferenceFit)}</td><td>${m.repeatedEdges}</td></tr>`;
 }).join('')}</tbody></table><p class="note">Distances are walking units in the fictional network.</p>`;
}
function journeyOutcome(j){
 const splits=j.steps.filter(step=>step.separated).length;
 const meetings=j.steps.filter(step=>step.rejoined).length;
 const activityCount=new Set(j.steps.flatMap(step=>Object.values(step.activities||{}))).size;
 return `<p class="journey-outcome">${j.steps.length-splits} shared rounds &middot; ${splits} split rounds &middot; ${meetings} ${meetings===1?'reunion':'reunions'}${activityCount?' &middot; '+activityCount+' activities':''}</p>`;
}
function splitProposals(proposals){
 return proposals.map(p=>({...p,choice:p.originalChoice||p.choice}));
}
function reunionOffer(j,p){
 if(j.rendezvous)return `<p class="meet-up-note">Meet at <b>${esc(nodeName(j.rendezvous.nodeId))}</b> this round.</p>`;
 if(!p.meeting)return '';
 return `<div class="meet-up-note"><p>Visit separate stops, then meet at <b>${esc(nodeName(p.meeting.nodeId))}</b> in round ${p.meeting.round}.</p><button class="textbtn" data-decision="split" ${S.busy?'disabled':''}>Split and meet next round</button></div>`;
}
function updateMeetingOffer(j,p){
 p.meeting=planReunion(j,S.jNodes,splitProposals(p.ps),p.playerChoice);
 const container=$('#reunionOffer');
 if(container)container.innerHTML=reunionOffer(j,p);
}

const initialPhotoTurns = {'6f595399d4c9c230cea6f8c3': 3, '8d366136c077f015589f90c0': 3, '0945f6fa781565d5203e9a46': 3};
function photoTurns(node) {
 const saved = localStorage.getItem('journey-photo-turn:' + node.id);
 return saved === null ? (initialPhotoTurns[node.id] || 0) : Number(saved);
}
function journeyPhoto(node) {
 const turns=photoTurns(node);
 const width=node.width||4, height=node.height||3;
 const ratio=turns%2 ? height/width : width/height;
 return `<span class="journey-photo" style="--photo-ratio:${ratio}"><img src="${esc(node.thumb)}" alt="" draggable="false" ${turns%2?'class="quarter-turn"':''} style="--angle:${turns*90}deg"></span>`;
}
document.addEventListener('load',event=>{
 const image=event.target;
 if(!(image instanceof HTMLImageElement)||!image.parentElement?.classList.contains('journey-photo')||!image.naturalHeight)return;
 const ratio=image.naturalWidth/image.naturalHeight;
 image.parentElement.style.setProperty('--photo-ratio',image.classList.contains('quarter-turn')?1/ratio:ratio);
},true);
function showJourneyPhoto(node) {
 let rotated=false;
 const draw=()=>{
  modal(node.location,`<div id="photoZoomStage" class="journey-lightbox" tabindex="0" aria-label="Photo viewer. Scroll to zoom, drag to pan."><div id="photoZoomLayer">${journeyPhoto(node)}</div></div><div class="photo-viewer-tools"><div><button type="button" id="photoZoomOut" aria-label="Zoom out">&#8722;</button><button type="button" id="photoZoomReset" aria-label="Reset zoom">100%</button><button type="button" id="photoZoomIn" aria-label="Zoom in">+</button></div><button class="textbtn" id="rotateJourneyPhoto">Rotate photo 90&deg;</button></div>`);
  const stage=$('#photoZoomStage'), layer=$('#photoZoomLayer'), image=$('.journey-lightbox img');
  if(node.kind!=='video' && /\.(jpe?g|png|webp|gif)$/i.test(node.name)){
   image.onerror=()=>{image.onerror=null;image.src=node.thumb;};
   image.src='/original/'+encodeURIComponent(node.id);
  }
  let scale=1,x=0,y=0,drag;
  function update(){
   const limitX=Math.max(0,(layer.offsetWidth*scale-stage.clientWidth)/2);
   const limitY=Math.max(0,(layer.offsetHeight*scale-stage.clientHeight)/2);
   x=Math.max(-limitX,Math.min(limitX,x));
   y=Math.max(-limitY,Math.min(limitY,y));
   stage.classList.toggle('is-zoomed',scale>1);
   layer.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
   $('#photoZoomReset').textContent=Math.round(scale*100)+'%';
   $('#photoZoomOut').disabled=scale===1;
   $('#photoZoomIn').disabled=scale===5;
  }
  function zoom(value,anchorX=0,anchorY=0){
   const next=Math.max(1,Math.min(5,value)),factor=next/scale;
   x=anchorX+(x-anchorX)*factor;
   y=anchorY+(y-anchorY)*factor;
   scale=next;
   update();
  }
  stage.addEventListener('wheel',event=>{
   event.preventDefault();
   event.stopPropagation();
   const rect=stage.getBoundingClientRect();
   const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?stage.clientHeight:1);
   zoom(scale*Math.exp(-delta*.002),event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2);
  },{passive:false});
  stage.onpointerdown=event=>{
   if(event.button!==0||scale===1)return;
   stage.setPointerCapture(event.pointerId);
   drag={x:event.clientX-x,y:event.clientY-y};
  };
  stage.onpointermove=event=>{if(drag){x=event.clientX-drag.x;y=event.clientY-drag.y;update();}};
  stage.onlostpointercapture=()=>{drag=null;};
  stage.onkeydown=event=>{
   if(!['+','=','-','0'].includes(event.key))return;
   event.preventDefault();
   zoom(event.key==='0'?1:event.key==='-'?scale/1.3:scale*1.3);
  };
  bind('photoZoomIn',()=>zoom(scale*1.3));
  bind('photoZoomOut',()=>zoom(scale/1.3));
  bind('photoZoomReset',()=>zoom(1));
  bind('rotateJourneyPhoto',()=>{
   localStorage.setItem('journey-photo-turn:'+node.id,(photoTurns(node)+1)%4);
   rotated=true;
   draw();
  });
  update();
 };
 dialog.addEventListener('close',()=>{if(rotated&&S.page==='journey')render();},{once:true});
 draw();
}

const moodTags=[
 ['Calm','a peaceful photograph of still water, soft light and a quiet open landscape',/\b(calm|chill|relaxed?|peaceful|serene|quiet)\b|\u653e\u677e|\u5b89\u9759|\u5e73\u9759|\u6cbb\u6108/i],
 ['Nostalgic','a nostalgic photograph of old streets, warm evening light and familiar places',/\b(nostalgic|nostalgia|memory)\b|\u6000\u65e7|\u56de\u5fc6/i],
 ['Lonely','a solitary, quiet photograph of an empty path or a lone figure in a vast space',/\b(lonely|loneliness|solitary|melancholy)\b|\u5b64\u72ec|\u4f24\u611f/i],
 ['Joyful','a joyful photograph of bright colors, sunshine, and lively activity',/\b(joyful|happy|cheerful)\b|\u5feb\u4e50|\u5f00\u5fc3/i],
 ['Energetic','a vivid photograph of crowds, movement and bright city lights',/\b(energetic|lively|exciting)\b|\u70ed\u95f9|\u6d3b\u529b/i],
 ['Dreamy','a dreamy photograph of mist, luminous skies and soft tones',/\b(dreamy|dreamlike|ethereal)\b|\u68a6\u5e7b|\u6d6a\u6f2b/i],
];
function archiveGalleryItems(pool){
 const districts=new Map();
 for(const node of pool){
  if(!districts.has(node.location))districts.set(node.location,[]);
  districts.get(node.location).push(node);
 }
 const items=[];
 for(let i=0;items.length<pool.length;i++){
  for(const nodes of districts.values())if(nodes[i])items.push(nodes[i]);
 }
 return items;
}
function openJourneyGallery(title,pool,select){
 const locations=[...new Set(pool.map(n=>n.location))].sort();
 const browse=archiveGalleryItems(pool);
 const byId=new Map(pool.map(node=>[node.id,node]));
 modal(title,`<form id="gallerySearch" class="gallery-search"><label class="sr-only" for="destinationSearch">Search photographs by mood or description</label><input id="destinationSearch" type="search" maxlength="180" placeholder="Try chill, empty streets, or warm lights"><button class="action primary">Search photos</button></form><div class="gallery-tags" aria-label="Mood tags">${moodTags.map(([label],index)=>`<button type="button" data-mood="${index}">#${label}</button>`).join('')}</div><div class="gallery-filters"><label>District <select id="stopDistrict"><option value="">All districts</option>${locations.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></label><button class="textbtn" id="resetGallerySearch" hidden>Clear search</button><button class="textbtn" id="galleryView">List view</button></div><p id="galleryHint" class="note" role="status"></p><div id="stopGallery" tabindex="0" aria-label="Photo gallery"></div><div class="gallery-pages"><button class="textbtn" id="galleryPrev">Previous photos</button><span id="galleryPage"></span><button class="textbtn" id="galleryNext">More photos</button></div>`);
 let page=0, sphere=true, matches=null, activeMood=-1, status='';
 const gallery=$('#stopGallery'), district=$('#stopDistrict'), input=$('#destinationSearch'), size=32;
 const request=new AbortController();
 const choose=node=>{closeModal();select(node);};
 function draw(){
  const location=district.value, source=matches||browse;
  const items=location?source.filter(n=>n.location===location):source;
  const pages=Math.max(1,Math.ceil(items.length/size));
  const current=items.slice(page*size,(page+1)*size);
  gallery.className=sphere?'photo-sphere':'gallery-list';
  const hint=current.length?(sphere?'Drag to rotate. Click a photo to select it.':'Click a photo to select it.'):'';
  $('#galleryHint').textContent=[status,matches!==null?items.length+' matches.':'',items.length?hint:'No photos in this view.'].filter(Boolean).join(' ');
  $('#galleryPage').textContent=(page+1)+' / '+pages;
  $('#galleryPrev').disabled=page===0;
  $('#galleryNext').disabled=page+1===pages;
  if(sphere)mountPhotoSphere(gallery,current,{photo:journeyPhoto,label:(node,i)=>node.location+' / Photo '+(page*size+i+1),select:choose});
  else{
   gallery.onpointerdown=gallery.onpointermove=gallery.onpointerup=gallery.onpointercancel=gallery.onkeydown=null;
   gallery.innerHTML=current.map((node,i)=>`<button class="destination-card" data-gallery-index="${i}">${journeyPhoto(node)}<span>${esc(node.location)}</span></button>`).join('');
   gallery.querySelectorAll('button').forEach(button=>button.onclick=()=>choose(current[Number(button.dataset.galleryIndex)]));
  }
 }
 let searchId=0;
 function markMood(index){
  activeMood=index;
  $$('[data-mood]').forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.mood)===activeMood));
 }
 async function search(index=-1){
  const id=++searchId, typed=input.value.trim();
  if(!typed){
   matches=null;status='';page=0;markMood(-1);$('#resetGallerySearch').hidden=true;draw();return;
  }
  markMood(index);
  const mood=index>=0?moodTags[index]:moodTags.find(([,,pattern])=>pattern.test(typed));
  const exactMood=mood&&mood[2].exec(typed)?.[0].toLowerCase()===typed.replace(/^#/,'').toLowerCase();
  const query=index>=0||exactMood?mood[1]:mood?typed+'. '+mood[1]:typed;
  status='Searching photos with CLIP...';
  $('#resetGallerySearch').hidden=false;
  draw();
  try{
   const result=await api('semantic-search',{query});
   if(request.signal.aborted||id!==searchId)return;
   matches=result.results.map(result=>byId.get(result.id)).filter(Boolean);
   if(!matches.length)status='No matching archive photos.';
   else status='';
   if(district.value&&!matches.some(node=>node.location===district.value))district.value='';
  }catch(error){
   if(request.signal.aborted||id!==searchId)return;
   matches=null;
   status='Photo search unavailable. You can still browse the archive.';
  }
  page=0;draw();
 }
 const resize=new ResizeObserver(()=>{if(sphere&&gallery.clientWidth)draw();});
 resize.observe(gallery);
 dialog.addEventListener('close',()=>{request.abort();resize.disconnect();},{once:true});
 $('#gallerySearch').onsubmit=event=>{event.preventDefault();search();};
 $$('[data-mood]').forEach(button=>button.onclick=()=>{
  const index=Number(button.dataset.mood);
  input.value=moodTags[index][0];
  search(index);
 });
 bind('resetGallerySearch',()=>{input.value='';search();});
 bind('galleryPrev',()=>{page--;draw();});
 bind('galleryNext',()=>{page++;draw();});
 bind('galleryView',()=>{sphere=!sphere;$('#galleryView').textContent=sphere?'List view':'Sphere view';draw();});
 district.onchange=()=>{page=0;draw();};
 markMood(-1);draw();
}
function editJourneyStop(j,index){
 const stops=j.initialItineraries.you.stops;
 const agent=j.agents.find(a=>a.id==='you');
 const pool=S.jNodes.filter(n=>n.id!==j.start&&!stops.includes(n.id)).sort((a,b)=>score(agent,b)-score(agent,a));
 openJourneyGallery('Replace stop '+(index+1),pool,node=>{stops[index]=node.id;render();});
}

function wireStopSorting(j) {
 const container=$('.stop-cards');
 if(!container)return;
 const stops=j.initialItineraries.you.stops;
 function move(from,to) {
  if(from===to||to<0||to>=stops.length)return;
  stops.splice(to,0,stops.splice(from,1)[0]);
  render();
  document.querySelector(`[data-grab-stop="${to}"]`)?.focus({preventScroll:true});
 }
 container.querySelectorAll('[data-grab-stop]').forEach(handle=>{
  const from=Number(handle.dataset.grabStop);
  let target;
  const highlight=card=>{
   target?.classList.remove('drop-stop');
   target=card;
   target?.classList.add('drop-stop');
  };
  handle.onpointerdown=event=>{
   if(event.button!==0||!event.isPrimary)return;
   handle.setPointerCapture(event.pointerId);
   highlight(handle.closest('.stop-card'));
  };
  handle.onpointermove=event=>{
   if(handle.hasPointerCapture(event.pointerId)){
    const card=document.elementFromPoint(event.clientX,event.clientY)?.closest('.stop-card');
    highlight(card&&container.contains(card)?card:null);
   }
  };
  handle.onpointerup=()=>{
   if(target){const to=Number(target.dataset.stopIndex);highlight(null);move(from,to);}
  };
  handle.onlostpointercapture=()=>highlight(null);
  handle.onkeydown=event=>{
   const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[event.key];
   if(!offset)return;
   event.preventDefault();
   move(from,from+offset);
  };
 });
}
function chatPanel(j,p) {
 const history=[...j.steps.flatMap(step=>step.chat||[]),...p.chat];
 const participants=j.agents.filter(agent=>agent.id!=='you');
 const heading=participants.length>1?'Group chat':participants[0]?.name||'Travel notes';
 return `<section class="journey-chat"><header><h3>${esc(heading)}</h3>${participants.length>1?`<p>${esc(participants.map(a=>a.short).join(', '))}</p>`:''}</header><div class="chat-history" id="chatHistory" role="log" aria-label="Journey conversation">${history.map(message=>{
  const node=message.choice&&S.jNodes.find(n=>n.id===message.choice);
  return `<article class="chat-bubble ${message.agent==='you'?'outgoing':message.agent==='system'?'chat-event':''}"><b>${esc(j.agents.find(a=>a.id===message.agent)?.short||'Journey')}</b><p>${esc(message.line)}</p>${node?`<button type="button" class="chat-proposal" data-destination="${esc(node.id)}">${journeyPhoto(node)}<span>${esc(node.location)}</span></button>`:''}</article>`;
 }).join('')}${S.busy?'<p class="note" role="status">Waiting for replies...</p>':''}</div>
 ${j.mode==='experience'&&!j.done?`<div class="chat-next"><div class="chat-next-heading"><b>${j.rendezvous?'Meeting point':'Next stop ? S'+(j.round+1)}</b><button type="button" id="browseJourneyPhotos" class="textbtn" ${S.busy||j.rendezvous?'disabled':''}>Browse photos</button></div><div id="choicePreview">${choicePreview(p.playerChoice)}</div>
 <button type="button" class="action primary" data-decision="follow">${j.rendezvous?'Meet here':'Confirm my next stop'}</button>${j.rendezvous?'':'<small>Companions can follow or take their own route.</small>'}<div id="reunionOffer">${reunionOffer(j,p)}</div></div>
 <form id="chatComposer"><label class="sr-only" for="playerMessage">Message</label><input id="playerMessage" maxlength="350" placeholder="${participants.length?'Message your companions':'Write a travel note'}" ${S.busy?'disabled':''} required><button class="action ghost" ${S.busy?'disabled':''}>Send</button></form>`:''}</section>`;
}

function journeyMapLegend(j){
 const stops=j.steps.length?j.steps.map(step=>[step.round,[...new Set(Object.values(step.chosen).map(nodeName))]]):
  (j.initialItineraries?.you?.stops||[]).map((id,index)=>[index+1,[nodeName(id)]]);
 return `<div class="journey-map"><div class="route-legend" aria-label="Route colours">${j.agents.map(a=>`<button class="route-focus" data-route-focus="${esc(a.id)}" aria-pressed="${((j.agents.some(a=>a.id===S.routeFocus)?S.routeFocus:j.agents[0]?.id))===a.id}"><i style="--route-color:${JOURNEY_COLORS[a.id]}"></i>${esc(a.short)}</button>`).join('')}<span class="route-context">Pale dots = archive locations</span></div><p class="note route-mode"><b>Pale lines:</b> walkable links in the fictional map. Nearby points can have a direct link; other trips follow connected streets.</p><p class="note route-mode">${j.round?(S.woven?'Woven routes: curved and offset to separate overlapping journeys.':'Analytical routes: straight segments follow the recorded graph links.'):'Dashed lines show planned routes. Stop numbers mark your itinerary.'}</p>${stops.length?`<details class="route-stops"><summary>Stop names</summary><ol>${stops.map(([number,names])=>`<li><b>S${number}</b> ${esc(names.join(' / '))}</li>`).join('')}</ol></details>`:''}</div>`;
}
function itineraryPanel(j){
 if(j.round||!j.initialItineraries)return '';
 const editing=j.mode==='experience'&&!j.startApproved;
 const routes=`<details class="journey-route-summary"><summary>Original routes</summary>${j.agents.map(a=>{
  const plan=j.initialItineraries[a.id];
  const places=plan.stops.map(nodeName);
  const districts=places.filter((place,index)=>place!==places[index-1]);
  return `<p><b>${esc(a.short)}</b> &middot; ${esc(districts.join(' / '))}</p>`;
 }).join('')}</details>`;
 if(!editing)return routes;
 return `<section class="itinerary-panel"><h3>Your six stops</h3><p class="note">Drag the grip to reorder. Choose Replace photo to open the gallery.</p><div class="stop-cards">${j.initialItineraries.you.stops.map((id,index)=>{
  const node=S.jNodes.find(n=>n.id===id);
  return `<article class="stop-card" data-stop-index="${index}"><div class="stop-heading"><b>Stop ${index+1}</b><button class="stop-grip" data-grab-stop="${index}" aria-label="Reorder stop ${index+1}" title="Drag to reorder, or use the arrow keys">&#8942;&#8942;</button></div><button class="stop-photo-button" data-edit-stop="${index}" aria-label="Replace photo at stop ${index+1}">${journeyPhoto(node)}<span class="stop-location">${esc(node.location)}</span><span class="replace-photo">Replace photo</span></button></article>`;
 }).join('')}</div><div class="toolbar itinerary-actions"><button class="action primary" id="approveItinerary">Depart</button><button class="textbtn" id="shuffleJourneyStops">Shuffle stops</button><button class="textbtn" id="optimizeStops">Reduce backtracking</button></div>${routes}</section>`;
}
function journey(){let j=S.journey;if(!j){main.innerHTML=`<section class="section">${header('04 / THE NEGOTIATED JOURNEY','Together,<br>or apart?','Watch the four agents negotiate a route, or join a journey yourself.',act('Watch four agents','beginAuto','primary'))}${status()}<p class="intro">${travellers().map(a=>a.name).join(' · ')||'No travellers selected'}</p><div class="toolbar">${act('Plan my journey','begin','ghost')}${act('Configure travellers','configAgents','ghost')}${act('Run all 15 AI combinations','allCombos','ghost')}</div><p class="note">Batch runs use repeatable rule-based decisions, not Ollama. A route has six rounds; a reunion is chosen only when it is reasonably reachable.</p></section>`;bind('beginAuto',()=>newJourney({mode:'research',agents:S.agents}));bind('begin',()=>newJourney({mode:'experience',agents:[S.human,...[...S.companions].map(id=>S.agents.find(a=>a.id===id)).filter(Boolean).slice(0,3)]}));bind('configAgents',()=>goto('agents'));bind('allCombos',batchExperiments);return;}let p=S.pending,round=j.round;let current=Object.fromEntries(j.agents.map(a=>[a.id,a]));let source=S.jNodes.every(n=>n.interests&&n.dimensions)?'ANNOTATED NODES':'RAW NODES / NEUTRAL FIT';main.innerHTML=`<section class="section">${header('04 / THE NEGOTIATED JOURNEY',j.done?'A journey<br>in traces.':'Together,<br>or apart?',j.done?'The route is complete. The architecture can now emerge from the choices you made.':eventFor(j),j.done?act('Enter the space','generate','primary'):act('New journey','restart','ghost'))}<div class="banner"><span class="mode">${j.mode==='experience'?'EXPERIENCE':'RESEARCH'} / ${S.useAI?'OLLAMA / '+esc(S.config.ollama_model||'NOT CONFIGURED')+' WITH RULE FALLBACK':'RULE-BASED AGENTS'} · ${j.agents.length} TRAVELLER(S) · ${S.demo?'SYNTHETIC / ':''}${source}</span><span class="micro">ROUND ${Math.min(round+1,j.max)} / ${j.max}</span></div>${itineraryPanel(j)}${j.round&&j.revisedItineraries?`<details class="itinerary-panel"><summary>Original intentions and revised remaining plans</summary>${j.agents.map(a=>`<p><b>${esc(a.short)}</b><br>Original: ${(j.initialItineraries?.[a.id]?.stops||[]).map(nodeName).filter((name,index,all)=>name!==all[index-1]).map(esc).join(' / ')}<br>Remaining: ${(j.revisedItineraries?.[a.id]?.stops||[]).map(nodeName).filter((name,index,all)=>name!==all[index-1]).map(esc).join(' / ')||'Journey complete'}</p>`).join('')}</details>`:''}<div class="scene-grid"><div>${canvasHTML('JOURNEY / '+(j.done?'COMPLETE':'ACT '+(j.agents.length===1?'I':j.agents.length===2?'II':j.agents.length===3?'III':'IV')),'DRAG TO ORBIT · SCROLL TO ZOOM',[['orbit','ORBIT'],['top','TOP'],...(S.sceneView?[['walk','WALK'],['replay','GUIDED']]:[]),...(S.sceneView?[]:[['routeStyle',S.woven?'ANALYTICAL ROUTES':'WOVEN ROUTES']]),['enterScene',S.sceneView?'RETURN TO MAP':'ENTER SCENE']])}${S.sceneView?'':journeyMapLegend(j)}</div><aside class="panel"><div class="timeline">${Array.from({length:j.max},(_,i)=>`<i class="${i<round?'on':''}"></i>`).join('')}</div>${j.done?`<h3>Journey complete.</h3>${journeyOutcome(j)}${metrics(j)}<p class="eyebrow">ORIGINAL AND COMPLETED ROUTES</p>${itineraryMetrics(j)}<div class="rule"></div>${act('Export journal','exportJourney','ghost')}<p class="note">Save the route, decisions and conversation as JSON.</p>${chatPanel(j,{chat:[]})}`:j.mode==='experience'&&!j.startApproved?'<p class="note">Your conversation starts when you depart.</p>':j.mode==='experience'&&p?`${chatPanel(j,p)}`:`${chatPanel(j,p||{chat:[]})}<p class="note" role="status">The agents choose the next stop together.</p>`}</aside></div><div class="rule"></div><p class="eyebrow">FIELD JOURNAL / ${j.steps.length} EVENTS</p>${j.steps.slice().reverse().map(step=>journeyJournalEntry(step,current)).join('')||'<p class="note">Your decisions will appear here.</p>'}</section>`;scene=new Scene($('#world'),S.sceneView?[]:S.jNodes,{onPick:n=>{if(S.sceneView)showSpatialJournal(n);else if(S.pending&&j.mode==='experience'&&$('#choicePreview')&&!S.busy&&!j.rendezvous){S.pending.playerChoice=n.id;S.pending.explicitChoice=true;if(!S.pending.cs.some(x=>x.id===n.id))S.pending.cs.push(n);scene.setSelected(n.id);$('#choicePreview').innerHTML=choicePreview(n.id);updateMeetingOffer(j,S.pending);}else inspect(n);}});if(S.sceneView){scene.setGeometry(geometry(j,S.jNodes));scene.setPhotographs(j,S.jNodes);}else{scene.setUrbanNetwork(S.jNodes);scene.setJourney(j,!S.woven);scene.focusJourneyRoute(j.agents.some(a=>a.id===S.routeFocus)?S.routeFocus:j.agents[0]?.id);if(S.journeyMapMode==='top')scene.setMode('top');}$$('[data-edit-stop]').forEach(b=>b.onclick=()=>editJourneyStop(j,Number(b.dataset.editStop)));wireStopSorting(j);bind('shuffleJourneyStops',()=>{
 j.shuffleCount=(j.shuffleCount||0)+1;
 shuffleJourneyStops(j,(S.seed+j.shuffleCount*2654435761)>>>0);
 render();
});bind('optimizeStops',()=>{
 const plan=j.initialItineraries.you;
 plan.stops=orderStops(buildUrbanGraph(S.jNodes),plan.start,plan.stops);
 refreshStopLegs(j);render();
});bind('approveItinerary',()=>{let plan=j.initialItineraries.you,stops=plan?.stops||[];if(new Set(stops).size!==stops.length){toast('Choose a different destination for each stop.');return;}if(plan)refreshStopLegs(j);j.startApproved=true;S.pending=null;prepareTurn();});bind('routeStyle',()=>{S.woven=!S.woven;render();});bind('enterScene',()=>{S.sceneView=!S.sceneView;render();});bind('walk',()=>scene.setMode('walk'));bind('replay',()=>scene.setMode('replay'));bind('orbit',()=>{S.journeyMapMode='orbit';scene.setMode('orbit');});bind('top',()=>{S.journeyMapMode='top';scene.setMode('top');});if($('#restart'))$('#restart').disabled=!!j.running||S.busy;bind('restart',()=>{if(confirm('Start a new journey and replace the current one?'))newJourney({mode:j.mode,agents:j.mode==='research'?j.agents:travellers()});});bind('generate',()=>goto('space'));bind('exportJourney',()=>download('journey.json',JSON.stringify({journey:j,nodes:S.jNodes.map(({thumb,...n})=>n)},null,2),'application/json'));bind('prepare',()=>prepareTurn());const chat=$('#chatHistory');if(chat)chat.scrollTop=chat.scrollHeight;
 if($('#chatComposer'))$('#chatComposer').onsubmit=event=>{
  event.preventDefault();
  const message=$('#playerMessage').value.trim();
  if(!message||S.busy)return;
  p.playerMessage=message;
  p.chat.push({agent:'you',line:message,choice:p.playerChoice});
  if(j.agents.length===1){render();return;}
  prepareTurn(true);
 };
 $('.journey-chat')?.addEventListener('click',event=>{
  const preview=event.target.closest('[data-enlarge-stop]');
  if(preview){const node=S.jNodes.find(n=>n.id===preview.dataset.enlargeStop);if(node){scene?.highlightJourneyPoint(node.id);showJourneyPhoto(node);}}
 });
 function selectJourneyDestination(n){
  scene?.highlightJourneyPoint(n.id);
  if(!p||!$('#choicePreview')||S.busy||j.rendezvous)return;
  if(!p.cs.some(x=>x.id===n.id))p.cs.push(n);
  p.playerChoice=n.id;
  p.explicitChoice=true;
  $('#choicePreview').innerHTML=choicePreview(n.id);

  updateMeetingOffer(j,p);
 }
 $$('[data-destination]').forEach(button=>button.onclick=()=>{
  const node=S.jNodes.find(n=>n.id===button.dataset.destination);
  if(node)selectJourneyDestination(node);
 });
 bind('browseJourneyPhotos',()=>openJourneyGallery('Choose the next stop',S.jNodes,selectJourneyDestination));
 const journeyPanel=$('.journey-chat');
 journeyPanel?.addEventListener('click',event=>{
  const button=event.target.closest('[data-decision]');
  if(!button||!p||S.pending!==p||!j.startApproved)return;
  if(S.busy&&button.dataset.decision!=='follow')return;
  let decision=button.dataset.decision;
  if(decision==='follow'&&!j.rendezvous)decision='personal';
  const branches=decision==='split'?splitProposals(p.ps):p.ps;
  const round=j.round;
  try{
   applyDecision(j,S.jNodes,p.cs,branches,decision,j.mode==='experience'?p.playerChoice:null,{meeting:p.meeting});
  }catch(error){
   console.error('Could not confirm the stop',error);
   if(j.round===round){toast('Could not confirm this stop. '+error.message);return;}
  }
  if(j.round===round){toast('This stop could not be confirmed.');return;}
 if(p.playerMessage)j.steps.at(-1).playerMessage=p.playerMessage;
 const step=j.steps.at(-1);
 step.initialDisagreement=new Set(p.chat.filter(q=>q.phase==='proposal').map(q=>q.choice).concat(j.mode==='experience'?[p.playerChoice]:[])).size>1;
 step.chat=[...p.chat,roundResult(step)];
 S.busy=false;S.pending=null;api('experiment',{journey:j,nodes:S.jNodes.map(({thumb,...n})=>n)}).catch(e=>console.error('Journal save failed',e));render();if(!j.done)prepareTurn();});}
function journeyJournalEntry(step,travellers){
 const heading=[step.conflict||step.initialDisagreement?'Disagreement':'Alignment',step.separated?'Split stops':'',step.rejoined?'Reunion':''].filter(Boolean).join(' / ');
 const meeting=step.rendezvous?.status==='planned'?`<p>Meet in round ${step.rendezvous.round} at ${esc(nodeName(step.rendezvous.nodeId))}.</p>`:'';
 const places=Object.entries(step.chosen).map(([id,nodeId])=>`<p><b>${esc(travellers[id]?.short||id)}</b> &middot; ${esc(nodeName(nodeId))}${step.activities?.[id]?' &middot; '+esc(step.activities[id]):''}</p>`).join('');
 const costs=Object.entries(step.evidence||{}).map(([id,e])=>`<p class="note">${esc(travellers[id]?.short||id)}: fit ${Math.round(e.fit)}, walked ${Math.round(e.distance)}, detour ${Math.round(e.detour)}, repeat edges ${e.repeatedEdges}.</p>`).join('');
 return `<div class="line journey-journal-entry"><span class="name">S${step.round} / ${heading}</span>${places}${meeting}${step.reunionReason?`<p>${esc(step.reunionReason)}</p>`:''}<details><summary>Walking and fit details</summary>${costs}</details></div>`;
}
function roundResult(step,nodes=S.jNodes){
 const names=[...new Set(Object.values(step.chosen).map(id=>nodes.find(node=>node.id===id)?.location||'Archive experience'))];
 const activities=[...new Set(Object.values(step.activities||{}))];
 const meetup=step.rendezvous;
 const meetingName=meetup&&nodes.find(node=>node.id===meetup.nodeId)?.location;
 const booking=meetup?.status==='planned'?' Meet next round at '+meetingName+'.':'';
 const prefix=step.rejoined?'Reunited at ':step.separated?'Split stops: ':'Stop '+step.round+': ';
 return {agent:'system',line:prefix+names.join(' / ')+(activities.length?' - '+activities.join(' / '):'')+'.'+booking};
}
function openDemoIsland(){
 if(S.busy||S.journey?.running){toast('Wait for the current turn to finish.');return;}
 if(S.journey&&!S.journey.done){toast('Finish the current journey before opening the demo.');goto('journey');return;}
 if(!S.journey?.presentation){
  const nodes=S.nodes.filter(n=>n.interests&&n.dimensions&&n.pca);
  if(nodes.length<2){toast('The demo needs at least two scored photographs.');return;}
  const j=startJourney(nodes,S.agents,'research',74);
  while(!j.done)runRuleRound(j,nodes);
  j.presentation=true;
  j.conditions={seed:74,model:'Rule-based',archiveExperiences:S.nodes.length};
  S.journey=j;
  S.jNodes=nodes;
  S.space=null;
  S.pending=null;
  S.foldVariant=0;
  S.intervention=false;
  S.sceneView=false;
  S.journeyMapMode='orbit';
 }
 foldedView=false;
 goto('space');
}
function automaticMeeting(j,nodes,branches){
 if(j.round>=j.max-1||j.agents.length<2||j.steps.some(step=>step.rendezvous))return null;
 const direct=planReunion(j,nodes,branches);
 if(direct)return direct;
 // Give the agents a chance to propose closer individual stops before giving up on a reunion.
 const graph=buildUrbanGraph(nodes),reserved=new Set(),alternatives=[];
 for(const proposal of branches){
  const origin=j.current[proposal.agent];
  const agent=j.agents.find(a=>a.id===proposal.agent);
  const nearby=nodes.filter(n=>n.interests&&n.dimensions&&n.id!==origin&&!reserved.has(n.id)&&!j.visited.includes(n.id))
   .map(node=>({node,distance:shortestPath(graph,origin,node.id).distance}))
   .filter(row=>row.distance<=12)
   .sort((a,b)=>score(agent,b.node)-score(agent,a.node)||a.distance-b.distance);
  if(!nearby.length)return null;
  const choice=nearby[0].node;
  reserved.add(choice.id);
  alternatives.push({...proposal,choice:choice.id,line:'I can take a shorter solo stop at '+choice.location+' so we can meet again next round.'});
 }
 const meeting=planReunion(j,nodes,alternatives);
 if(meeting)branches.splice(0,branches.length,...alternatives);
 return meeting;
}
function runRuleRound(j,nodes){
 const choices=candidates(j,nodes), initial=proposals(j,choices);
 const discussion=discussRound(j,choices,initial);
 const branches=splitProposals(initial);
 const meeting=automaticMeeting(j,nodes,branches);
 applyDecision(j,nodes,choices,meeting?branches:discussion.proposals,meeting?'split':'compromise',null,{meeting});
 const step=j.steps.at(-1);
 const message=(q,phase)=>({agent:q.agent,choice:q.choice,line:q.line,model:q.model,phase});
 step.initialDisagreement=new Set(initial.map(q=>q.choice)).size>1;
 step.chat=[...initial.map(q=>message(q,'proposal')),...discussion.replies.map(q=>message(q,'reply')),roundResult(step,nodes)];
}
function nodeName(id){let n=(S.jNodes||S.nodes).find(n=>n.id===id);return n?.location||'Archive experience';}
function choicePreview(id){
 const node=S.jNodes.find(n=>n.id===id);
 return node?`<button type="button" class="choice-preview" data-enlarge-stop="${esc(id)}" aria-label="Enlarge photograph of ${esc(node.location)}">${journeyPhoto(node)}<span><b>${esc(node.location)}</b><small>Open photo viewer</small></span></button>`:'';
}
function metrics(j){let all=Object.values(j.stats);return `<div class="stats"><div><b>${j.steps.filter(s=>s.conflict||s.initialDisagreement).length}</b><span>DISAGREEMENTS</span></div><div><b>${j.steps.filter(s=>s.rejoined).length}</b><span>REUNIONS</span></div><div><b>${Math.round(average(all.map(s=>s.fit/Math.max(1,j.round))))}</b><span>MEAN PREFERENCE FIT</span></div><div><b>${all.reduce((sum,s)=>sum+s.wait,0)}</b><span>SIMULATED WAIT UNITS</span></div></div><table class="metrics-table"><thead><tr><th>Traveller</th><th>Fit</th><th>Concede</th><th>Solo</th><th>Shared</th></tr></thead><tbody>${j.agents.map(a=>{let s=j.stats[a.id];return `<tr><td>${esc(a.short)}</td><td>${Math.round(s.fit/Math.max(1,j.round))}</td><td>${s.compromises}</td><td>${s.solo}</td><td>${s.shared}</td></tr>`;}).join('')}</tbody></table>`;}
function batchExperiments(){if(S.nodes.length<2){toast('Not enough archive nodes.');return;}let annotated=S.nodes.filter(n=>n.interests&&n.dimensions),nodes=annotated.length>=2?annotated:S.nodes;let runs=[];for(let mask=1;mask<16;mask++){let a=S.agents.filter((_,i)=>mask&(1<<i)),j=startJourney(nodes,a,'research',74);while(!j.done)runRuleRound(j,nodes);runs.push({journey:j,group:a.map(a=>a.short).join(' + '),size:a.length,conflicts:j.steps.filter(s=>s.conflict||s.initialDisagreement).length,meanFit:Math.round(average(Object.values(j.stats).map(s=>s.fit/j.round))),wait:Object.values(j.stats).reduce((v,s)=>v+s.wait,0)});}modal('Fifteen combinations',`<p class="note">Rule-based comparison / identical seed, six rounds, compromise policy. This is a simulation, not evidence of real human behaviour.</p><table class="metrics-table"><thead><tr><th>Group</th><th>Size</th><th>Conflicts</th><th>Fit</th><th>Wait</th></tr></thead><tbody>${runs.map(r=>`<tr><td>${esc(r.group)}</td><td>${r.size}</td><td>${r.conflicts}</td><td>${r.meanFit}</td><td>${r.wait}</td></tr>`).join('')}</tbody></table><div class="toolbar" style="margin-top:16px">${act('Export CSV','exportBatch','primary')}${act('Export conversations','exportBatchChat','ghost')}</div><details class="batch-chat"><summary>Read a conversation</summary><select id="batchChatGroup" aria-label="Experiment group">${runs.map((r,i)=>`<option value="${i}">${esc(r.group)}</option>`).join('')}</select><div id="batchChatLog"></div></details>`);bind('exportBatch',()=>download('fifteen-combinations.csv','group,size,conflicts,meanFit,wait\n'+runs.map(r=>[r.group,r.size,r.conflicts,r.meanFit,r.wait].join(',')).join('\n'),'text/csv'));bind('exportBatchChat',()=>download('experiment-conversations.json',JSON.stringify(runs.map(r=>r.journey),null,2),'application/json'));const draw=()=>{const run=runs[Number($('#batchChatGroup').value)].journey;$('#batchChatLog').innerHTML=run.steps.map(step=>`<h3>Round ${step.round}</h3>${step.chat.map(msg=>`<p><b>${esc(run.agents.find(a=>a.id===msg.agent)?.short||'Journey')}</b> ${esc(msg.line)}</p>`).join('')}`).join('');};$('#batchChatGroup').onchange=draw;draw();}
let foldedView=false;
const islandSessions=new WeakMap();
function islandSpace(j){
 main.innerHTML=`<section class="section island-page">
 <div class="island-heading"><div><p class="eyebrow">04 / THE CITY BETWEEN US</p><h2>A city we made together.</h2></div><button class="action ghost" id="toFolds">Open journey scrapbook &#8599;</button></div>
 <div class="island-stage"><canvas id="world" tabindex="0" aria-label="Animated miniature of the recorded journey"></canvas>
 <div class="island-nav"><strong>Our route</strong>${[0,...j.steps.map(s=>s.round)].map(r=>`<button data-visit="${r}">${r?'S'+r:'Start'} <span>${!r?'Departure':j.steps[r-1].rejoined?'Reunion':new Set(Object.values(j.steps[r-1].chosen)).size>1?'Apart':j.steps[r-1].conflict?'Disagreement':'Together'}</span></button>`).join('')}</div>
 <aside id="islandCard"></aside>
 <div class="island-bar"><button id="miniPlay"></button><button id="miniAll">Whole island</button><select aria-label="Traveller to follow" id="miniAgent">${j.agents.map(a=>`<option value="${esc(a.id)}">${esc(a.short)}</option>`).join('')}</select><button id="miniFollow">Follow</button><input aria-label="Journey timeline" type="range" min="0" max="${j.steps.length}" step=".001" value="0" id="miniTime"></div></div>
 <div class="route-legend">${j.agents.map(a=>`<span><i style="--route-color:${JOURNEY_COLORS[a.id]}"></i>${esc(a.short)}</span>`).join('')}<span>Drag to orbit &middot; Scroll to zoom &middot; Select a stop</span></div>
 <p class="note">${j.presentation?'Demo: four simulated travellers, six stops, and photographs from the local archive.':'The landscape interprets the routes recorded in this journey.'}</p></section>`;
 scene=new Scene($('#world'),[],{transparentStage:true});
 const update=m=>{
  const r=Math.min(j.steps.length,Math.floor(m.time+.2)),s=j.steps[r-1],id=m.selected||j.paths[m.agent][r],n=S.jNodes.find(x=>x.id===id);
  const people=j.agents.filter(a=>!r||s.chosen[a.id]===id);
  const joined=r&&new Set(people.map(a=>s.old[a.id])).size>1;
  const quote=s?.proposals?.find(q=>q.agent===m.agent);
  $('#miniPlay').textContent=m.playing?'Pause':m.time>=j.steps.length?'Replay':'Play';
  $('#miniFollow').setAttribute('aria-pressed',String(m.follow));
  $$('[data-visit]').forEach(el=>el.classList.toggle('current',Number(el.dataset.visit)===r));
  $('#islandCard').innerHTML=`${n?.thumb?`<button class="island-photo" aria-label="View archive photograph"><img src="${esc(n.thumb)}" alt=""></button>`:''}<small>${r?'STOP '+r+' / '+j.steps.length:'DEPARTURE'}</small><h3>${esc(n?.location||'Our journey')}</h3><p>${esc(people.map(a=>a.short).join(', '))}</p><p>${!r?'Everyone starts here.':joined?'Their paths meet again here.':new Set(Object.values(s.chosen)).size>1?'The group took separate paths.':s.conflict?'Different proposals led to one shared stop.':'The group arrived together.'}</p>${quote?.line?`<blockquote>${esc(quote.line)}<small>${esc(j.agents.find(a=>a.id===quote.agent)?.short||'')} / Proposal</small></blockquote>`:''}<div><button id="miniPrev" ${r?'':'disabled'}>Previous</button><button id="miniNext" ${r===j.steps.length?'disabled':''}>Next stop</button></div>`;
  const photo=$('#islandCard .island-photo');if(photo)photo.onclick=()=>inspect(n);
  bind('miniPrev',()=>m.visit(r-1));bind('miniNext',()=>m.visit(r+1));
 };
 const m=miniature(scene,j,S.jNodes,update);
 const saved=islandSessions.get(j);
 if(saved){Object.assign(m,saved);$('#miniAgent').value=m.agent;update(m);}
 else if(j.presentation){m.playing=false;m.follow=false;}
 else m.follow=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 update(m);
 m.progress=t=>{$('#miniTime').value=t;};
 $$('[data-visit]').forEach(el=>el.onclick=()=>m.visit(Number(el.dataset.visit)));
 bind('miniPlay',()=>{if(m.time>=j.steps.length)m.time=0;m.selected=null;m.playing=!m.playing;update(m);});
 bind('miniAll',()=>m.overview());bind('miniFollow',()=>{m.follow=!m.follow;update(m);});
 $('#miniAgent').onchange=e=>{m.agent=e.target.value;m.selected=null;m.follow=true;update(m);};
 $('#miniTime').oninput=e=>{m.time=+e.target.value;m.selected=null;m.playing=false;update(m);};
 bind('toFolds',()=>{islandSessions.set(j,{time:m.time,playing:m.playing,agent:m.agent,follow:m.follow,selected:m.selected});foldedView=true;render();});
}
function space(){let j=S.journey;if(!j?.done){main.innerHTML=`<section class="section">${header('05 / THE SPATIAL LABORATORY','Enter<br>the space.','Complete a journey first. Its routes, separation and reunion points become the geometry.',act('Go to journey','goJourney','primary'))}</section>`;bind('goJourney',()=>goto('journey'));return;}if(foldedView)journeyScrapbook(j);else islandSpace(j);}
function scrapbookCollage(moments,by){
 const photos=[...new Set(moments.flatMap(step=>Object.values(step.chosen)))].map(id=>by.get(id)).filter(n=>n?.thumb);
 if(!photos.length)return '';
 const main=photos[Math.min(1,photos.length-1)];
 const other=photos.filter(n=>n!==main);
 const wide=n=>photoTurns(n)%2?n.height>n.width:n.width>n.height;
 const landscape=other.find(wide)||other[0];
 const portrait=other.find(n=>n!==landscape&&!wide(n))||other.find(n=>n!==landscape);
 const layers=['rag','vellum','notebook','envelope','swatch','rag','vellum','notebook','envelope','swatch','rag','vellum'];
 return `<div class="scrapbook-collage">
  <div class="collage-composition">${layers.map((layer,i)=>`<i class="collage-paper paper-${layer}" style="--i:${i};--x:${[-13,6,-7,14,32,-21,18,-12,28,-22,4,20][i]}%;--y:${[-10,12,26,1,39,43,45,52,55,13,-7,30][i]}%;--tilt:${[-12,8,-5,11,-7,13,-17,5,12,-6,-9,8][i]}deg" aria-hidden="true"></i>`).join('')}
  ${[[main,'hero'],[landscape,'landscape'],[portrait,'portrait']].filter(([n])=>n).map(([n,role])=>`<div class="collage-photo collage-${role}"><button type="button" class="collage-crop" title="Click to bring forward. Double-click to enlarge." data-print-id="${esc(n.id)}" aria-label="Enlarge photograph of ${esc(n.location)}"><img class="${photoTurns(n)%2?'quarter-turn':''}" style="--photo-angle:${photoTurns(n)*90}deg" src="${esc(n.thumb)}" alt="${esc(n.location)}"></button><button type="button" class="collage-resize" aria-label="Resize and rotate photograph. Use arrow keys or drag." title="Drag outward to resize or around the centre to rotate">&#10530;</button></div>`).join('')}
  </div>
  <p class="collage-aside">We started out together...</p>
  <p class="collage-postscript">${moments.some(step=>step.rejoined)?'... and found each other again.':'... with a few detours along the way.'}</p>
 </div>`;
}
function tintCollage(){
 const cover=$('.collage-hero img'),board=$('.scrapbook-collage');
 if(!cover||!board)return;
 const sample=()=>{
  if(!cover.naturalWidth)return;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=12;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(cover,0,0,12,12);
  const pixels=ctx.getImageData(0,0,12,12).data;
  const samples=[24,66,108].map(index=>Array.from(pixels.slice(index*4,index*4+3)));
  samples.forEach((rgb,i)=>board.style.setProperty('--scrap-'+i,'rgb('+rgb.map(c=>Math.round(135+c*.43)).join(' ')+')'));
 };
 if(cover.complete)sample();else cover.addEventListener('load',sample,{once:true});
}
function journeyScrapbook(j){
 const by=new Map(S.jNodes.map(n=>[n.id,n]));
 const moments=[{round:0,chosen:Object.fromEntries(j.agents.map(a=>[a.id,j.start]))},...j.steps];
 main.innerHTML=`<section class="section scrapbook-page">
 ${header('04 / SPACE','Journey scrapbook.','Follow the thread from departure through each stop.',act('Miniature island','toIsland','ghost'))}
 <div class="toolbar">${act('Compare saved journeys','compareScrapbook','ghost')}${act('Export journal','exportScrapbook','ghost')}${act('Continue to Archive','nextArchive','archive-next')}</div>
 ${scrapbookCollage(moments,by)}<div class="scrapbook-spread"><canvas class="route-thread" aria-hidden="true"></canvas>${moments.map((step,index)=>{
  const groups=[...new Set(Object.values(step.chosen))];
  const status=!index?'Departure':step.rejoined?'Reunion':groups.length>1?'Separate routes':step.conflict||step.initialDisagreement?'Shared stop after disagreement':'Shared stop';
  return `<article class="scrapbook-leaf"><span class="route-pin" aria-hidden="true"></span>
   <header><b>${index?'Stop '+index:'Start'}</b><small>${status}</small></header>
   <div class="scrapbook-leaf-body" tabindex="0" aria-label="Stop details"><div class="scrapbook-prints">${groups.map(id=>{
    const n=by.get(id);
    const people=j.agents.filter(a=>step.chosen[a.id]===id).map(a=>a.short||a.name).join(', ');
    return n?`<button class="memory-print" type="button" data-print-id="${esc(id)}">${journeyPhoto(n)}<strong>${esc(n.location)}</strong><small>${esc(people)}</small></button>`:'';
   }).join('')}</div>
   ${step.rendezvous?.status==='planned'?'<p>Meet next at '+esc(by.get(step.rendezvous.nodeId)?.location||'the agreed stop')+'.</p>':''}
   ${step.reunionReason?`<p>${esc(step.reunionReason)}</p>`:''}
   </div>
  </article>`;
 }).join('')}</div></section>`;
 bind('toIsland',()=>{foldedView=false;render();});
 bind('compareScrapbook',compareSaved);
 bind('nextArchive',()=>goto('archive'));
 drawRouteThread();
 editCoverPhotos();
 bind('exportScrapbook',()=>download('journey.json',JSON.stringify({journey:j,nodes:S.jNodes.map(({thumb,...n})=>n)},null,2),'application/json'));
 $$('[data-print-id]').forEach(el=>{
  const open=()=>showJourneyPhoto(by.get(el.dataset.printId));
  if(el.classList.contains('collage-crop')){
   el.ondblclick=open;
   // A keyboard-activated click has no pointer click count.
   el.onclick=event=>{if(event.detail===0)open();};
  }else el.onclick=open;
 });
 tintCollage();
 enablePrintDragging($$('.memory-print'),'journey:'+(j.session_id||'demo'));
}

function drawRouteThread(){
 const board=$('.scrapbook-spread'),canvas=board.querySelector('canvas');
 const draw=()=>{
  const rect=board.getBoundingClientRect(),d=Math.min(devicePixelRatio,2);
  canvas.width=Math.round(rect.width*d);canvas.height=Math.round(rect.height*d);
  const ctx=canvas.getContext('2d');ctx.scale(d,d);
  const points=[...board.querySelectorAll('.route-pin')].map(pin=>{
   const r=pin.getBoundingClientRect();return [r.left-rect.left+r.width/2,r.top-rect.top+r.height/2];
  });
  ctx.beginPath();
  points.forEach(([x,y],i)=>{
   if(!i){ctx.moveTo(x,y);return;}
   const [px,py]=points[i-1];
   const sameRow=Math.abs(y-py)<8;
   ctx.bezierCurveTo(px+(x-px)*.34,py+(sameRow?31:45),x-(x-px)*.34,y+(sameRow?31:-42),x,y);
  });
  ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle='#653425';ctx.stroke();
  ctx.lineWidth=1.4;ctx.strokeStyle='#cf8162';ctx.stroke();
 };
 const observer=new ResizeObserver(draw);observer.observe(board);
 cleanup=()=>observer.disconnect();
 draw();
}
function editCoverPhotos(){
 let top=20;
 for(const card of $$('.collage-photo')){
  const handle=card.querySelector('.collage-resize');
  let x=0,y=0,size=1,drag,suppressClick=false;
  let angle=parseFloat(getComputedStyle(card).rotate)||0;
  const paint=()=>{card.style.translate=x+'px '+y+'px';card.style.scale=size;card.style.rotate=angle+'deg';};
  const resize=value=>{size=Math.max(.6,Math.min(1.65,value));paint();};
  const raise=()=>{card.style.zIndex=String(++top);};
  card.addEventListener('focusin',raise);
  card.addEventListener('pointerdown',event=>{
   if(event.button!==0)return;
   raise();suppressClick=false;
   const rect=card.getBoundingClientRect();
   const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
   const vx=event.clientX-cx,vy=event.clientY-cy;
   drag={id:event.pointerId,target:event.target,x:event.clientX,y:event.clientY,left:x,top:y,size,resize:event.target===handle,
    cx,cy,radius:Math.hypot(vx,vy),bearing:Math.atan2(vy,vx),angle};
  });
  card.addEventListener('pointermove',event=>{
   if(!drag||event.pointerId!==drag.id)return;
   const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   if(!suppressClick&&Math.hypot(dx,dy)<5)return;
   if(!suppressClick){drag.target.setPointerCapture(event.pointerId);suppressClick=true;}
   if(drag.resize){
    const vx=event.clientX-drag.cx,vy=event.clientY-drag.cy;
    angle=drag.angle+(Math.atan2(vy,vx)-drag.bearing)*180/Math.PI;
    resize(drag.size*Math.hypot(vx,vy)/Math.max(1,drag.radius));
   }
   else {
    const area=card.closest('.scrapbook-collage').getBoundingClientRect(),r=card.getBoundingClientRect();
    x=Math.max(x+area.left-r.right+36,Math.min(x+area.right-r.left-36,drag.left+dx));
    y=Math.max(y+area.top-r.bottom+36,Math.min(y+area.bottom-r.top-36,drag.top+dy));
    paint();
   }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(type,()=>{drag=null;});
  card.addEventListener('click',event=>{
   if(suppressClick||event.target===handle){event.preventDefault();event.stopImmediatePropagation();}
   suppressClick=false;
  },true);
  card.addEventListener('dragstart',event=>event.preventDefault());
  handle.onkeydown=event=>{
   if(!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown'].includes(event.key))return;
   event.preventDefault();raise();
   if(event.shiftKey){angle+=['ArrowRight','ArrowUp'].includes(event.key)?5:-5;paint();}
   else resize(size+(['ArrowRight','ArrowUp'].includes(event.key)?.08:-.08));
  };
 }
}
const printPositions=new Map();
function enablePrintDragging(cards,scope){
 cards.forEach((card,index)=>{
  const key=scope+':'+(card.dataset.printId||index)+':'+index;
  const pos=printPositions.get(key)||{x:0,y:0};
  const paint=()=>{card.style.translate=pos.x+'px '+pos.y+'px';};
  paint();
  let drag;
  card.addEventListener('pointerdown',event=>{
   if(event.button!==0||event.target.closest('.pick,.inspect'))return;
   drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:pos.x,startY:pos.y,moved:false};
  });
  card.addEventListener('pointermove',event=>{
   if(!drag||event.pointerId!==drag.id)return;
   const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<7)return;
   if(!drag.moved){drag.moved=true;card.setPointerCapture(event.pointerId);card.classList.add('print-moving');}
   const board=card.parentElement.getBoundingClientRect(),rect=card.getBoundingClientRect();
   pos.x=Math.min(pos.x+board.right-rect.right,Math.max(pos.x+board.left-rect.left,drag.startX+dx));
   pos.y=Math.min(pos.y+board.bottom-rect.bottom,Math.max(pos.y+board.top-rect.top,drag.startY+dy));
   paint();
  });
  for(const name of ['pointerup','pointercancel'])card.addEventListener(name,()=>{
   if(drag?.moved)printPositions.set(key,pos);
   card.classList.remove('print-moving');
   if(name==='pointercancel')drag=null;
  });
  card.addEventListener('click',event=>{
   if(drag?.moved){event.preventDefault();event.stopImmediatePropagation();}
   drag=null;
  },true);
  card.addEventListener('dragstart',event=>event.preventDefault());
 });
}

function arrangeArchiveBoards(boardPages,groups){
 const collage=$('.archive-pinboard .collage');
 if(!collage)return;
 const cards=[...collage.querySelectorAll('.photo')];
 collage.classList.add('felt-wall');
 let offset=0;
 for(let i=0;i<S.agents.length;i++){
  const board=document.createElement('section');
  board.className='felt-board felt-'+i;
  board.innerHTML=`<h3>${esc(S.agents[i].name)}</h3><small class="board-count">${groups[i].length} photos &middot; ranked by estimated fit</small><div class="felt-prints"></div>`;
  collage.append(board);
  const prints=board.lastElementChild;
  const page=boardPages[i];
  if(!page.length)prints.innerHTML='<p class="board-empty">No photographs on this page.</p>';
  cards.slice(offset,offset+page.length).forEach((card,k)=>{
   const node=page[k];
   card.classList.add(['print-instant','print-stamp','print-film','print-postcard'][(k+i)%4]);
   card.dataset.printId=node.id;
   const img=card.querySelector('img');
   if(img){
    const preview=document.createElement('button');
    preview.type='button';preview.className='felt-preview';
    preview.setAttribute('aria-label','Enlarge photograph of '+node.location);
    img.before(preview);preview.append(img);
    preview.onclick=event=>{event.stopPropagation();showJourneyPhoto(node);};
   }
   prints.append(card);
  });
  offset+=page.length;
 }
 enablePrintDragging(cards,'archive');
}
document.addEventListener('click',event=>{
 if(event.target.closest('[data-evidence]'))experimentEvidence();
 const route=event.target.closest('[data-route-focus]');
 if(route){
  S.routeFocus=route.dataset.routeFocus;
  scene?.focusJourneyRoute(S.routeFocus);
  $$('[data-route-focus]').forEach(button=>button.setAttribute('aria-pressed',String(button===route)));
 }
});
async function experimentEvidence(){
 try{
  const data=await api('experiments');
  const places=new Map(S.nodes.map(n=>[n.id,n.location]));
  const seen=new Set();
  const runs=data.experiments.filter(({journey:j})=>{
   if(!j?.done)return false;
   const key=j.session_id||JSON.stringify(j.steps);
   if(seen.has(key))return false;
   seen.add(key);
   return true;
  });
  const sections=['experience','research'].map(mode=>{
   const sample=runs.filter(({journey:j})=>mode==='experience'?j.mode===mode:!j.agents.some(a=>a.id==='you'));
   const people=new Map(),pairs=new Map();
   for(const {journey:j} of sample)for(const step of j.steps){
    const entries=Object.entries(step.preferred||{}).filter(([id,place])=>place&&j.agents.some(a=>a.id===id));
    for(const [id,place] of entries){
     if(!people.has(id))people.set(id,{count:0,places:new Map()});
     const row=people.get(id),name=places.get(place)||'Uncatalogued place';
     row.count++;
     row.places.set(name,(row.places.get(name)||0)+1);
    }
    for(let i=0;i<entries.length;i++)for(let k=i+1;k<entries.length;k++){
     const [a,b]=[entries[i][0],entries[k][0]].sort();
     const key=a+' / '+b;
     if(!pairs.has(key))pairs.set(key,{total:0,different:0});
     const row=pairs.get(key);
     row.total++;
     row.different+=Number(entries[i][1]!==entries[k][1]);
    }
   }
   return `<section class="evidence-board"><h3>${mode==='experience'?'Human with agents':'Agent-only simulations'}</h3><p>${sample.length} completed journeys</p>
    <h4>Most proposed places</h4>${[...people].map(([id,row])=>`<p><b>${esc(id)}</b> ? ${row.count} proposals<br>${[...row.places].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([n,c])=>esc(n)+' ('+c+')').join(' ? ')}</p>`).join('')||'<p>No recorded proposals.</p>'}
    <h4>Different destination proposals</h4>${[...pairs].map(([name,row])=>`<p><b>${esc(name)}</b> ? ${row.different} / ${row.total} shared rounds${row.total<10?' ? small sample':''}</p>`).join('')||'<p>No comparable rounds.</p>'}</section>`;
  });
  modal('Experiment evidence',`<p class="note">Counts use recorded destination proposals. Proposals depend on the available places, route and model. Pair counts show different proposed destinations. They do not measure interpersonal conflict or predict real-world behaviour.</p><div class="smallgrid">${sections.join('')}</div>`);
 }catch(e){toast('Experiment evidence unavailable: '+e.message);}
}
async function compareSaved(){
 try{
  const data=await api('experiments');
  const runs=data.experiments.filter(run=>run.journey.done);
  if(!runs.length){modal('Compare journeys','<p class="note">No completed journeys yet.</p>');return;}
  const names=run=>run.journey.agents.map(a=>a.short||a.name).join(' / ');
  const options=runs.map((run,i)=>`<option value="${i}">Run ${runs.length-i} &middot; ${esc(names(run))}</option>`).join('');
  modal('Compare saved journeys',`<div class="smallgrid"><label>First journey <select id="compareA">${options}</select></label><label>Second journey <select id="compareB">${options}</select></label></div><div class="smallgrid journey-compare" id="compareResults"></div>`);
  if(runs.length>1)$('#compareB').value='1';
  const place=id=>S.nodes.find(node=>node.id===id);
  function summary(run,index){
   const j=run.journey;
   const turns=j.steps.map(step=>`<li><b>S${step.round}</b> ${[...new Set(Object.values(step.chosen||{}))].map(id=>{
    const node=place(id);
    const activity=[...new Set(Object.entries(step.chosen).filter(([,value])=>value===id).map(([agent])=>step.activities?.[agent]).filter(Boolean))];
    return `<span>${node?.thumb?`<img src="${esc(node.thumb)}" alt="" loading="lazy">`:''}${esc(node?.location||'Archive experience')}${activity.length?` <small>${esc(activity.join(' / '))}</small>`:''}</span>`;
   }).join('')}${step.rendezvous?.status==='planned'?`<small>Next meeting: ${esc(place(step.rendezvous.nodeId)?.location||'Archive experience')}</small>`:''}</li>`).join('');
   return `<section><h3>Run ${runs.length-index}</h3><p>${esc(names(run))} &middot; Seed ${esc(j.seed??'unknown')}</p>${journeyOutcome(j)}${metrics(j)}<ol>${turns}</ol></section>`;
  }
  function show(){
   const indexes=[$('#compareA').value,$('#compareB').value].map(Number);
   $('#compareResults').innerHTML=indexes.map(index=>summary(runs[index],index)).join('');
  }
  $('#compareA').onchange=$('#compareB').onchange=show;
  show();
 }catch(e){toast('Comparison unavailable: '+e.message);}
}
function download(name,content,type){let url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function trackFor(id){let ts=S.music.tracks||[],mapped=S.music.mapping?.[id];return ts.find(t=>t.id===mapped||t.name===mapped)||ts.find(t=>t.name.toLowerCase().includes(id))||null;}
function setSound(v){S.sound=v;$('#sound').textContent=v?'◉ Sound on':'◉ Sound off';if(!v){cancelAnimationFrame(fadeId);for(let e of [$('#audioA'),$('#audioB')]){e.pause();e.volume=0;}S.playing=null;}}
async function playTheme(id,enable=false){let track=trackFor(id);if(enable)setSound(true);if(!S.sound)return;if(!track){toast('No track assigned to '+id+'. Assign your MP3s in Settings.');return;}if(S.playing===id)return;let next=1-activeAudio,old=activeAudio===0?$('#audioA'):$('#audioB'),audio=next===0?$('#audioA'):$('#audioB');cancelAnimationFrame(fadeId);audio.src=track.url;audio.volume=0;try{await audio.play();}catch(e){toast('Audio playback failed: '+e.message);return;}let start=performance.now(),oldVol=old.volume;function fade(t){let q=Math.min(1,(t-start)/850);audio.volume=.55*q;old.volume=oldVol*(1-q);if(q<1)fadeId=requestAnimationFrame(fade);else old.pause();}fadeId=requestAnimationFrame(fade);S.playing=id;activeAudio=next;if(S.page==='agents'){let wave=$('.wave');if(wave)wave.classList.add('playing');let b=$('#playTheme');if(b)b.textContent='Ⅱ PAUSE';}}
async function settings(){let c=S.config;let available={online:false,models:[]};try{available=await api('models');}catch(e){}S.modelOnline=available.online;let selected=c.ollama_model||'';let names=[...available.models];if(selected&&!names.includes(selected))names.push(selected);modal('Archive settings',`<p class="note">Original media remains local. ${available.online?'Ollama is online.':'Ollama is unavailable.'}</p><div class="field"><label>NEGOTIATION MODEL</label><select id="textModel"><option value="">Rule-based mode</option>${names.map(n=>`<option value="${esc(n)}" ${n===selected?'selected':''}>${esc(n)}${available.models.includes(n)?'':' (unavailable)'}</option>`).join('')}</select></div><p class="note">The active selection is ${selected?esc(selected):'Rule-based mode'}. If a model request fails, that response is labelled rule-based fallback. A fixed experiment seed does not make model text reproducible.</p><p class="eyebrow">SOUND / FOUR THEMES</p>${S.agents.map(a=>`<div class="field"><label>${esc(a.name)}</label><select data-track="${a.id}"><option value="">Unassigned</option>${(S.music.tracks||[]).map((t,i)=>`<option value="${esc(t.id)}" ${trackFor(a.id)?.id===t.id?'selected':''}>Track ${i+1}</option>`).join('')}</select></div>`).join('')}<div class="toolbar">${act('Save settings','saveModels','primary')}${act('Refresh archive','refreshArchive','ghost')}</div>`);bind('saveModels',async()=>{try{let music=Object.fromEntries($$('[data-track]').map(e=>[e.dataset.track,e.value]));await api('settings',{ollama_model:$('#textModel').value,music});S.config=await api('settings');S.useAI=!!S.config.ollama_model;S.music.mapping=music;closeModal();render();toast('Settings saved.');}catch(e){toast(e.message);}});bind('refreshArchive',()=>{closeModal();pollScan(true);});}
function useData(){S.demo=false;S.nodes=layout(S.archive);S.selected.clear();S.humanEdited=false;S.filter='All';S.archivePage=0;S.atlasPicked=null;S.journey=null;S.pending=null;S.space=null;S.jNodes=null;}
async function pollScan(force=false){try{let data=await api('archive');S.archive=data.items;S.music=data.music;S.errors=data.errors;S.scan=false;S.progress=data.progress||{};if(force||!S.loadedOnce)useData();else if(!S.journey)S.nodes=layout(S.archive);S.loadedOnce=true;render();if(S.progress.state==='running')setTimeout(()=>pollScan(false),5000);}catch(e){toast('Local archive unavailable: '+e.message);}}
$$('[data-page]').forEach(b=>b.onclick=e=>{e.preventDefault();goto(b.dataset.page);});$('#whatIf').onclick=()=>goto('agents');$('#settingsBtn').onclick=settings;$('#sound').onclick=()=>{if(S.sound)setSound(false);else playTheme(S.active,true);if(S.page==='agents')render();};window.addEventListener('hashchange',()=>{let p=location.hash.slice(1);if(['cover','archive','agents','atlas','journey','space'].includes(p)&&p!==S.page&&!S.busy){S.page=p;render();}});S.page=['cover','archive','agents','atlas','journey','space'].includes(location.hash.slice(1))?location.hash.slice(1):'cover';render();(async()=>{try{S.config=await api('settings');S.useAI=!!S.config.ollama_model;try{let res=await fetch('/atlas_snapshot.json');if(res.ok){S.atlasSnapshot=await res.json();setAtlasSnapshot(S.atlasSnapshot);}}catch(e){console.warn('Atlas snapshot unavailable',e);}try{S.reviews=(await api('city')).memories;}catch(e){console.warn('Reviews unavailable',e);}await pollScan();}catch(e){toast('Local server not connected.');}})();

// Double click a thumbnail to inspect its full image without changing its selection action.
document.addEventListener('dblclick',e=>{let img=e.target.closest('img');if(!img||!img.src)return;e.preventDefault();let overlay=document.createElement('div');overlay.className='photo-lightbox';overlay.innerHTML='<button aria-label="Close enlarged image">Close ?</button><div class="photo-lightbox-scroll"><img alt="Enlarged archive photograph"></div><p>Scroll to pan ? use + / ? to zoom</p><div><button data-zoom="-1">?</button><button data-zoom="1">+</button></div>';let image=overlay.querySelector('img');image.src=img.src;let zoom=1;overlay.querySelector('[aria-label]').onclick=()=>overlay.remove();overlay.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{zoom=Math.max(.5,Math.min(5,zoom*(b.dataset.zoom==='1'?1.3:1/1.3)));image.style.maxWidth='none';image.style.width=(zoom*100)+'%';});overlay.addEventListener('click',ev=>{if(ev.target===overlay)overlay.remove();});document.body.appendChild(overlay);});
