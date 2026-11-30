import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import fs from 'node:fs/promises';
import express from 'express';
import pg from 'pg';
import multer from 'multer';
import {locations,departments,extract,vector,priority,validate} from './domain.js';
import {embed,assertEmbeddingMode} from './embeddings.js';
import {seed} from '../db/seed.js';
const pool = new pg.Pool({connectionString:process.env.DATABASE_URL||'postgres://civicmesh:local-demo-only@localhost:5432/civicmesh'});
await pool.query(await fs.readFile(new URL('../db/schema.sql',import.meta.url),'utf8'));
await assertEmbeddingMode(pool);
await seed(pool);
const app=express();
app.disable('x-powered-by');
app.use(express.json({limit:'32kb'}));
app.use((req,res,next)=>{res.set('Referrer-Policy','no-referrer');res.set('Cache-Control','no-store');next();});
const sessions=new Map();
const attempts=new Map();
app.post('/api/login',(req,res)=>{
 const now=Date.now(); const a=attempts.get(req.ip)||{n:0,time:now};
 if(now-a.time>60000){a.n=0;a.time=now;} a.n++;attempts.set(req.ip,a);
 if(a.n>15)return res.status(429).json({error:'Try again in a minute'});
 const demo=process.env.DEMO_MODE==='true';
 const expected=demo?'civicmesh-demo':process.env.OFFICER_PASSWORD;
 const supplied=String(req.body.password||'');
 if(!expected||supplied.length!==expected.length||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return res.status(401).json({error:'Invalid sign-in'});
 const token=randomBytes(32).toString('hex');sessions.set(token,now+8*3600000);
 res.cookie('officer',token,{httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='true',maxAge:8*3600000});res.json({ok:true});
});
function officer(req,res,next){
 const token=req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('officer='))?.slice(8);
 if(!token||!sessions.has(token)||sessions.get(token)<Date.now())return res.status(401).json({error:'Officer sign-in required'});
 if(req.method!=='GET'&&req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.get('host')}`)return res.sendStatus(403);
 next();
}
app.get('/api/config',(req,res)=>res.json({speech:!!process.env.SARVAM_API_KEY,locations,demo:process.env.DEMO_MODE==='true'}));
app.post('/api/extract',(req,res)=>res.json(extract(String(req.body.text||'').slice(0,3000))));
async function candidates(client,b){
 const l=locations.find(x=>x.name===b.location);if(!l)return [];
 const result=await client.query(`SELECT id,description,location,status,
 1-(embedding <=> $1::vector) AS similarity,
 6371000*acos(least(1.0,greatest(-1.0,sin(radians(lat))*sin(radians($3::float8))+cos(radians(lat))*cos(radians($3::float8))*cos(radians(lon-$4::float8))))) AS distance
 FROM incidents WHERE category=$2 AND status<>'Resolved'
 AND 1-(embedding <=> $1::vector)>=0.80
 AND 6371000*acos(least(1.0,greatest(-1.0,sin(radians(lat))*sin(radians($3::float8))+cos(radians(lat))*cos(radians($3::float8))*cos(radians(lon-$4::float8)))))<=100
 ORDER BY embedding <=> $1::vector LIMIT 3`,[await embed(b.description),extract(b.description).category,l.lat,l.lon]);
 return result.rows;
}
app.post('/api/candidates',async(req,res)=>res.json(await candidates(pool,req.body)));
app.post('/api/complaints',async(req,res)=>{
 const b=req.body;validate(b);
 const hash=createHash('sha256').update(JSON.stringify([b.description,b.location,b.days,b.hazard,b.blocked,b.language,b.duplicate,b.incident||null])).digest('hex');
 const c=await pool.connect();
 try{
 await c.query('BEGIN');
 // One transaction lock serializes candidate checks, linking and retries.
 await c.query('SELECT pg_advisory_xact_lock(42192)');
 const old=(await c.query('SELECT * FROM complaints WHERE idempotency_key=$1',[b.key])).rows[0];
 if(old){if(old.payload_hash!==hash){res.status(409).json({error:'Retry key already used for another payload'});return;}res.json({reference:old.reference,url:`/track/${old.token}`,incident:old.incident_id});return;}
 const possible=await candidates(c,b);
 let incident=b.duplicate==='yes'?possible.find(i=>i.id===b.incident)?.id:null;
 if(b.duplicate==='yes'&&!incident)throw Error('Suggested incident changed; review duplicates again');
 const e={...extract(b.description),days:b.days,hazard:b.hazard,blocked:b.blocked};
 if(!incident){
 incident=randomUUID();const l=locations.find(x=>x.name===b.location);
 await c.query(`INSERT INTO incidents(id,category,description,location,lat,lon,embedding,department,priority,review,deadline)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now()+($11::int*interval '1 hour'))`,[incident,e.category,b.description,l.name,l.lat,l.lon,await embed(b.description),departments[e.category],priority(e),b.duplicate==='unsure',e.hazard?4:priority(e)===2?48:120]);
 }else await c.query(`UPDATE incidents SET priority=greatest(priority,$2),deadline=least(deadline,now()+($3::int*interval '1 hour')),updated_at=now() WHERE id=$1`,[incident,priority(e),e.hazard?4:priority(e)===2?48:120]);
 const id=randomUUID(),token=randomBytes(32).toString('hex'),reference='CM-'+id.toUpperCase();
 await c.query('INSERT INTO complaints(id,reference,token,incident_id,description,language,idempotency_key,payload_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[id,reference,token,incident,b.description,b.language,b.key,hash]);
 await c.query('COMMIT');res.status(201).json({reference,url:`/track/${token}`,incident});
 }catch(err){await c.query('ROLLBACK');throw err;}finally{await c.query('ROLLBACK');c.release();}
});
app.get('/api/track/:token',async(req,res)=>{
 const r=await pool.query(`SELECT c.reference,c.language,c.description,i.status,i.department,i.priority,i.deadline,i.updated_at,i.location,
 (SELECT count(*) FROM requests r WHERE r.complaint_id=c.id) AS requests FROM complaints c JOIN incidents i ON i.id=c.incident_id WHERE c.token=$1`,[req.params.token]);
 if(!r.rowCount)return res.status(404).json({error:'Private link not found'});res.json(r.rows[0]);
});
app.post('/api/track/:token/requests',async(req,res)=>{
 const r=(await pool.query('SELECT c.id,i.status FROM complaints c JOIN incidents i ON i.id=c.incident_id WHERE token=$1',[req.params.token])).rows[0];
 if(!r)return res.sendStatus(404);
 const kind=req.body.kind;
 if(!['escalation','reopen'].includes(kind)||(kind==='reopen')!==(r.status==='Resolved'))return res.status(400).json({error:'Request is not valid for this status'});
 await pool.query('INSERT INTO requests(id,complaint_id,kind) VALUES($1,$2,$3)',[randomUUID(),r.id,kind]);res.json({ok:true});
});
app.get('/api/officer',officer,async(req,res)=>res.json((await pool.query(`SELECT i.*,count(c.id)::int AS complaints,
 (SELECT count(*) FROM requests r JOIN complaints x ON x.id=r.complaint_id WHERE x.incident_id=i.id)::int AS requests
 FROM incidents i LEFT JOIN complaints c ON c.incident_id=i.id GROUP BY i.id ORDER BY priority DESC,deadline ASC`)).rows));
app.patch('/api/officer/:id',officer,async(req,res)=>{
 const {status,department,review}=req.body;
 if(!['Submitted','Assigned','In Progress','Resolved'].includes(status)||!Object.values(departments).includes(department)||typeof review!=='boolean')throw Error('Invalid incident update');
 const r=await pool.query('UPDATE incidents SET status=$2,department=$3,review=$4,updated_at=now() WHERE id=$1 RETURNING id',[req.params.id,status,department,review]);
 if(!r.rowCount)return res.sendStatus(404);res.json({ok:true});
});
const upload=multer({limits:{fileSize:8*1024*1024}});
async function sarvam(endpoint,body,json=false){
 if(!process.env.SARVAM_API_KEY)throw Error('Sarvam key not set');
 const r=await fetch(`https://api.sarvam.ai/${endpoint}`,{method:'POST',headers:{'api-subscription-key':process.env.SARVAM_API_KEY,...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(body):body,signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error(`Speech service unavailable (${r.status}); use text`);return r.json();
}
app.post('/api/speech/transcribe',upload.single('audio'),async(req,res)=>{
 if(!req.file)throw Error('No audio received');
 const extension={'audio/webm':'webm','audio/mp4':'mp4','audio/ogg':'ogg','audio/wav':'wav'}[req.file.mimetype.split(';')[0]];
 if(!extension)throw Error('Unsupported audio format. Type your report instead.');
 const f=new FormData();f.set('file',new Blob([req.file.buffer],{type:req.file.mimetype}),'recording.'+extension);f.set('model','saaras:v4');f.set('mode','codemix');
 if(['kn-IN','hi-IN','en-IN'].includes(req.body.language))f.set('language_code',req.body.language);
 res.json(await sarvam('speech-to-text',f));
});
app.post('/api/speech/speak',async(req,res)=>{
 const language_code=['kn-IN','hi-IN','en-IN'].includes(req.body.language)?req.body.language:'en-IN';
 res.json(await sarvam('text-to-speech',{text:String(req.body.text||'').slice(0,2500),language_code,model:'bulbul:v3',speaker:'shubh'},true));
});
app.use(express.static('dist'));
app.get('/{*path}',(req,res)=>res.sendFile('index.html',{root:'dist'}));
app.use((err,req,res,next)=>{console.error(err.message);res.status(400).json({error:err.message});});
app.listen(process.env.PORT||3000,()=>console.log('CivicMesh ready on port '+(process.env.PORT||3000)));
