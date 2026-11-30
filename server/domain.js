export const locations = [
 {name:'Indiranagar 100 Feet Road',lat:12.9784,lon:77.6408},
 {name:'Koramangala 5th Block',lat:12.9345,lon:77.6186},
 {name:'Jayanagar 4th Block',lat:12.925,lon:77.5838}
];
export const departments = {drainage:'Drainage',pothole:'Roads',garbage:'Solid Waste',streetlight:'Electrical',unknown:'Manual Review'};
const terms = {
 drainage:/drain|sewage|ನೀರು|ಚರಂಡಿ|नाली|सीवर|\b(?:naali|nali|charandi)\b/i,
 pothole:/pothole|ಗುಂಡಿ|गड्ढ|\bgaddh?[ae]\b/i,
 garbage:/garbage|rubbish|ಕಸ|कचरा|\bkachra\b/i,
 streetlight:/light|wire|ವಿದ್ಯುತ್|ತಂತಿ|बिजली|तार|\bbijli\b/i
};
const spokenDays = {
 zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10,
 'ಸೊನ್ನೆ':0, 'ಶೂನ್ಯ':0, 'ಒಂದು':1, 'ಎರಡು':2, 'ಮೂರು':3, 'ನಾಲ್ಕು':4, 'ಐದು':5,
 'ಆರು':6, 'ಏಳು':7, 'ಎಂಟು':8, 'ಒಂಬತ್ತು':9, 'ಹತ್ತು':10,
 'शून्य':0, 'ज़ीरो':0, 'जीरो':0, 'एक':1, 'दो':2, 'तीन':3, 'चार':4, 'पाँच':5, 'पांच':5,
 'छह':6, 'सात':7, 'आठ':8, 'नौ':9, 'दस':10,
 ek:1, do:2, teen:3, tin:3, chaar:4, char:4, paanch:5, panch:5,
 ondu:1, eradu:2, mooru:3, naalku:4, aidu:5,
};
const placeAliases = {
 'Indiranagar 100 Feet Road': /indira\s*nagar|ಇಂದಿರಾ\s*ನಗರ|इंदिरा\s*नगर|इन्दिरा\s*नगर/i,
 'Koramangala 5th Block': /kora\s*mangala|ಕೋರಮಂಗಲ|ಕೊರಮಂಗಲ|कोरमंगला/i,
 'Jayanagar 4th Block': /jaya\s*nagar|ಜಯನಗರ|जया?\s*नगर/i,
};
const noHazard = /\b(?:no (?:immediate )?danger|not (?:in danger|dangerous)|no (?:exposed|live) wires?|no sparks?|koi khatra nahin?)\b|ಅಪಾಯ\s*ಇಲ್ಲ|खतरा\s*नहीं/gu;
const hazardTerms = /\b(?:exposed wires?|live wires?|sparks?|sparking|danger(?:ous)?|injur(?:y|ed)|fire|khatra)\b|ಅಪಾಯ|ತೆರೆದ.{0,16}ತಂತಿ|ಬೆಂಕಿ|खतरा|खुला.{0,16}तार|आग/u;
export function extract(text) {
 const category = Object.keys(terms).find(k=>terms[k].test(text)) || 'unknown';
 const normalized = text.toLowerCase().replace(/[೦-೯०-९]/gu, digit => String(digit.charCodeAt(0) - (digit >= '೦' ? '೦' : '०').charCodeAt(0)));
 const safetyText = normalized.replace(noHazard, ' ');
 const hazard = hazardTerms.test(safetyText) ? true : safetyText !== normalized ? false : null;
 const duration = normalized.match(/(?:^|[^\p{L}\p{M}\p{N}.,+\-−])([\p{L}\p{M}]+|[0-9]+)\s*(?:days?\b|dina?\b|ದಿನ|दिन)/u)?.[1];
 const days = duration === undefined ? null : Object.hasOwn(spokenDays,duration) ? spokenDays[duration] :
  /^[0-9]+$/.test(duration) && Number(duration)<=3650 ? Number(duration) : null;
 const matches = locations.filter(({name})=>placeAliases[name]?.test(normalized));
 const location = matches.length===1 ? matches[0].name : null;
 const blocked = /ಮುಚ್ಚಿ|ತಡೆ|बंद|जाम|\b(?:blocked|blocking|blockage|block\s+a?agide|band hai|jaam)\b/i.test(text);
 const language = /[\u0C80-\u0CFF]|\b(?:charandi|dina)\b/u.test(normalized) ? 'kn-IN'
  : /[\u0900-\u097F]|\b(?:naali|nali|gaddh?[ae]|kachra|bijli|din se|band hai)\b/u.test(normalized) ? 'hi-IN'
    : 'en-IN';
 return {category,days,location,hazard,blocked,language};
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
