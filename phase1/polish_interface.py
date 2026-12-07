from pathlib import Path
p=Path(__file__).resolve().parents[1]/'The_Distance_Between_Us_v0.1'/'The Distance Between Us'/'web'/'app.js'
s=p.read_text(encoding='utf-8')
s=s.replace("function status(){return `<span class=\"${S.demo?'demo':'mode'}\">${S.demo?'SYNTHETIC STUDY MODE — no personal photographs loaded':'PERSONAL ARCHIVE / '+S.nodes.length+' images'}</span>`;}","function status(){return `<span class=\"mode\">PERSONAL ARCHIVE / ${S.nodes.length} experiences</span>`;}")
s=s.replace("$('#footStatus').textContent=S.demo?'SYNTHETIC STUDY / LOCAL EDITION':`${S.nodes.length} IMAGES / LOCAL EDITION`", "$('#footStatus').textContent=`${S.nodes.length} EXPERIENCES / LOCAL EDITION`")
s=s.replace('EXPERIENCE / HUMAN + AI','EXPERIENCE / YOU + COMPANIONS').replace('RESEARCH / AI ONLY','RESEARCH / FOUR AGENTS')
s=s.replace('AI traveller(s)', 'rule-based traveller(s)').replace('Select at least one AI traveller.', 'Select at least one traveller.')
s=s.replace('Choose the photographs you feel drawn to. Choose photographs or video frames.', 'Choose the photographs or video frames you feel drawn to.')
s=s.replace("${n.interests?'ANNOTATED':'RAW'}", "${n.interests?'MODEL ESTIMATE':'UNSCORED'}")
s=s.replace('CLIP processing continues locally. Refresh to see newly scored media.', 'CLIP estimates are cached locally; refresh to see newly scored media.')
s=s.replace("${j.mode==='experience'?'EXPERIENCE / HUMAN + RULE-BASED AGENTS':'RESEARCH / RULE-BASED AGENTS'}", "${j.mode==='experience'?'EXPERIENCE':'RESEARCH'} / ${S.useAI?'OLLAMA WITH RULE FALLBACK':'RULE-BASED AGENTS'}")
s=s.replace("S.loadedOnce=true;render();}catch(e){toast('Local archive unavailable: '+e.message);}}", "S.loadedOnce=true;render();if(S.progress.state==='running')setTimeout(()=>pollScan(false),5000);}catch(e){toast('Local archive unavailable: '+e.message);}}")
p.write_text(s,encoding='utf-8')
