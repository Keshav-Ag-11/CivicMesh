// Optional OpenAI-compatible multilingual embedding service.
// The configured model must return eight dimensions and align the three languages.
// Never change embedding mode on a populated database: reindex first.
import {vector} from './domain.js';
export async function embed(text){
 const endpoint=process.env.EMBEDDING_URL;
 if(!endpoint)return vector(text);
 const response=await fetch(endpoint,{
  method:'POST',
  headers:{'Content-Type':'application/json',...(process.env.EMBEDDING_API_KEY?{Authorization:`Bearer ${process.env.EMBEDDING_API_KEY}`}:{})},
  body:JSON.stringify({input:text,model:process.env.EMBEDDING_MODEL,dimensions:8}),
  signal:AbortSignal.timeout(20000)
 });
 if(!response.ok)throw Error('Embedding provider unavailable; draft is preserved');
 const data=await response.json();
 const result=data.data?.[0]?.embedding;
 if(!Array.isArray(result)||result.length!==8||result.some(x=>!Number.isFinite(x))||Math.hypot(...result)===0){
  throw Error('Embedding model must return eight finite, nonzero dimensions');
 }
 return JSON.stringify(result);
}
export async function assertEmbeddingMode(pool){
 const mode=process.env.EMBEDDING_URL?`remote:${process.env.EMBEDDING_URL}:${process.env.EMBEDDING_MODEL}`:'deterministic-v1';
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(42192)');
  const rows=await client.query("SELECT key FROM metadata WHERE key LIKE 'embedding:%'");
  if(rows.rowCount&&rows.rows[0].key!==`embedding:${mode}`){
   throw Error('Embedding mode changed. Restore prior configuration or reindex all incidents.');
  }
  if(!rows.rowCount)await client.query('INSERT INTO metadata(key) VALUES($1)',[`embedding:${mode}`]);
  await client.query('COMMIT');
 }catch(error){
  await client.query('ROLLBACK');
  throw error;
 }finally{
  client.release();
 }
}
