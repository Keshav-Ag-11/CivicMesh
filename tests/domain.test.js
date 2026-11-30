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

test('extracts common Hindi-English and Kannada-English transcript variants',()=>{
 const hindi=extract('Indiranagar mein naali teen din se band hai');
 assert.equal(hindi.category,'drainage');
 assert.equal(hindi.days,3);
 assert.equal(hindi.location,'Indiranagar 100 Feet Road');
 assert.equal(hindi.language,'hi-IN');
 assert.equal(hindi.blocked,true);
 const kannada=extract('Koramangala charandi mooru dina blocked');
 assert.equal(kannada.category,'drainage');
 assert.equal(kannada.days,3);
 assert.equal(kannada.location,'Koramangala 5th Block');
 assert.equal(kannada.language,'kn-IN');
 assert.equal(extract('Pothole in Indiranagar or Jayanagar').location,null);
 assert.equal(extract('Pothole in Koramangala 5th Block').blocked,false);
});

test('distinguishes explicit hazards, negation and unclear safety',()=>{
 for(const phrase of ['No danger, streetlight is out','यहाँ खतरा नहीं है','ಇಲ್ಲಿ ಅಪಾಯ ಇಲ್ಲ']){
  assert.equal(extract(phrase).hazard,false);
 }
 assert.equal(extract('Streetlight is out').hazard,null);
 assert.equal(extract('Exposed wire near the bus stop').hazard,true);
 assert.equal(extract('No danger on this side, but live wires are sparking across the road').hazard,true);
});

test('retains blocked access from the original Kannada-English demo phrase',()=>{
 const report=extract('Namma area alli drainage block aagide, three days inda water road mele bartha ide.');
 assert.equal(report.category,'drainage');
 assert.equal(report.days,3);
 assert.equal(report.blocked,true);
 assert.equal(extract('Pothole in Koramangala 5th Block').blocked,false);
});
