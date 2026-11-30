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
