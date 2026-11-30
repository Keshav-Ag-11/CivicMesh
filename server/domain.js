export const locations = [
 {name:'Indiranagar 100 Feet Road',lat:12.9784,lon:77.6408},
 {name:'Koramangala 5th Block',lat:12.9345,lon:77.6186},
 {name:'Jayanagar 4th Block',lat:12.925,lon:77.5838}
];
export const departments = {drainage:'Drainage',pothole:'Roads',garbage:'Solid Waste',streetlight:'Electrical',unknown:'Manual Review'};
const terms = {
 drainage:/drain|sewage|ನೀರು|ಚರಂಡಿ|नाली|सीवर/i,
 pothole:/pothole|ಗುಂಡಿ|गड्ढ/i,
 garbage:/garbage|rubbish|ಕಸ|कचरा/i,
 streetlight:/light|wire|ವಿದ್ಯುತ್|ತಂತಿ|बिजली|तार/i
};
export function extract(text) {
 const category = Object.keys(terms).find(k=>terms[k].test(text)) || 'unknown';
 const hazard = /exposed|spark|danger|injur|ತಂತಿ|ಅಪಾಯ|खतरा|खुला.*तार/i.test(text);
 const days = Number(text.match(/(\d+)\s*(?:day|ದಿನ|दिन)/i)?.[1] || 0);
 return {category,days,hazard,blocked:/blocked|block|ಮುಚ್ಚಿ|ತಡೆ|बंद|जाम/i.test(text),language:/[\u0C80-\u0CFF]/.test(text)?'kn-IN':/[\u0900-\u097F]/.test(text)?'hi-IN':'en-IN'};
}
// Demo semantic basis: shared issue terms map all supported scripts to the same axis.
// Eight dimensions are intentionally transparent, not a learned embedding model.
export function vector(text) {
 const e=extract(text); const v=Array(8).fill(0);
 v[['drainage','pothole','garbage','streetlight','unknown'].indexOf(e.category)]=1;
 v[5]=e.blocked?.25:0; v[6]=e.hazard?.25:0; v[7]=.1;
 return JSON.stringify(v);
}
export function priority(e) { return e.hazard?3:e.blocked||e.days>=3?2:1; }
export function validate(body) {
 if(typeof body.description!=='string'||body.description.trim().length<4||body.description.length>3000) throw Error('Describe the issue (4–3000 characters)');
 if(!locations.some(l=>l.name===body.location)) throw Error('Confirm a seeded Bengaluru location');
 if(body.confirmed!==true) throw Error('Location confirmation required');
 if(!Number.isInteger(body.days)||body.days<0||body.days>3650) throw Error('Enter duration in days');
 if(typeof body.hazard!=='boolean'||typeof body.blocked!=='boolean') throw Error('Confirm safety and access');
 if(!['yes','no','unsure'].includes(body.duplicate)) throw Error('Choose a duplicate answer');
 if(!['kn-IN','hi-IN','en-IN'].includes(body.language)) throw Error('Choose a supported language');
 if(typeof body.key!=='string'||body.key.length<16||body.key.length>100) throw Error('Invalid retry key');
}
