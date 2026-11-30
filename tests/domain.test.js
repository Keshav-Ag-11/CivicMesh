import test from 'node:test';
import assert from 'node:assert/strict';
import {extract,vector,priority,validate} from '../server/domain.js';
for(const text of ['Blocked drain for 4 days','ಚರಂಡಿ ಮುಚ್ಚಿದೆ 4 ದಿನ','नाली बंद है 4 दिन']){
 test('multilingual drainage: '+text,()=>assert.equal(extract(text).category,'drainage'));
}
test('vectors match languages above cosine threshold',()=>{
 const a=JSON.parse(vector('Blocked drain')),b=JSON.parse(vector('नाली बंद'));
 const dot=a.reduce((s,x,i)=>s+x*b[i],0);const norm=v=>Math.hypot(...v);
 assert.ok(dot/norm(a)/norm(b)>=.8);
});
test('pothole stays semantically separate',()=>assert.equal(extract('pothole').category,'pothole'));
test('safety outranks duration and volume',()=>{
 assert.equal(priority({hazard:true,days:0}),3);
 assert.equal(priority({days:4}),2);assert.equal(priority({days:0}),1);
});
test('location requires explicit confirmation',()=>assert.throws(()=>validate({description:'drain',location:'Indiranagar 100 Feet Road',confirmed:false})));

test('extracts spoken duration and a known place for confirmation',()=>{
 assert.equal(extract('Blocked drain for four days at Indiranagar 100 Feet Road').days,4);
 assert.equal(extract('Blocked drain for four days at Indiranagar 100 Feet Road').location,'Indiranagar 100 Feet Road');
 for(const phrase of ['ಚರಂಡಿ ಮುಚ್ಚಿದೆ ೪ ದಿನ','ಚರಂಡಿ ಮುಚ್ಚಿದೆ ನಾಲ್ಕು ದಿನ','नाली बंद है ४ दिन','नाली बंद है चार दिन']){
  assert.equal(extract(phrase).days,4);
 }
 assert.equal(extract('Blocked drain for 0 days').days,0);
 assert.equal(extract('Blocked drain at an unknown address').days,null);
 assert.equal(extract('Blocked drain at an unknown address').location,null);
});
