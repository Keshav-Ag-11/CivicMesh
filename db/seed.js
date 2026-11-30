import {embed} from '../server/embeddings.js';
import {randomUUID,randomBytes} from 'node:crypto';
import {locations,vector,departments} from '../server/domain.js';
export async function seed(pool){
 const c=await pool.connect();
 try{
 await c.query('BEGIN');await c.query('SELECT pg_advisory_xact_lock(42192)');
 if((await c.query("SELECT 1 FROM metadata WHERE key='seed-v1'")).rowCount){await c.query('COMMIT');return;}
 for(let n=0;n<300;n++){
 const category=['drainage','pothole','garbage','streetlight'][n%4];
 const l=locations[n%3];const id=randomUUID();
 const description=n===0?'Blocked drain for 4 days':n===3?'Exposed wire near streetlight':`${category} maintenance issue ${n+1}`;
 const lat=n<4?l.lat:l.lat+.003*(1+Math.floor(n/12));
 await c.query(`INSERT INTO incidents(id,category,description,location,lat,lon,embedding,department,priority,deadline) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,now()+interval '48 hours')`,[id,category,description,l.name,lat,l.lon,await embed(description),departments[category],n===3?3:n===0?2:1]);
 await c.query(`INSERT INTO complaints(id,reference,token,incident_id,description,language,idempotency_key,payload_hash) VALUES($1,$2,$3,$4,$5,'en-IN',$6,'seed')`,[randomUUID(),`SYNTHETIC-${n+1}`,randomBytes(32).toString('hex'),id,description,`seed-${n}`]);
 }
 await c.query("INSERT INTO metadata VALUES('seed-v1')");await c.query('COMMIT');
 }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}
