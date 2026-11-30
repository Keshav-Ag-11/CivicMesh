import React,{lazy,Suspense,useEffect,useMemo,useState,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {trackingLanguage,trackingUpdate} from './tracking.js';
import './style.css';
import {uiCopy,departmentValues,statusValues} from './uiCopy.js';
import ReportVoice from './ReportVoice.jsx';
import DuplicateReview from './DuplicateReview.jsx';
import BrowserStatusSpeech from './BrowserStatusSpeech.jsx';
import GuidedReport from './GuidedReport.jsx';
import {voiceCopy} from './voiceGuide.js';
import {useSpeechOutput} from './useSpeechOutput.js';

const IncidentMap=lazy(()=>import('./IncidentMap.jsx'));

const api=async(path,body,method='POST',signal)=>{
 const r=await fetch('/api'+path,{method:body?method:'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal});
 const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j;
};
const labels={
 'en-IN':{report:'Report an Issue',track:'Track a Complaint',issue:'Describe the issue',duration:'How many days has this lasted?',location:'Where is the issue?',risk:'Is there an immediate safety hazard?',summary:'Review your report',submit:'Confirm and submit'},
 'kn-IN':{report:'ಸಮಸ್ಯೆ ವರದಿ ಮಾಡಿ',track:'ದೂರು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',issue:'ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ',duration:'ಎಷ್ಟು ದಿನಗಳಿಂದ ಇದೆ?',location:'ಸಮಸ್ಯೆ ಎಲ್ಲಿದೆ?',risk:'ತಕ್ಷಣದ ಅಪಾಯವಿದೆಯೇ?',summary:'ವರದಿಯನ್ನು ಪರಿಶೀಲಿಸಿ',submit:'ದೃಢೀಕರಿಸಿ ಸಲ್ಲಿಸಿ'},
 'hi-IN':{report:'समस्या दर्ज करें',track:'शिकायत देखें',issue:'समस्या बताएं',duration:'कितने दिनों से है?',location:'समस्या कहाँ है?',risk:'क्या तत्काल खतरा है?',summary:'अपनी रिपोर्ट जाँचें',submit:'पुष्टि करके भेजें'}
};
const blank=()=>({description:'',days:'',location:'',confirmed:false,hazard:null,safetyConfirmed:false,blocked:false,language:'',key:crypto.randomUUID()});
function App(){
 const [cfg,setCfg]=useState({locations:[]}),[page,setPage]=useState(location.pathname.startsWith('/track/')?'tracking':'home');
 const [draft,setDraft]=useState(()=>{try{return JSON.parse(localStorage.getItem('civicmesh-draft'))||blank();}catch{return blank();}});
 const [lang,setLang]=useState(draft.language||'en-IN'),[explicit,setExplicit]=useState(!!draft.language);
 const [step,setStep]=useState(0),[error,setError]=useState(''),[receipt,setReceipt]=useState(null),[candidates,setCandidates]=useState(null);
 const [editingFromReview,setEditingFromReview]=useState(false);
 const [track,setTrack]=useState(null),[link,setLink]=useState(''),[password,setPassword]=useState(''),[incidents,setIncidents]=useState([]),[filter,setFilter]=useState('All');
 const visibleIncidents=useMemo(()=>incidents.filter(incident=>filter==='All'||incident.department===filter),[filter,incidents]);
 const [trackingLanguageChoice,setTrackingLanguageChoice]=useState(null);
 const activeLanguage=page==='tracking'?trackingLanguage(track?.language,trackingLanguageChoice):lang;
 const t=labels[activeLanguage];
 const ui=uiCopy[activeLanguage];
 const departmentLabel=value=>ui.departments[departmentValues.indexOf(value)]||value;
 const update=page==='tracking'&&track?trackingUpdate(track,activeLanguage):null;
 useEffect(()=>{document.documentElement.lang=activeLanguage.slice(0,2);},[activeLanguage]);
 useEffect(()=>{api('/config').then(setCfg).catch(e=>setError(e.message));},[]);
 useEffect(()=>{localStorage.setItem('civicmesh-draft',JSON.stringify(draft));},[draft]);
 const change=(key,value)=>{setDraft(d=>({...d,[key]:value}));setCandidates(null);};
 const run=async(fn)=>{setError('');try{await fn();}catch(e){setError(e.message);}};
 const token=location.pathname.split('/')[2];
 async function refreshTrack(){setTrack(await api('/track/'+token));}
 useEffect(()=>{if(page!=='tracking'||!token)return;refreshTrack().catch(e=>setError(e.message));const id=setInterval(()=>refreshTrack().catch(()=>{}),5000);return()=>clearInterval(id);},[page]);
 const [transcript,setTranscript]=useState(null);
 const detectedLanguage=useRef(null);
 const playback=useSpeechOutput(api);
 const {speak: readAloud,stop: stopPlayback,speaking}=playback;
 const {speech}=cfg;
 const receiptCopy=voiceCopy[receipt?.language || lang];
 function speak(text,language=lang,reportFailure=false){
  return readAloud(text,language,speech).then(result=>{
   if(reportFailure&&result==='unavailable')setError(voiceCopy[language].audioUnavailable);
  });
 }
 useEffect(()=>{
  if(page==='receipt'&&receipt?.guided)void readAloud(receiptCopy.receipt(receipt.reference),receipt.language,speech);
 },[page,receipt,receiptCopy,readAloud,speech]);
 async function applyTranscript(){
 const text=(transcript??draft.description).trim();const e=await api('/extract',{text});
 const reportLanguage=explicit?lang:detectedLanguage.current||e.language;
 setDraft(d=>({...d,description:text,days:e.days??d.days,hazard:null,safetyConfirmed:false,blocked:e.blocked,language:reportLanguage,
  location:e.location??d.location,confirmed:(!e.location||e.location===d.location)&&d.confirmed}));
 setCandidates(null);
 if(!explicit)setLang(reportLanguage);setTranscript(null);if(e.hazard){setError('Call 112 now');void speak('Call 112 now',reportLanguage);}
 setStep(1);
 }
 function confirmSafety(hazard){
  setDraft(d=>({...d,hazard,safetyConfirmed:true}));
  setCandidates(null);
  setError(hazard?'Call 112 now':'');
  if(hazard)void speak('Call 112 now');
  else stopPlayback();
 }
 function continueReport(){
  setStep(editingFromReview?4:step+1);
  setEditingFromReview(false);
 }
 function editReviewedField(targetStep){
  setEditingFromReview(targetStep!==0);
  setCandidates(null);
  setStep(targetStep);
 }
 function speakSummary(){
  void speak(`Report text: ${draft.description}. Confirmed location: ${draft.location}. Confirmed duration: ${draft.days} days. ${draft.hazard?'Call 112 now.':''} Please confirm.`);
 }
 async function findDuplicates(){setCandidates(await api('/candidates',draft));}
 async function submit(report,answer,incident,guided=false){
 const language=report.language||lang;
 const r=await api('/complaints',{...report,days:Number(report.days),language,duplicate:answer,incident});
 setReceipt({...r,guided,language});detectedLanguage.current=null;localStorage.removeItem('civicmesh-draft');setDraft(blank());setPage('receipt');
 }
 function useReportForm(){
  let next=0;
  if(draft.description){
   if(draft.days===''||draft.days==null)next=1;
   else if(!draft.confirmed)next=2;
   else if(!draft.safetyConfirmed)next=3;
   else next=4;
  }
  setStep(next);
  setCandidates(null);
  setPage('report');
 }
 async function officers(){setIncidents(await api('/officer'));setPage('officer');}
 const priority=n=>ui.priorities[n];
 return <><header><a className="brand" href="/">◈ CivicMesh<span>{ui.city}</span></a><button onClick={()=>setPage('login')}>{ui.workspace} ↗</button></header>
 <main>
 <nav aria-label={activeLanguage==='kn-IN'?'ಭಾಷೆ':activeLanguage==='hi-IN'?'भाषा':'Language'}>
  {[['kn-IN','ಕನ್ನಡ'],['hi-IN','हिन्दी'],['en-IN','English']].map(([v,n])=>
    <button key={v} aria-pressed={activeLanguage===v} className={activeLanguage===v?'selected':''} onClick={()=>{
      if(page==='tracking'){setTrackingLanguageChoice(v);return;}
      setLang(v);setExplicit(true);change('language',v);
    }}>{n}</button>
  )}
 </nav>
 {error&&<div role="alert" className="alert">{error}</div>}
 {page==='home'&&<><section className="hero"><div className="eyebrow">{ui.eyebrow}</div><h1>{ui.headline}<br/><em>{ui.accent}</em></h1><p>{ui.intro}</p><div className="actions"><button className="primary" onClick={()=>setPage('guided')}>🎙 {voiceCopy[lang].start}</button><button onClick={()=>{setPage('report');setStep(0);}}>{t.report}</button><button onClick={()=>setPage('lookup')}>{t.track} →</button></div><small>{ui.disclaimer}</small></section><ol className="home-steps">{ui.steps.map((title,index)=><li key={index}><span className="step-number" aria-hidden="true">0{index+1}</span><div><b>{title}</b><p>{ui.details[index]}</p></div></li>)}</ol></>}
 {page==='guided'&&<GuidedReport key={lang} api={api} config={cfg} draft={draft} setDraft={setDraft} language={lang}
  playback={playback} onSubmit={(report,answer,incident)=>submit(report,answer,incident,true)}
  onForm={useReportForm}/>}
 {page==='report'&&<section className="panel"><div className="eyebrow">REPORT AN ISSUE · STEP {step+1} OF 5</div><h1 className="sm">{[t.issue,t.duration,t.location,t.risk,t.summary][step]}</h1>
 {step===0&&<><ReportVoice speech={cfg.speech} language={lang} languageHint={explicit?lang:detectedLanguage.current}
  stopPlayback={stopPlayback}
  onTranscript={(text,language)=>{
   detectedLanguage.current=Object.hasOwn(labels,language)?language:null;
   setTranscript(text);
  }}/>
 <label>Editable transcript / typed report<textarea value={transcript??draft.description} onChange={e=>transcript!==null?setTranscript(e.target.value):change('description',e.target.value)} placeholder="Blocked drain on Indiranagar 100 Feet Road for 4 days"/></label><button className="primary" disabled={(transcript??draft.description).trim().length<4} onClick={()=>run(applyTranscript)}>Use this text →</button></>}
 {step===1&&<><label>Duration in days<input type="number" min="0" max="3650" value={draft.days} onChange={e=>change('days',e.target.value)}/></label><button className="primary" disabled={draft.days===''||!Number.isInteger(Number(draft.days))||Number(draft.days)<0||Number(draft.days)>3650} onClick={continueReport}>{editingFromReview?'Save and review':'Next →'}</button></>}
 {step===2&&<><p>Demo mode: choose a known Bengaluru location. Coordinates are saved only when you confirm.</p>{cfg.locations.slice(0,3).map(l=><button key={l.name} className={'location '+(draft.location===l.name?'selected':'')} onClick={()=>{change('location',l.name);change('confirmed',false);}}>{l.name}<small>{l.lat}° N, {l.lon}° E</small></button>)}<button onClick={()=>navigator.geolocation?.getCurrentPosition(pos=>{const nearest=[...cfg.locations].sort((a,b)=>Math.hypot(a.lat-pos.coords.latitude,a.lon-pos.coords.longitude)-Math.hypot(b.lat-pos.coords.latitude,b.lon-pos.coords.longitude))[0];change('location',nearest.name);change('confirmed',false);setError('Nearest seeded place suggested. Confirm only if this is the issue location.');},()=>setError('Location permission declined. Choose a seeded place.'))}>Suggest nearest place using device location</button><label><input type="checkbox" checked={draft.confirmed} onChange={e=>change('confirmed',e.target.checked)}/> I confirm this issue location</label><button className="primary" disabled={!draft.confirmed||!draft.location} onClick={continueReport}>{editingFromReview?'Save and review':'Next →'}</button></>}
 {step===3&&<><div className="actions"><button aria-pressed={!!draft.safetyConfirmed&&draft.hazard===true} className={draft.safetyConfirmed&&draft.hazard===true?'selected':''} onClick={()=>confirmSafety(true)}>Yes · Call 112 now</button><button aria-pressed={!!draft.safetyConfirmed&&draft.hazard===false} className={draft.safetyConfirmed&&draft.hazard===false?'selected':''} onClick={()=>confirmSafety(false)}>No immediate danger</button></div><label><input type="checkbox" checked={draft.blocked} onChange={e=>change('blocked',e.target.checked)}/> Access is blocked</label><button className="primary" disabled={!draft.safetyConfirmed} onClick={()=>{continueReport();speakSummary();}}>{editingFromReview?'Save and review':'Review →'}</button></>}
 {step===4&&<><dl>{[['Report text',draft.description,0],['Duration',draft.days+' days',1],['Location',draft.location,2],['Safety',draft.hazard?'Immediate danger':'No immediate danger',3]].map(([k,v,s])=><div key={k}><dt>{k}</dt><dd>{v} <button aria-label={`Edit ${k.toLowerCase()}`} onClick={()=>editReviewedField(s)}>Edit</button></dd></div>)}</dl><button onClick={speakSummary}>Speak summary</button>
 <DuplicateReview
  candidates={candidates}
  language={lang}
  onCheck={()=>run(findDuplicates)}
  onChoose={(answer,incident)=>run(()=>submit(draft,answer,incident))}
 /></>}
 {step>0&&!editingFromReview&&<button className="back" onClick={()=>{setStep(step-1);setCandidates(null);}}>← Back</button>}</section>}
 {page==='receipt'&&receipt&&<section className="panel"><div className="eyebrow">SIMULATED RECEIPT</div><h1 className="sm">Your voice is on the map.</h1><p>No report was sent to the government.</p><p className="ref">{receipt.reference}</p><button disabled={speaking} onClick={()=>speak(receiptCopy.receipt(receipt.reference),receipt.language,true)}>{receiptCopy.speakReceipt}</button><p>Keep this private tracking link. Anyone with it can see your report.</p><a className="button primary" href={receipt.url}>Track this complaint →</a><p><input readOnly aria-label="Private tracking link" value={location.origin+receipt.url}/></p></section>}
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
  {cfg.speech ? (
   <button disabled={speaking} onClick={()=>speak(update.text,update.language,true)}>
    {speaking?update.speaking:update.listen}
   </button>
  ) : <BrowserStatusSpeech key={update.language} update={update}/>}
  <button onClick={()=>run(async()=>{await api('/track/'+token+'/requests',{kind:track.status==='Resolved'?'reopen':'escalation'});await refreshTrack();})}>{track.status==='Resolved'?'Request reopening':'Request escalation'}</button>
  <p>No government submission was made. Requests are recorded for simulated officer review.</p>
 </section>}
 {page==='login'&&<section className="login-scene"><svg className="login-portrait" viewBox="0 0 360 440" fill="none" aria-hidden="true" focusable="false"><circle cx="175" cy="181" r="132" fill="#e6eddf"/><path d="M45 422c5-68 29-99 80-116l25-9h61l28 10c48 17 72 49 77 115" fill="#d6e3ce"/><path d="M145 266v31c0 21 65 21 65 0v-35" fill="#f5f5ed"/><path d="M122 156c-12-10-21 0-17 16 2 10 8 17 17 17 7 44 27 75 58 75s53-31 59-75c9 0 15-7 17-17 4-16-5-26-17-16V119H122z" fill="#f5f5ed"/><path d="M119 161c-19-37-9-79 21-91 16-25 58-24 78-9 35 4 47 46 26 99l-10-37c-30 7-57-3-77-20-7 21-19 34-35 38z" fill="#6f8d70"/><g stroke="#54765b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M122 163c-13-10-21 0-17 15 3 10 8 15 17 15 8 42 28 71 58 71s51-29 59-71c9 0 14-5 17-15 4-15-4-25-17-15"/><path d="M145 269v27m65-27v27M45 422c5-68 29-99 80-116l20-7c14 24 56 24 65 0l29 8c48 17 72 49 77 115M136 307c5 39 78 39 88 0M95 377l-4 45m174-45 4 45"/><path d="M140 170c6-5 13-5 19-1m41 0c6-4 13-4 19 1m-41 6-4 24h10m-24 20c11 10 28 10 39 0"/></g><path d="M62 117c-12 23-17 50-15 75m240 65c-8 17-20 32-35 44" stroke="#93ae89" strokeWidth="2" strokeLinecap="round"/></svg><div className="panel login-panel"><h1 className="sm">{ui.login}</h1>{cfg.demo&&<p>{ui.demoPassword}: <code>civicmesh-demo</code></p>}<form onSubmit={e=>{e.preventDefault();run(async()=>{await api('/login',{password});await officers();});}}><label className="officer-password">{ui.password}<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary">{ui.signin}</button></form></div></section>}
 {page==='officer'&&<section><h1 className="sm">{ui.desk}</h1><p>{ui.deskIntro}</p><div className="actions"><select aria-label={ui.filter} value={filter} onChange={e=>setFilter(e.target.value)}>{departmentValues.map(x=><option key={x} value={x}>{departmentLabel(x)}</option>)}</select><button onClick={()=>run(officers)}>{ui.refresh}</button></div><Suspense fallback={<p role="status">{ui.map}</p>}><IncidentMap incidents={visibleIncidents}/></Suspense><div className="queue">{visibleIncidents.map(i=><article key={i.id}><span className={'badge p'+i.priority}>{priority(i.priority)}</span><h2>{i.description}</h2><p>{i.location} · {i.complaints} {ui.complaints} · {i.requests} {ui.requests}</p><small>{i.id}</small><p>{ui.target}: {new Date(i.deadline).toLocaleString(activeLanguage)}</p>{i.review&&<p className="alert">{ui.review}</p>}<label>{ui.status}<select value={i.status} onChange={e=>setIncidents(all=>all.map(x=>x.id===i.id?{...x,status:e.target.value}:x))}>{statusValues.map((s,index)=><option key={s} value={s}>{ui.statuses[index]}</option>)}</select></label><label>{ui.department}<select value={i.department} onChange={e=>setIncidents(all=>all.map(x=>x.id===i.id?{...x,department:e.target.value}:x))}>{departmentValues.slice(1).map(s=><option key={s} value={s}>{departmentLabel(s)}</option>)}</select></label><label><input type="checkbox" checked={!i.review} onChange={e=>setIncidents(all=>all.map(x=>x.id===i.id?{...x,review:!e.target.checked}:x))}/> {ui.reviewed}</label><button onClick={()=>run(async()=>{await api('/officer/'+i.id,{status:i.status,department:i.department,review:i.review},'PATCH');await officers();})}>{ui.save}</button></article>)}</div></section>}
 </main><footer>CivicMesh / {ui.footer}</footer></>;
}
createRoot(document.getElementById('root')).render(<App/>);
