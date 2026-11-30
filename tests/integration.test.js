// Integration tests run against an already-started app and its real PostgreSQL database.
import test from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.TEST_URL;
const call=async(path,body,{method=body?'POST':'GET',headers={}}={})=>{
 const r=await fetch(base+'/api'+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...headers},body:body?JSON.stringify(body):undefined});
 return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')};
};
test('full no-key registration, linking, retry, permissions and tracking',{skip:!base},async()=>{
 const make=(text)=>({description:text,location:'Indiranagar 100 Feet Road',confirmed:true,days:4,hazard:false,blocked:true,language:'en-IN',duplicate:'no',key:crypto.randomUUID()});
 const first=make('Blocked drain integration');const a=await call('/complaints',first);assert.equal(a.status,201);
 const retry=await call('/complaints',first);assert.equal(retry.data.reference,a.data.reference);
 const conflict=await call('/complaints',{...first,description:'different drain'});assert.equal(conflict.status,409);
 const receipts=[[a.data,'en-IN']];
 for(const [text,language] of [['ಚರಂಡಿ ಮುಚ್ಚಿದೆ 4 ದಿನ','kn-IN'],['नाली बंद है 4 दिन','hi-IN']]){
 const b={...make(text),language};const c=await call('/candidates',b);assert.ok(c.data.some(x=>x.id===a.data.incident));
 const result=await call('/complaints',{...b,duplicate:'yes',incident:a.data.incident});assert.equal(result.data.incident,a.data.incident);receipts.push([result.data,language]);
 }
 assert.equal(new Set(receipts.map(([receipt])=>receipt.reference)).size,3);
 assert.equal(new Set(receipts.map(([receipt])=>receipt.url)).size,3);
 const rejected=await call('/complaints',make('Blocked drain another'));assert.notEqual(rejected.data.incident,a.data.incident);
 const unsure=await call('/complaints',{...make('Blocked drain uncertain'),duplicate:'unsure'});assert.notEqual(unsure.data.incident,a.data.incident);
 const pothole=await call('/candidates',make('pothole'));assert.ok(!pothole.data.some(x=>x.id===a.data.incident));
 const hazard=await call('/complaints',{...make('Exposed wire'),hazard:true,days:0});
 const h=await call(hazard.data.url.replace('/track/','/track/'));assert.equal(h.data.priority,3);
 assert.equal((await call('/officer')).status,401);
 const login=await call('/login',{password:'civicmesh-demo'});assert.equal(login.status,200);const cookie=login.cookie.split(';')[0];
 const queue=await call('/officer',null,{headers:{cookie}});assert.equal(queue.data[0].priority,3);
 assert.equal(queue.data.find(i=>i.id===unsure.data.incident).review,true);
 const saved=await call('/officer/'+a.data.incident,{status:'In Progress',department:'Drainage',review:false},{method:'PATCH',headers:{cookie}});assert.equal(saved.status,200);
 for(const [receipt,language] of receipts){
  const tracking=await call(receipt.url);
  assert.equal(tracking.data.status,'In Progress');
  assert.equal(tracking.data.language,language);
 }
 assert.equal((await call(a.data.url+'/requests',{kind:'escalation'})).status,200);
});
