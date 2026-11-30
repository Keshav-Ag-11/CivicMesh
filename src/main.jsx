import React,{useEffect,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {trackingLanguage,trackingUpdate} from './tracking.js';
import './style.css';
const api=async(path,body,method='POST')=>{
 const r=await fetch('/api'+path,{method:body?method:'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j;
};
const labels={
 'en-IN':{report:'Report an Issue',track:'Track a Complaint',issue:'Describe the issue',duration:'How many days has this lasted?',location:'Where is the issue?',risk:'Is there an immediate safety hazard?',summary:'Review your report',submit:'Confirm and submit'},
 'kn-IN':{report:'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',track:'ದೂರು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',issue:'ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ',duration:'ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ?',location:'ಸಮಸ್ಯೆ ಎಲ್ಲಿದೆ?',risk:'ತಕ್ಷಣದ ಅಪಾಯವಿದೆಯೇ?',summary:'ವರದಿಯನ್ನು ಪರಿಶೀಲಿಸಿ',submit:'ದೃಢೀಕರಿಸಿ ಸಲ್ಲಿಸಿ'},
 'hi-IN':{report:'समस्या दर्ज करें',track:'शिकायत देखें',issue:'समस्या बताएं',duration:'कितने दिनों से है?',location:'समस्या कहाँ है?',risk:'क्या तत्काल खतरा है?',summary:'अपनी रिपोर्ट जाँचें',submit:'पुष्टि करके भेजें'}
};
const blank=()=>({description:'',days:'',location:'',confirmed:false,hazard:null,blocked:false,language:'',key:crypto.randomUUID()});
function App(){
 const [cfg,setCfg]=useState({locations:[]}),[page,setPage]=useState(location.pathname.startsWith('/track/')?'tracking':'home');
 const [draft,setDraft]=useState(()=>{try{return JSON.parse(localStorage.getItem('civicmesh-draft'))||blank();}catch{return blank();}});
 const [lang,setLang]=useState(draft.language||'en-IN'),[explicit,setExplicit]=useState(!!draft.language);
 const [step,setStep]=useState(0),[error,setError]=useState(''),[receipt,setReceipt]=useState(null),[candidates,setCandidates]=useState(null);
 const [track,setTrack]=useState(null),[link,setLink]=useState(''),[password,setPassword]=useState(''),[incidents,setIncidents]=useState([]),[filter,setFilter]=useState('All');
 const [trackingLanguageChoice,setTrackingLanguageChoice]=useState(null);
 const [voice,setVoice]=useState('Idle'),[transcript,setTranscript]=useState(''),[failures,setFailures]=useState(0),[replay,setReplay]=useState('');
 const recorder=useRef(null),audio=useRef(null),cancelled=useRef(false),timer=useRef(null);
 const activeLanguage=page==='tracking'?trackingLanguage(track?.language,trackingLanguageChoice):lang;
 const t=labels[activeLanguage];
 const update=page==='tracking'&&track?trackingUpdate(track,activeLanguage):null;
 useEffect(()=>{document.documentElement.lang=activeLanguage.slice(0,2);},[activeLanguage]);
 useEffect(()=>{api('/config').then(setCfg).catch(e=>setError(e.message));},[]);
 useEffect(()=>{localStorage.setItem('civicmesh-draft',JSON.stringify(draft));},[draft]);
 const change=(key,value)=>{setDraft(d=>({...d,[key]:value}));setCandidates(null);};
 const run=async(fn)=>{setError('');try{await fn();}catch(e){setError(e.message);}};
 const token=location.pathname.split('/')[2];
 async function refreshTrack(){setTrack(await api('/track/'+token));}
 useEffect(()=>{if(page!=='tracking'||!token)return;refreshTrack().catch(e=>setError(e.message));const id=setInterval(()=>refreshTrack().catch(()=>{}),5000);return()=>clearInterval(id);},[page]);
 async function speak(text,language=lang){
 if(!cfg.speech)return;setVoice('Speaking');
 try{const r=await api('/speech/speak',{text,language});audio.current=new Audio('data:audio/wav;base64,'+r.audios[0]);audio.current.onended=()=>setVoice('Idle');await audio.current.play();}catch(e){setError(e.message);setVoice('Idle');}
 }
 function cancel(){cancelled.current=true;clearTimeout(timer.current);recorder.current?.state==='recording'&&recorder.current.stop();audio.current?.pause();setVoice('Idle');}
 async function record(){
 if(!cfg.speech){setError('Sarvam key not set. Type your report below.');return;}
 try{
 cancelled.current=false;const stream=await navigator.mediaDevices.getUserMedia({audio:true});
 const rec=new MediaRecorder(stream);recorder.current=rec;const chunks=[];
 rec.ondataavailable=e=>chunks.push(e.data);
 rec.onstop=async()=>{
 stream.getTracks().forEach(t=>t.stop());clearTimeout(timer.current);if(cancelled.current)return;
 setVoice('Processing');const blob=new Blob(chunks,{type:rec.mimeType});setReplay(old=>{if(old)URL.revokeObjectURL(old);return URL.createObjectURL(blob);});
 try{
 const form=new FormData();form.append('audio',blob,'recording.webm');if(explicit||draft.language)form.append('language',draft.language||lang);
 const r=await fetch('/api/speech/transcribe',{method:'POST',body:form});const j=await r.json();if(!r.ok||!j.transcript?.trim())throw Error(j.error||'No speech recognised. Try again or type.');
 setTranscript(j.transcript);if(!explicit&&labels[j.language_code]){setLang(j.language_code);change('language',j.language_code);}setFailures(0);
 }catch(e){setFailures(n=>n+1);setError(e.message);}finally{setVoice('Idle');}
 };
 rec.start();setVoice('Listening');timer.current=setTimeout(()=>rec.state==='recording'&&rec.stop(),29000);
 }catch(e){setFailures(n=>n+1);setError('Microphone unavailable. Your draft is saved; type below.');}
 }
 async function applyTranscript(){
 const text=transcript||draft.description;const e=await api('/extract',{text});
 setDraft(d=>({...d,description:text,days:e.days||d.days,hazard:e.hazard,blocked:e.blocked,language:explicit?lang:e.language}));
 if(!explicit)setLang(e.language);setTranscript('');if(e.hazard){setError('Call 112 now');await speak('Call 112 now');}
 setStep(1);
 }
 async function findDuplicates(){setCandidates(await api('/candidates',draft));}
 async function submit(answer,incident){
 const r=await api('/complaints',{...draft,days:Number(draft.days),language:lang,duplicate:answer,incident});
 setReceipt(r);localStorage.removeItem('civicmesh-draft');setDraft(blank());setPage('receipt');
 }
 async function officers(){setIncidents(await api('/officer'));setPage('officer');}
 const priority=n=>['','Low','Medium','High'][n];
 return <><header><a className="brand" href="/">◈ CivicMesh<span>BENGALURU</span></a><button onClick={()=>setPage('login')}>Officer workspace ↗</button></header>
 <main><div className="notice">ROUND 2 PROTOTYPE · All departments and submissions are simulated</div>
 <nav aria-label="Language">
  {[['kn-IN','ಕನ್ನಡ'],['hi-IN','हिन्दी'],['en-IN','English']].map(([v,n])=>
    <button key={v} aria-pressed={activeLanguage===v} className={activeLanguage===v?'selected':''} onClick={()=>{
      if(page==='tracking'){setTrackingLanguageChoice(v);return;}
      setLang(v);setExplicit(true);change('language',v);
    }}>{n}</button>
  )}
 </nav>
 {error&&<div role="alert" className="alert">{error}</div>}
 {page==='home'&&<><section className="hero"><div className="eyebrow">YOUR NEIGHBOURHOOD. YOUR VOICE.</div><h1>Small reports.<br/><em>Shared progress.</em></h1><p>Help Bengaluru work better, one street at a time. Report a civic issue in your language and follow what happens next.</p><div className="actions"><button className="primary" onClick={()=>{setPage('report');setStep(0);}}>＋ {t.report}</button><button onClick={()=>setPage('lookup')}>{t.track} →</button></div><small>No government submission is made. This is a simulated civic service.</small></section><div className="cards"><article><b>01 · Tell us</b><p>Speak or type in Kannada, Hindi or English.</p></article><article><b>02 · Connect the dots</b><p>Confirm if neighbours reported the same issue.</p></article><article><b>03 · Stay in the loop</b><p>A private link follows your shared incident.</p></article></div></>}
 {page==='report'&&<section className="panel"><div className="eyebrow">REPORT AN ISSUE · STEP {step+1} OF 5</div><h1 className="sm">{[t.issue,t.duration,t.location,t.risk,t.summary][step]}</h1>
 {step===0&&<><p>{cfg.speech?'Sarvam speech available':'Sarvam key not set · text reporting is ready'}</p><div className="actions"><button onClick={()=>run(record)} disabled={voice!=='Idle'}>🎙 Start recording</button><button disabled={voice!=='Listening'} onClick={()=>recorder.current?.stop()}>Stop</button><button onClick={cancel}>Cancel audio</button><span aria-live="polite">{voice}</span></div>{replay&&<audio controls src={replay}/>} {failures>=2&&<p>Try the typed alternative below, then choose a location from the demo map list.</p>}
 <label>Editable transcript / typed report<textarea value={transcript||draft.description} onChange={e=>transcript?setTranscript(e.target.value):change('description',e.target.value)} placeholder="Blocked drain on Indiranagar 100 Feet Road for 4 days"/></label><button className="primary" disabled={(transcript||draft.description).trim().length<4} onClick={()=>run(applyTranscript)}>Use this text →</button></>}
 {step===1&&<><label>Duration in days<input type="number" min="0" max="3650" value={draft.days} onChange={e=>change('days',e.target.value)}/></label><button className="primary" disabled={draft.days===''||Number(draft.days)<0} onClick={()=>setStep(2)}>Next →</button></>}
 {step===2&&<><p>Demo mode: choose a known Bengaluru location. Coordinates are saved only when you confirm.</p>{cfg.locations.slice(0,3).map(l=><button key={l.name} className={'location '+(draft.location===l.name?'selected':'')} onClick={()=>{change('location',l.name);change('confirmed',false);}}>{l.name}<small>{l.lat}° N, {l.lon}° E</small></button>)}<button onClick={()=>navigator.geolocation?.getCurrentPosition(pos=>{const nearest=[...cfg.locations].sort((a,b)=>Math.hypot(a.lat-pos.coords.latitude,a.lon-pos.coords.longitude)-Math.hypot(b.lat-pos.coords.latitude,b.lon-pos.coords.longitude))[0];change('location',nearest.name);change('confirmed',false);setError('Nearest seeded place suggested. Confirm only if this is the issue location.');},()=>setError('Location permission declined. Choose a seeded place.'))}>Suggest nearest place using device location</button><label><input type="checkbox" checked={draft.confirmed} onChange={e=>change('confirmed',e.target.checked)}/> I confirm this issue location</label><button className="primary" disabled={!draft.confirmed||!draft.location} onClick={()=>setStep(3)}>Next →</button></>}
 {step===3&&<><div className="actions"><button className={draft.hazard===true?'selected':''} onClick={()=>{change('hazard',true);setError('Call 112 now');speak('Call 112 now');}}>Yes · Call 112 now</button><button className={draft.hazard===false?'selected':''} onClick={()=>change('hazard',false)}>No immediate danger</button></div><label><input type="checkbox" checked={draft.blocked} onChange={e=>change('blocked',e.target.checked)}/> Access is blocked</label><button className="primary" disabled={draft.hazard===null} onClick={()=>{setStep(4);speak(`${draft.description}. ${draft.days} days. ${draft.location}. ${draft.hazard?'Call 112 now.':''} Please confirm.`);}}>Review →</button></>}
 {step===4&&<><dl>{[['Issue',draft.description,0],['Duration',draft.days+' days',1],['Location',draft.location,2],['Safety',draft.hazard?'Immediate danger':'No immediate danger',3]].map(([k,v,s])=><div key={k}><dt>{k}</dt><dd>{v} <button onClick={()=>setStep(s)}>Edit</button></dd></div>)}</dl><button onClick={()=>speak(`${draft.description}. ${draft.location}. ${draft.days} days.`)}>Speak summary</button>
 {candidates===null?<button className="primary" onClick={()=>run(findDuplicates)}>Confirm summary & check nearby issues</button>:<div className="duplicate"><h2>Is this the same issue?</h2>{candidates.length?candidates.map(c=><article key={c.id}><b>{c.description}</b><p>{c.location} · {Math.round(c.distance)} m · similarity {Number(c.similarity).toFixed(2)}</p><button className="primary" onClick={()=>run(()=>submit('yes',c.id))}>Yes, link my complaint</button></article>):<p>No matching open incident within 100 metres.</p>}<button onClick={()=>run(()=>submit('no'))}>No · create a separate incident</button><button onClick={()=>run(()=>submit('unsure'))}>Unsure · separate and flag for review</button></div>}</>}
 {step>0&&<button className="back" onClick={()=>{setStep(step-1);setCandidates(null);}}>← Back</button>}</section>}
 {page==='receipt'&&receipt&&<section className="panel"><div className="eyebrow">SIMULATED RECEIPT</div><h1 className="sm">Your voice is on the map.</h1><p>No report was sent to the government.</p><p className="ref">{receipt.reference}</p><p>Keep this private tracking link. Anyone with it can see your report.</p><a className="button primary" href={receipt.url}>Track this complaint →</a><p><input readOnly aria-label="Private tracking link" value={location.origin+receipt.url}/></p></section>}
 {page==='lookup'&&<section className="panel"><h1 className="sm">{t.track}</h1><p>Paste the private tracking link from your simulated receipt. A reference alone cannot expose a complaint.</p><input value={link} onChange={e=>setLink(e.target.value)} placeholder="http://localhost:3000/track/…"/><button className="primary" onClick={()=>{const match=link.match(/\/track\/([a-f0-9]{64})$/);if(match)location.href='/track/'+match[1];else setError('Enter a valid private tracking link');}}>Open tracking</button></section>}
 {page==='tracking'&&update&&<section className="panel">
  <div className="eyebrow">SIMULATED · PRIVATE TRACKING</div>
  <h1 className="sm">{update.status}</h1>
  <p className="ref">{track.reference}</p>
  <h2>{track.description}</h2>
  <p>{track.location} · {update.team} (simulated)</p>
  <p>Priority: {priority(track.priority)}</p>
  {update.deadline&&<p>Demo target deadline (IST): {update.deadline}</p>}
  <p>Last stored update: {new Date(track.updated_at).toLocaleString()}</p>
  <p>Requests recorded: {track.requests}</p>
  <button onClick={()=>run(refreshTrack)}>Refresh status</button>
  <button disabled={!cfg.speech||voice==='Speaking'} onClick={()=>speak(update.text,update.language)}>
   {voice==='Speaking'?update.speaking:update.listen}
  </button>
  {cfg.speech===false&&<p role="status">{update.unavailable}</p>}
  <button onClick={()=>run(async()=>{await api('/track/'+token+'/requests',{kind:track.status==='Resolved'?'reopen':'escalation'});await refreshTrack();})}>{track.status==='Resolved'?'Request reopening':'Request escalation'}</button>
  <p>No government submission was made. Requests are recorded for simulated officer review.</p>
 </section>}
 {page==='login'&&<section className="panel"><h1 className="sm">Officer sign-in</h1>{cfg.demo&&<p>Local demo password: <code>civicmesh-demo</code></p>}<form onSubmit={e=>{e.preventDefault();run(async()=>{await api('/login',{password});await officers();});}}><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary">Sign in</button></form></section>}
 {page==='officer'&&<section><h1 className="sm">Bengaluru incident desk</h1><p>Simulated departments · Safety priority first, then stored deadline</p><div className="map" aria-label="Schematic Bengaluru location map">{cfg.locations.map((l,i)=><div key={l.name} style={{left:10+i*28+'%',top:20+(i%2)*35+'%'}}>📍<b>{l.name}</b><small>{l.lat}, {l.lon}</small></div>)}<span>SCHEMATIC · NOT TO SCALE</span></div><div className="actions"><select aria-label="Department filter" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','Drainage','Roads','Solid Waste','Electrical','Manual Review'].map(x=><option key={x}>{x}</option>)}</select><button onClick={()=>run(officers)}>Refresh queue</button></div><div className="queue">{incidents.filter(i=>filter==='All'||i.department===filter).map(i=><article key={i.id}><span className={'badge p'+i.priority}>{priority(i.priority)}</span><h2>{i.description}</h2><p>{i.location} · {i.complaints} complaints · {i.requests} resident requests</p><small>{i.id}</small><p>Target: {new Date(i.deadline).toLocaleString()}</p>{i.review&&<p className="alert">Uncertain duplicate: compare nearby incidents and mark reviewed.</p>}<label>Status<select value={i.status} onChange={e=>setIncidents(all=>all.map(x=>x.id===i.id?{...x,status:e.target.value}:x))}>{['Submitted','Assigned','In Progress','Resolved'].map(s=><option key={s}>{s}</option>)}</select></label><label>Department<select value={i.department} onChange={e=>setIncidents(all=>all.map(x=>x.id===i.id?{...x,department:e.target.value}:x))}>{['Drainage','Roads','Solid Waste','Electrical','Manual Review'].map(s=><option key={s}>{s}</option>)}</select></label><label><input type="checkbox" checked={!i.review} onChange={e=>setIncidents(all=>all.map(x=>x.id===i.id?{...x,review:!e.target.checked}:x))}/> Duplicate review complete</label><button onClick={()=>run(async()=>{await api('/officer/'+i.id,{status:i.status,department:i.department,review:i.review},'PATCH');await officers();})}>Save incident</button></article>)}</div></section>}
 </main><footer>CivicMesh / Built for the people of Bengaluru <span>Simulated hackathon prototype</span></footer></>;
}
createRoot(document.getElementById('root')).render(<App/>);
